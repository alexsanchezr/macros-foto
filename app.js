'use strict';

/* ---------- Datos ---------- */

const KEY = 'macros-v1';
const STORES = {
  'Genérico': null,
  'Mercadona': 'hacendado',
  'Consum': 'consum',
  'Lidl': 'lidl',
  'Carrefour': 'carrefour',
  'Dia': 'dia',
  'Aldi': 'aldi',
  'Alcampo': 'auchan',
  'Eroski': 'eroski',
  'Otro': null,
};
const DEFAULT_MODEL = 'gemini-flash-latest';
const APP_VERSION = 'v14.1';
const CLAUDE_MODEL = 'claude-haiku-5-5';
const ANTHROPIC_SDK = 'https://cdn.jsdelivr.net/npm/@anthropic-ai/sdk@1.18.0/+esm';

const blank = () => ({
  settings: { claudeKey: '', apiKey: '', model: DEFAULT_MODEL, goals: { kcal: 2500, p: 160, c: 280, f: 75 }, phase: 'deficit', weight: null },
  foods: {},   // id -> {id, name, store, per100, grams:[], uses, offName}
  entries: [], // {id, ts, date, meal, items:[{foodId, name, grams, store, per100}]}
  gym: { routines: [], workouts: [], custom: {}, active: null }, // ver gym.js
});

let db = load();
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && d.settings) return Object.assign(blank(), d);
  } catch (e) {}
  return blank();
}
function save() { localStorage.setItem(KEY, JSON.stringify(db)); }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();

/* ---------- Utilidades ---------- */

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const r0 = (n) => Math.round(n || 0);
const r1 = (n) => Math.round((n || 0) * 10) / 10;
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

function mealName(d = new Date()) {
  const h = d.getHours();
  if (h < 11) return 'Desayuno';
  if (h < 13) return 'Media mañana';
  if (h < 17) return 'Comida';
  if (h < 20) return 'Merienda';
  return 'Cena';
}

function macrosOf(item) {
  const g = Number(item.grams) || 0, p = item.per100 || {};
  return { kcal: (p.kcal || 0) * g / 100, p: (p.p || 0) * g / 100, c: (p.c || 0) * g / 100, f: (p.f || 0) * g / 100 };
}
function sum(items) {
  return items.reduce((t, it) => { const m = macrosOf(it); t.kcal += m.kcal; t.p += m.p; t.c += m.c; t.f += m.f; return t; }, { kcal: 0, p: 0, c: 0, f: 0 });
}
function median(a) {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function usualGrams(food) {
  const g = median((food.grams || []).slice(-5));
  return g == null ? null : Math.round(g / 5) * 5;
}

let toastTimer;
function toast(msg, ms = 2600) {
  const t = $('#toast');
  if (t._fade) { t._fade.cancel(); t._fade = null; }
  $('#undo').hidden = true; undoFn = null; clearTimeout(undoTimer);
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => fadeHide(t), ms);
}
// Se van con un fundido corto en vez de desaparecer de golpe
function fadeHide(el) {
  if (el.hidden) return;
  if (!el.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.hidden = true; return; }
  el._fade = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'ease-out' });
  el._fade.onfinish = () => { el._fade = null; el.hidden = true; };
}

const fmtN = (n) => Math.round(n || 0).toLocaleString('es-ES');
const toNum = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
const hhmm = (ts) => new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
const noMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const OUT = 'cubic-bezier(0.23,1,0.32,1)', DRAWER = 'cubic-bezier(0.32,0.72,0,1)', BOING = 'cubic-bezier(0.34,1.56,0.64,1)';

// Aviso de 5 s con «Deshacer» (lo comparten las comidas y el gym)
let undoFn = null, undoTimer;
function offerUndo(msg, fn) {
  const u = $('#undo');
  if (u._fade) { u._fade.cancel(); u._fade = null; }
  const t = $('#toast'); clearTimeout(toastTimer); t.hidden = true;
  u.innerHTML = `${esc(msg)} <b>Deshacer</b>`; undoFn = fn; u.hidden = false;
  clearTimeout(undoTimer); undoTimer = setTimeout(() => { fadeHide(u); undoFn = null; }, 5000);
}
$('#undo').addEventListener('click', () => {
  const f = undoFn; undoFn = null; clearTimeout(undoTimer); $('#undo').hidden = true;
  if (f) f();
});

// Hojas a pantalla completa que suben desde abajo
function openSheet(el) {
  if (el._closing) { el._closing.onfinish = null; el._closing.cancel(); el._closing = null; el.hidden = false; return; }
  if (!el.hidden) return;
  $('#undo').hidden = true; $('#toast').hidden = true;
  el._ret = document.activeElement; el.hidden = false; el.scrollTop = 0;
  const t = el.querySelector('[tabindex="-1"]'); if (t) t.focus({ preventScroll: true });
  if (!noMotion() && el.animate) el.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 420, easing: DRAWER });
}
function closeSheet(el) {
  if (el.hidden || el._closing) return;
  const done = () => {
    el._closing = null; el.hidden = true;
    const back = el._ret && document.contains(el._ret) ? el._ret : document.querySelector('#focus:not([hidden]) .btn-hecha');
    if (back && back.focus) back.focus({ preventScroll: true });
  };
  if (noMotion() || !el.animate) return done();
  el._closing = el.animate([{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 250, easing: DRAWER });
  el._closing.onfinish = done;
}
document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Escape') return;
  if (!$('#note').hidden) $('#note-cancel').click();
  else if (!$('#sheet').hidden) $('#sheet-cancel').click();
  else if ($('#picker') && !$('#picker').hidden) $('#picker-close').click();
  else if ($('#gsheet') && !$('#gsheet').hidden) $('#gsheet-close').click();
});

/* ---------- Navegación ---------- */

document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => show(b.dataset.view)));
function show(view) {
  // Fundido corto al cambiar de pestaña donde el navegador lo permite (iOS 18+)
  if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !document.querySelector('.view:not([hidden])#view-' + view)) {
    document.startViewTransition(() => showNow(view));
    return;
  }
  showNow(view);
}
function showNow(view) {
  $('#undo').hidden = true; $('#toast').hidden = true;
  document.querySelectorAll('.view').forEach((v) => (v.hidden = v.id !== 'view-' + view));
  document.querySelectorAll('.tabs button').forEach((b) => { const on = b.dataset.view === view; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (view === 'hoy') renderHoy();
  if (view === 'gym') renderGym();
  if (view === 'historial') renderHistorial();
  if (view === 'ajustes') renderAjustes();
  window.scrollTo(0, 0);
}

/* ---------- Hoy ---------- */

function bar(v, goal) {
  const pct = goal ? Math.min(100, (v / goal) * 100) : 0;
  return `<div class="bar${goal && v > goal * 1.05 ? ' over' : ''}"><i style="width:${pct}%"></i></div>`;
}

const todayEntries = (date = dayKey()) => db.entries.filter((e) => e.date === date).sort((a, b) => a.ts - b.ts);

// Reparto de las kcal de una comida entre proteína, hidratos y grasa (4, 4 y 9 kcal por gramo)
function kshare(t) {
  const P = t.p * 4, C = t.c * 4, F = t.f * 9, s = P + C + F || 1;
  return [P / s, C / s, F / s];
}
function stripes(t) {
  const [P, C, F] = kshare(t);
  return `<i style="flex:${P.toFixed(3)};background:var(--p)"></i><i style="flex:${C.toFixed(3)};background:var(--c)"></i><i style="flex:${F.toFixed(3)};background:var(--f)"></i>`;
}

// La barra del día: cada comida es un bloque, como los discos de la barra del gym.
// El ancho entero es el objetivo de kcal; si te pasas, una raya marca dónde estaba.
function dayBar(entries, goal, o = {}) {
  const tots = entries.map((e) => sum(e.items));
  const total = tots.reduce((a, t) => a + t.kcal, 0) + (o.extra || 0);
  const scale = Math.max(goal || 1, total) || 1;
  const w = (k) => `width:${(k / scale * 100).toFixed(2)}%`;
  const tap = !o.mini && !o.line;
  const blocks = entries.map((e, i) => o.line
    ? `<span class="blk" style="${w(tots[i].kcal)}">${stripes(tots[i])}</span>`
    : tap
      ? `<button class="blk" data-goto="${e.id}" style="${w(tots[i].kcal)}" aria-label="${esc(e.meal)} a las ${hhmm(e.ts)}: ${r0(tots[i].kcal)} kcal">${stripes(tots[i])}</button>`
      : `<span class="blk" style="${w(tots[i].kcal)}">${stripes(tots[i])}</span>`).join('');
  const extra = o.extra ? `<span class="blk new" style="${w(o.extra)}"></span>` : '';
  const over = total > goal ? `<span class="goal" style="left:${(goal / scale * 100).toFixed(2)}%"></span>` : '';
  return `<div class="dbar${o.mini ? ' mini' : ''}${o.line ? ' line' : ''}"${tap ? '' : ' aria-hidden="true"'}>${blocks}${extra}${total < scale ? '<span class="free"></span>' : ''}${over}</div>`;
}

// «Con tu pechuga de siempre (200 g) sumas 46»: lo que falta, en una comida que ya sueles comer
function protHint(left) {
  const f = Object.values(db.foods)
    .filter((x) => (x.per100?.p || 0) >= 10 && usualGrams(x))
    .map((x) => ({ x, g: usualGrams(x), p: x.per100.p * usualGrams(x) / 100 }))
    .filter((c) => c.p >= 5)
    .sort((a, b) => (b.x.uses || 0) * b.p - (a.x.uses || 0) * a.p)[0];
  if (!f) return '';
  const n = f.x.name.charAt(0).toLowerCase() + f.x.name.slice(1);
  return f.p >= left ? `Con tu ${n} de siempre (${f.g} g) llegas` : `Con tu ${n} de siempre (${f.g} g): +${r0(f.p)} g`;
}

let justSaved = null; // {id, before, crossed}: para animar la comida recién guardada

function renderHoy() {
  const today = dayKey(), d = new Date();
  $('#hoy-fecha').textContent = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase());
  const entries = todayEntries(today);
  const t = sum(entries.flatMap((e) => e.items));
  const g = db.settings.goals;
  const left = g.kcal - t.kcal, pLeft = g.p - t.p, done = pLeft <= 0;
  const scale = Math.max(g.kcal, t.kcal) || 1;
  const hint = done ? 'Lo que comas ya es para cuadrar las kcal' : protHint(pLeft);
  const pShown = r0(done ? t.p : pLeft);
  $('#goals').innerHTML = `
    <div class="nn hero-n${left < 0 ? ' over' : ''}" data-v="kcal" data-to="${r0(Math.abs(left))}" data-raw="${r0(left)}">${fmtN(Math.abs(left))}</div>
    <p class="hero-l">${left >= 0 ? 'kcal te quedan' : 'kcal por encima'} <span class="mut">de ${fmtN(g.kcal)}</span></p>
    <div class="prot${done ? ' done' : ''}"><span class="nn"><span data-v="p" data-to="${pShown}">${fmtN(pShown)}</span> g</span><span>${done ? 'Proteína hecha' : 'de proteína por comer'}</span></div>
    ${hint ? `<p class="prot-hint">${esc(hint)}</p>` : ''}
    ${dayBar(entries, g.kcal)}
    ${entries.length ? `<div class="btimes" aria-hidden="true">${entries.map((e) => `<span style="width:${(sum(e.items).kcal / scale * 100).toFixed(2)}%">${hhmm(e.ts)}</span>`).join('')}</div>` : ''}
    <div class="m3">${[['p', 'Proteína'], ['c', 'Hidratos'], ['f', 'Grasa']].map(([k, n]) => `
      <div class="${k === 'p' && done ? 'hit' : k !== 'p' && t[k] > g[k] * 1.05 ? 'over' : ''}"><span class="nn" data-v="${k}2" data-to="${r0(t[k])}">${fmtN(t[k])}</span><span class="of">/${g[k]}</span>
      <div class="k"><i class="dot" style="background:var(--${k})"></i>${n}</div></div>`).join('')}
    </div>`;
  $('#hoy-aviso').innerHTML = phaseCard() + backupCard();
  $('#hoy-gym').innerHTML = typeof gymTodayCard === 'function' ? gymTodayCard() : '';
  $('#hoy-peso').innerHTML = weightCard();
  $('#hoy-lista').innerHTML = entries.length
    ? entries.slice().reverse().map(mealCard).join('')
    : `<p class="empty-big">Nada apuntado hoy. Haz una foto al plato y saco las macros.</p>`;
  if (justSaved) { const js = justSaved; justSaved = null; animateHoy(js); }
}

// Al guardar: el bloque nuevo entra en la barra y las cifras cuentan desde lo que había
function animateHoy(js) {
  if (noMotion()) return;
  const g = db.settings.goals, b = js.before, done = !!$('#goals .prot.done');
  const from = { kcal: g.kcal - b.kcal, p: done ? b.p : g.p - b.p, p2: b.p, c2: b.c, f2: b.f };
  document.querySelectorAll('#goals [data-v]').forEach((el) => {
    const k = el.dataset.v, f = from[k];
    if (f == null) return;
    if (k === 'kcal' && Math.sign(f) !== Math.sign(Number(el.dataset.raw) || 1)) return;
    tween(el, Math.abs(f), Number(el.dataset.to));
  });
  const blk = $(`#goals .blk[data-goto="${js.id}"]`);
  if (blk && blk.animate) { blk.style.transformOrigin = 'left'; blk.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 420, easing: OUT, delay: 150, fill: 'backwards' }); }
  if (js.crossed) {
    const n = $('#goals .prot .nn');
    if (n && n.animate) { n.style.display = 'inline-block'; n.style.transformOrigin = 'left bottom'; n.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 450, easing: BOING, delay: 650 }); }
  }
}
function tween(el, a, b) {
  if (a === b) return;
  const t0 = performance.now() + 150, dur = 600;
  el.textContent = fmtN(a);
  const f = (t) => { const k = Math.max(0, Math.min(1, (t - t0) / dur)), e = 1 - (1 - k) ** 3; el.textContent = fmtN(a + (b - a) * e); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}

function mealCard(e) {
  const t = sum(e.items);
  return `<article class="fmeal" id="m-${e.id}">
    <div class="fm-h"><h3><span class="sw" aria-hidden="true">${stripes(t)}</span>${esc(e.meal)}</h3><span class="nn">${fmtN(t.kcal)}<small>kcal</small></span></div>
    <div class="fm-meta">${hhmm(e.ts)} · ${r0(t.p)} g de proteína</div>
    ${e.items.map((it) => {
      const m = macrosOf(it);
      const qty = it.units ? `${r1(it.units)} ${esc(it.units === 1 ? it.unitName : plural(it.unitName))} · ${r0(it.grams)} g` : `${r0(it.grams)} g`;
      return `<div class="fit"><span>${esc(it.name)}<small>${qty}</small></span><span class="r"><span class="pp">P ${r0(m.p)}</span><span class="nn">${fmtN(m.kcal)}</span></span></div>`;
    }).join('')}
    <div class="fm-act"><button class="link danger" data-del="${e.id}" aria-label="Borrar ${esc(e.meal.toLowerCase())} de las ${hhmm(e.ts)}">Borrar</button></div>
  </article>`;
}

const fem = (meal) => (meal === 'Desayuno' ? 'o' : 'a');
function refreshMeals() { renderHoy(); if (!$('#view-historial').hidden) renderHistorial(); }

document.addEventListener('click', (ev) => {
  const go = ev.target.closest('[data-goto]');
  if (go) { const m = $('#m-' + go.dataset.goto); if (m) m.scrollIntoView({ behavior: noMotion() ? 'auto' : 'smooth', block: 'start' }); return; }
  const del = ev.target.closest('[data-del]');
  if (!del) return;
  const i = db.entries.findIndex((e) => e.id === del.dataset.del);
  if (i < 0) return;
  const [e] = db.entries.splice(i, 1);
  save(); refreshMeals();
  offerUndo(`${e.meal} borrad${fem(e.meal)}`, () => { db.entries.splice(i, 0, e); save(); refreshMeals(); });
});

/* ---------- Peso corporal: tendencia, ritmo y mantenimiento estimado ---------- */

const PH_NAME = { deficit: 'Déficit', mantener: 'Mantener', volumen: 'Volumen' };
const fmt1 = (n) => (Math.round(n * 10) / 10).toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const daysAgo = (date) => Math.round((new Date(dayKey() + 'T12:00') - new Date(date + 'T12:00')) / 864e5);
function weightSeries() { return (db.weights || []).slice().sort((a, b) => (a.date < b.date ? -1 : 1)); }
function lsSlope(pts) {
  const n = pts.length, mx = pts.reduce((a, p) => a + p.x, 0) / n, my = pts.reduce((a, p) => a + p.y, 0) / n;
  const sxx = pts.reduce((a, p) => a + (p.x - mx) ** 2, 0);
  return sxx ? pts.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0) / sxx : 0;
}
// Media de 7 días y pendiente (kg/día) de las últimas 4 semanas: necesita 4 pesos repartidos en 10 días o más
function weightTrend() {
  const ws = weightSeries(); if (!ws.length) return null;
  const last7 = ws.filter((w) => daysAgo(w.date) < 7), base = last7.length ? last7 : [ws[ws.length - 1]];
  const avg7 = base.reduce((a, w) => a + w.kg, 0) / base.length;
  const win = ws.filter((w) => daysAgo(w.date) < 28);
  let slope = null;
  if (win.length >= 4 && daysAgo(win[0].date) - daysAgo(win[win.length - 1].date) >= 10) slope = lsSlope(win.map((w) => ({ x: -daysAgo(w.date), y: w.kg })));
  return { avg7, slope, last: ws[ws.length - 1], n: win.length };
}
// Mantenimiento = lo que comes de media − lo que cambia tu peso (7700 kcal por kilo). Solo días con la comida apuntada entera (≥ 800 kcal).
function maintenance() {
  const t = weightTrend(); if (!t || t.slope == null) return null;
  const byDay = {};
  db.entries.forEach((e) => { if (daysAgo(e.date) < 28 && daysAgo(e.date) > 0) byDay[e.date] = (byDay[e.date] || 0) + sum(e.items).kcal; });
  const days = Object.values(byDay).filter((k) => k >= 800);
  if (days.length < 14) return { need: 14 - days.length };
  const avg = days.reduce((a, b) => a + b, 0) / days.length;
  return { kcal: Math.round((avg - t.slope * 7700) / 10) * 10, days: days.length };
}
function trendVerdict(t) {
  if (!t || t.slope == null) return null;
  const since = db.settings.phaseSince;
  if (since && Date.now() - since < 14 * 864e5) { const d = 14 - Math.floor((Date.now() - since) / 864e5); return [`Plan nuevo: ${fmtN(db.settings.goals.kcal)} kcal. En ${d} ${d === 1 ? 'día' : 'días'} vemos cómo responde tu peso.`, 'calma']; }
  const ph = db.settings.phase || 'deficit', wk = t.slope * 7, mo = t.slope * 30;
  if (ph === 'volumen') return mo < 0 ? ['Estás bajando: añade 200-300 kcal', 'warn'] : mo < 0.2 ? ['Subes poco: añade 100-150 kcal', 'warn'] : mo > 1 ? ['Subes rápido y parte será grasa: quita 100-150 kcal', 'warn'] : ['Buen ritmo para el volumen', 'ok'];
  if (ph === 'deficit') { const pct = (-wk / t.avg7) * 100; return pct > 1 ? ['Bajas rápido y puedes perder músculo: suma 100-150 kcal', 'warn'] : pct < 0.25 ? ['Casi no bajas: quita 100-150 kcal', 'warn'] : ['Buen ritmo para el déficit', 'ok']; }
  return Math.abs(mo) > 0.5 ? [`Te estás ${mo > 0 ? 'subiendo' : 'bajando'}: ${mo > 0 ? 'quita' : 'suma'} unas 100 kcal`, 'warn'] : ['Peso estable', 'ok'];
}
const rateTxt = (t) => {
  if (!t || t.slope == null) return '';
  const ph = db.settings.phase, wk = t.slope * 7;
  return `${wk >= 0 ? '+' : '−'}${fmt1(Math.abs(wk))} kg por semana`;
};
function weightCard() {
  const t = weightTrend(), today = (db.weights || []).find((w) => w.date === dayKey()), v = trendVerdict(t);
  const stats = t ? `<p class="pw-s"><span>Media 7 días <b>${fmt1(t.avg7)} kg</b></span>${t.slope != null ? `<span>${rateTxt(t)}</span>` : ''}</p>
    <p class="pw-v${v ? ' ' + v[1] : ''}">${v ? esc(v[0]) : `Apunta tu peso unos días más y te digo a qué ritmo vas (${Math.max(0, 4 - t.n)} pesos más, repartidos en 10 días).`}</p>` : '<p class="pw-v">Pésate por la mañana, después del baño y antes de comer. Lo que cuenta es la media, no el día suelto.</p>';
  return `<section class="pw card">
    <div class="pw-h"><h2>Peso</h2>${t ? '<button class="link" data-peso="ver">Ver evolución</button>' : ''}</div>
    ${today ? `<div class="pw-today"><b class="nn">${fmt1(today.kg)}</b><span>kg hoy</span><button class="link" data-peso="cambiar">Cambiar</button></div>`
      : `<div class="pw-in"><input id="peso-in" type="text" inputmode="decimal" placeholder="${t ? 'Último: ' + fmt1(t.last.kg) : 'Por ejemplo 66,5'}" aria-label="Tu peso de hoy en kilos" autocomplete="off"><span>kg</span><button class="btn-small" data-peso="guardar">Apuntar</button></div>`}
    ${stats}</section>`;
}
function weightChart(ws) {
  if (ws.length < 2) return '<p class="hint chart-empty">Con dos pesos más empiezas a ver la línea.</p>';
  const W = 320, H = 170, L = 38, R = 12, T = 14, B = 26;
  const x0 = -daysAgo(ws[0].date), x1 = Math.max(x0 + 1, -daysAgo(ws[ws.length - 1].date));
  const avg = ws.map((w) => { const d = daysAgo(w.date), win = ws.filter((v) => daysAgo(v.date) >= d && daysAgo(v.date) < d + 7); return win.reduce((a, v) => a + v.kg, 0) / win.length; });
  const ys = ws.map((w) => w.kg).concat(avg), lo = Math.floor((Math.min(...ys) - 0.2) * 2) / 2, hi = Math.ceil((Math.max(...ys) + 0.2) * 2) / 2;
  const X = (w) => L + ((-daysAgo(w.date) - x0) / (x1 - x0)) * (W - L - R), Y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const grid = [lo, (lo + hi) / 2, hi].map((v) => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#2c2e28"/><text x="${L - 6}" y="${Y(v) + 4}" fill="#9a988e" font-size="11" text-anchor="end">${fmt1(v)}</text>`).join('');
  const dots = ws.map((w) => `<circle cx="${X(w).toFixed(1)}" cy="${Y(w.kg).toFixed(1)}" r="3" fill="#6b6d63"/>`).join('');
  const line = ws.map((w, i) => `${i ? 'L' : 'M'}${X(w).toFixed(1)},${Y(avg[i]).toFixed(1)}`).join(' ');
  const d0 = new Date(ws[0].date + 'T12:00'), d1 = new Date(ws[ws.length - 1].date + 'T12:00'), ds = (d) => d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '');
  return `<p class="hint ch-lab">Línea: media de 7 días · puntos: cada pesada</p>
    <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Peso de ${fmt1(ws[0].kg)} a ${fmt1(ws[ws.length - 1].kg)} kg">${grid}${dots}
    <path d="${line}" fill="none" stroke="#f1efe7" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    <text x="${L}" y="${H - 6}" fill="#9a988e" font-size="11">${ds(d0)}</text><text x="${W - R}" y="${H - 6}" fill="#9a988e" font-size="11" text-anchor="end">${ds(d1)}</text></svg>`;
}
function saveWeight() {
  const kg = toNum($('#peso-in').value);
  if (!(kg > 25 && kg < 300)) { toast('Pon tu peso en kilos, por ejemplo 66,4'); $('#peso-in').focus(); return; }
  db.weights = (db.weights || []).filter((w) => w.date !== dayKey());
  db.weights.push({ date: dayKey(), kg: r1(kg) });
  const t = weightTrend(); db.settings.weight = r1(t.avg7);
  save(); renderHoy();
}
function openWeight() {
  const ws = weightSeries(), t = weightTrend(), m = maintenance(), v = trendVerdict(t);
  openGSheet('Peso');
  $('#gsheet-body').innerHTML = `
    ${t ? `<small class="hint">Media de 7 días${t.slope != null ? ' · ' + rateTxt(t) : ''}</small><h2 class="p-head"><span class="n">${fmt1(t.avg7)}</span> kg</h2>` : ''}
    ${v ? `<p class="pw-v ${v[1]}">${esc(v[0])}</p>` : ''}
    ${weightChart(ws.filter((w) => daysAgo(w.date) < 90))}
    <div class="tiles two"><div><b class="n">${m && m.kcal ? fmtN(m.kcal) : '—'}</b><small>${m && m.kcal ? `Mantenimiento estimado (${m.days} días)` : m ? `Mantenimiento: faltan ${m.need} días con la comida apuntada` : 'Mantenimiento: necesito 2 semanas de peso y comida'}</small></div>
      <div><b class="n">${fmtN(db.settings.goals.kcal)}</b><small>Tu objetivo · ${PH_NAME[db.settings.phase || 'deficit'].toLowerCase()}</small></div></div>
    <p class="hint">El mantenimiento sale de lo que has comido y de cómo ha cambiado tu peso: si comes 2.300 y bajas medio kilo por semana, tu mantenimiento ronda las 2.850. Cuanto más completo apuntes, más afina.</p>
    <h2 class="sec">Registros</h2>
    ${ws.slice().reverse().slice(0, 30).map((w) => `<div class="pw-row"><span>${new Date(w.date + 'T12:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })}</span><b>${fmt1(w.kg)} kg</b><button class="link" data-peso="borrar" data-d="${w.date}" aria-label="Borrar el peso del ${w.date}">Borrar</button></div>`).join('') || '<p class="empty">Sin pesos todavía.</p>'}`;
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-peso]'); if (!b) return;
  const act = b.dataset.peso;
  if (act === 'guardar') return saveWeight();
  if (act === 'ver') return openWeight();
  if (act === 'cambiar') { const old = (db.weights || []).find((w) => w.date === dayKey()); db.weights = db.weights.filter((w) => w.date !== dayKey()); save(); renderHoy(); const i = $('#peso-in'); if (i) { i.value = old ? String(old.kg).replace('.', ',') : ''; i.focus(); } return; }
  if (act === 'borrar') { const i = db.weights.findIndex((w) => w.date === b.dataset.d), [w] = db.weights.splice(i, 1); save(); openWeight(); renderHoy(); offerUndo('Peso borrado', () => { db.weights.push(w); save(); openWeight(); renderHoy(); }); }
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.id === 'peso-in') saveWeight(); });

// Peso corporal: la media de 7 días si hay registros; si no, el de Ajustes
function bodyW() { const t = weightTrend(); return t ? r1(t.avg7) : Number(db.settings.weight) || null; }

/* ---------- Cambio de fase: kcal recalculadas y recordatorio ---------- */

const PH_OFF = { deficit: -400, mantener: 0, volumen: 250 };
function changePhase(ph) {
  const st = db.settings, old = st.phase || 'deficit'; if (ph === old) return;
  const prev = { goals: { ...st.goals }, phase: old, until: st.phaseUntil || '', since: st.phaseSince || 0 };
  const m = maintenance(), g = st.goals;
  const kcal = Math.round(((m && m.kcal ? m.kcal : g.kcal - PH_OFF[old]) + PH_OFF[ph]) / 10) * 10;
  const w = bodyW();
  const p = w ? Math.round((w * PROT_PER_KG[ph]) / 5) * 5 : g.p;
  const c = Math.max(80, Math.round((kcal - p * 4 - g.f * 9) / 4));
  st.goals = { kcal, p, c, f: g.f }; st.phase = ph; st.phaseUntil = ''; st.phaseSince = Date.now();
  save(); renderAjustes(); renderHoy();
  offerUndo(`${PH_NAME[ph]}: ${fmtN(prev.goals.kcal)} → ${fmtN(kcal)} kcal${m && m.kcal ? '' : ' (aprox.)'}`, () => { st.goals = prev.goals; st.phase = prev.phase; st.phaseUntil = prev.until; st.phaseSince = prev.since; save(); renderAjustes(); renderHoy(); });
}
function phaseCard() {
  const st = db.settings, u = st.phaseUntil; if (!u || u > dayKey()) return '';
  const ph = st.phase || 'deficit', rec = ({ deficit: 'mantener', mantener: 'volumen', volumen: 'mantener' })[ph];
  const other = ['mantener', 'volumen', 'deficit'].find((x) => x !== ph && x !== rec);
  return `<section class="aviso card"><h2>Hoy acaba tu fase de ${PH_NAME[ph].toLowerCase()}</h2>
    <p class="hint">Al cambiar te ajusto las kcal y la proteína${maintenance()?.kcal ? ' con tu mantenimiento estimado' : ''}. Puedes deshacerlo.</p>
    <button class="btn-small fase-rec" data-fase="${rec}"><small>Recomendado</small>Pasar a ${PH_NAME[rec].toLowerCase()}</button>
    <div class="row fase-otras"><button class="btn-small" data-fase="${other}">Pasar a ${PH_NAME[other].toLowerCase()}</button><button class="btn-small" data-fase="mas">Una semana más</button></div></section>`;
}
function backupCard() {
  const has = db.entries.length || (db.gym?.workouts || []).length; if (!has) return '';
  const last = db.lastBackup || 0, d = last ? Math.floor((Date.now() - last) / 864e5) : null;
  if (d != null && d < 7) return '';
  return `<section class="aviso card copia"><span>${d == null ? 'Sin copia de seguridad todavía' : `Última copia: hace ${d} días`}<small>Todo vive solo en este móvil</small></span><button class="btn-small" data-backup="1">Guardar copia</button></section>`;
}
document.addEventListener('click', (ev) => {
  const f = ev.target.closest('[data-fase]');
  if (f) { if (f.dataset.fase === 'mas') { const d = new Date(); d.setDate(d.getDate() + 7); db.settings.phaseUntil = dayKey(d); save(); renderHoy(); toast('Una semana más'); } else changePhase(f.dataset.fase); return; }
  if (ev.target.closest('[data-backup]')) $('#btn-export').click();
});

/* ---------- Historial ---------- */

const DAYL = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
function renderHistorial() {
  const byDay = {};
  db.entries.forEach((e) => (byDay[e.date] = byDay[e.date] || []).push(e));
  const workouts = db.gym?.workouts || [];
  const wDays = new Set(workouts.map((w) => w.date));
  const days = [...new Set([...Object.keys(byDay), ...wDays])].sort().reverse().slice(0, 60);
  if (!days.length) { $('#historial-lista').innerHTML = `<p class="empty-big">Aquí verás cada día en cuanto apuntes tu primera comida.</p>`; return; }
  const g = db.settings.goals, today = dayKey();

  // Los últimos 7 días: kcal de cada día con su reparto, si llegó a la proteína y si fue al gym
  const week = [];
  for (let k = 6; k >= 0; k--) {
    const d = new Date(); d.setDate(d.getDate() - k);
    const key = dayKey(d), t = sum((byDay[key] || []).flatMap((e) => e.items));
    week.push({ key, d, t, has: !!byDay[key], gym: wDays.has(key) });
  }
  const logged = week.filter((w) => w.has), hit = logged.filter((w) => w.t.p >= g.p).length;
  const avg = logged.length ? logged.reduce((a, w) => a + w.t.kcal, 0) / logged.length : 0;
  const MAX = 1.25; // la columna llena es el 125 % del objetivo
  const head = logged.length
    ? `<h2 class="h-head">Proteína cumplida <span class="nn">${hit}</span> de ${logged.length} ${logged.length === 1 ? 'día' : 'días'}</h2>
       <p class="h-sub">Media <b>${fmtN(avg)} kcal</b> · objetivo ${fmtN(g.kcal)}</p>`
    : `<p class="h-sub">Estos 7 días no hay comidas apuntadas.</p>`;
  const chart = `
    <div class="week" aria-hidden="true"><span class="gl" style="bottom:${(100 / MAX).toFixed(1)}%"></span>
      ${week.map((w) => `<div class="b" style="height:${(Math.min(MAX, w.t.kcal / g.kcal) / MAX * 100).toFixed(1)}%">${w.has ? stripes(w.t) : ''}</div>`).join('')}</div>
    <div class="wd" aria-hidden="true">${week.map((w) => `<span class="${w.key === today ? 'is-hoy' : ''}">${w.key === today ? 'Hoy' : DAYL[w.d.getDay()]}
      <div class="pd${!w.has ? ' none' : w.t.p >= g.p ? ' ok' : ''}"></div>${w.gym ? '<div class="gd"></div>' : ''}</span>`).join('')}</div>
    <div class="h-leg" aria-hidden="true"><span><i class="dot" style="background:var(--p)"></i>proteína cumplida</span>
      <span><i style="width:14px;height:4px;border-radius:2px;background:var(--text)"></i>gym</span>
      <span><i style="width:14px;border-top:1px dashed var(--ctl)"></i>objetivo</span></div>`;

  const list = days.map((d) => {
    const es = (byDay[d] || []).slice().sort((a, b) => a.ts - b.ts), t = sum(es.flatMap((e) => e.items));
    const label = d === today ? 'Hoy' : cap(new Date(d + 'T12:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }));
    const gymN = workouts.filter((w) => w.date === d).map((w) => w.name).join(' + ');
    return `<details class="day"><summary>
        <div class="sm"><strong>${esc(label)}${gymN ? ` · ${esc(gymN)}` : ''}</strong>${es.length ? `<span><span class="nn">${fmtN(t.kcal)}</span><small>kcal · P ${r0(t.p)}</small></span>` : '<small>Solo gym</small>'}</div>
        ${es.length ? dayBar(es, g.kcal, { line: true }) : ''}</summary>
      ${gymDayHtml(d)}${es.slice().reverse().map(mealCard).join('')}</details>`;
  }).join('');
  $('#historial-lista').innerHTML = `<p class="h-lab">Últimos 7 días</p>${head}${chart}<div class="hlist">${list}</div>`;
}

/* ---------- Ajustes ---------- */

function renderAjustes() {
  const s = db.settings;
  $('#app-version').textContent = `Macros ${APP_VERSION}`;
  $('#g-kcal').value = s.goals.kcal; $('#g-p').value = s.goals.p; $('#g-c').value = s.goals.c; $('#g-f').value = s.goals.f;
  $('#s-phase').value = s.phase || 'deficit'; segSync(); keysState();
  $('#s-phase-until').value = s.phaseUntil || '';
  const bw0 = bodyW(); $('#s-weight').value = bw0 ? String(bw0).replace('.', ',') : '';
  phaseTip();
  $('#s-key').value = s.apiKey;
  $('#s-claude').value = s.claudeKey || '';
  const sel = $('#s-model');
  if (![...sel.options].some((o) => o.value === s.model)) sel.innerHTML = `<option>${esc(s.model)}</option>` + sel.innerHTML;
  sel.value = s.model;
  const foods = Object.values(db.foods).sort((a, b) => b.uses - a.uses);
  $('#foods-lista').innerHTML = foods.length ? foods.map((f) => `
    <div class="food-row"><div>${esc(f.name)}<small>${esc(f.store)} · sueles ${usualGrams(f) ?? '?'} g · ${r0(f.per100.kcal)} kcal/100 g</small></div>
    <button class="link danger" data-forget="${f.id}" aria-label="Olvidar ${esc(f.name)}">Olvidar</button></div>`).join('')
    : `<p class="hint">Aquí aparecerán las comidas que vaya recordando.</p>`;
}

$('#foods-lista').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-forget]');
  if (!b) return;
  const id = b.dataset.forget, f = db.foods[id];
  delete db.foods[id]; save(); renderAjustes();
  offerUndo(`Olvidado: ${f.name}`, () => { db.foods[id] = f; save(); renderAjustes(); });
});

function segSync() {
  const v = $('#s-phase').value;
  document.querySelectorAll('#phase-seg [data-ph]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.ph === v)));
}
function keysState() {
  const s = db.settings;
  $('#keys-state').textContent = s.claudeKey ? 'Claude ✓' : s.apiKey ? 'Solo Gemini' : 'Falta la clave';
}
$('#phase-seg').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-ph]'); if (!b) return;
  changePhase(b.dataset.ph);
});
// Se guarda solo, sin botón
function saveSettings() {
  const old = db.settings.goals;
  const n = (id, def) => { const v = toNum($(id).value); return v > 0 ? Math.round(v) : def; };
  db.settings.goals = { kcal: n('#g-kcal', old.kcal), p: n('#g-p', old.p), c: n('#g-c', old.c), f: n('#g-f', old.f) };
  db.settings.apiKey = $('#s-key').value.trim();
  db.settings.claudeKey = $('#s-claude').value.trim();
  db.settings.model = $('#s-model').value || DEFAULT_MODEL;
  db.settings.phase = $('#s-phase').value;
  db.settings.weight = toNum($('#s-weight').value) || null;
  db.settings.phaseUntil = $('#s-phase-until').value || '';
  save(); keysState(); toast('Guardado', 1200);
}
['#g-kcal', '#g-p', '#g-c', '#g-f', '#s-weight', '#s-phase-until', '#s-claude', '#s-key', '#s-model'].forEach((id) => $(id).addEventListener('change', saveSettings));
function goKeys() {
  show('ajustes');
  setTimeout(() => { $('#keys').open = true; $('#keys').scrollIntoView({ block: 'center' }); $('#s-claude').focus({ preventScroll: true }); }, 120);
}
function needKey() { toast('Primero pon tu clave de Claude'); goKeys(); }

// Proteína orientativa por fase: más alta en déficit para no perder músculo.
const PROT_PER_KG = { deficit: 2.2, volumen: 1.8, mantener: 2 };
function phaseTip() {
  const ph = $('#s-phase').value, w = toNum($('#s-weight').value);
  const kcal = { deficit: 'Calorías: 300–500 menos que tu mantenimiento. La fuerza sube más despacio, es normal.',
    volumen: 'Calorías: 200–300 más que tu mantenimiento. Si subes más de 1 kg al mes, baja un poco.',
    mantener: 'Calorías: las de tu mantenimiento.' }[ph];
  const btn = $('#btn-phase-p');
  if (w > 0) {
    const p = Math.round((w * PROT_PER_KG[ph]) / 5) * 5;
    $('#phase-tip').textContent = `Proteína: unos ${p} g al día (${PROT_PER_KG[ph].toLocaleString('es-ES')} g por kilo). ${kcal}`;
    btn.hidden = toNum($('#g-p').value) === p; btn.textContent = `Usar ${p} g de proteína`; btn.dataset.p = p;
  } else { $('#phase-tip').textContent = 'Pon tu peso y te digo cuánta proteína te toca. ' + kcal; btn.hidden = true; }
}
$('#s-phase').addEventListener('change', phaseTip);
$('#s-weight').addEventListener('input', phaseTip);
$('#g-p').addEventListener('input', phaseTip);
$('#btn-phase-p').addEventListener('click', (ev) => { $('#g-p').value = ev.target.dataset.p; phaseTip(); saveSettings(); });

$('#btn-probar').addEventListener('click', async () => {
  const key = $('#s-key').value.trim(), msg = $('#probar-msg');
  if (!key) { msg.textContent = 'Pega primero la clave.'; return; }
  msg.textContent = 'Probando…';
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': key } });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error?.message || r.status);
    const models = (d.models || [])
      .filter((m) => /flash/.test(m.name) && !/image|tts|audio|live|lite/.test(m.name) && (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m) => m.name.replace('models/', ''));
    const list = [...new Set([DEFAULT_MODEL, ...models])];
    $('#s-model').innerHTML = list.map((m) => `<option>${esc(m)}</option>`).join('');
    $('#s-model').value = db.settings.model && list.includes(db.settings.model) ? db.settings.model : DEFAULT_MODEL;
    msg.textContent = 'La clave funciona.';
    saveSettings();
  } catch (e) {
    msg.textContent = 'No funciona: ' + e.message;
  }
});

$('#btn-export').addEventListener('click', async () => {
  const data = JSON.stringify({ ...db, settings: { ...db.settings, apiKey: '', claudeKey: '' } }, null, 1);
  const name = `macros-${dayKey()}.json`;
  const file = new File([data], name, { type: 'application/json' });
  const done = () => { db.lastBackup = Date.now(); save(); if (!$('#view-hoy').hidden) renderHoy(); toast('Copia guardada'); };
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); done(); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name; a.click(); done();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
});

$('#btn-import').addEventListener('click', () => $('#import-input').click());
$('#import-input').addEventListener('change', async (ev) => {
  const f = ev.target.files[0]; ev.target.value = '';
  if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    // Un archivo solo con rutinas se suma al gym sin tocar el resto
    if (!d.entries && (d.rutinas || d.routines)) {
      try { const n = importRoutines(d); toast(`${n} rutinas cargadas en el gym`); }
      catch (e2) { toast(e2.message === 'formato' ? 'Ese archivo de rutinas no es válido' : e2.message); }
      return;
    }
    if (!d.entries || !d.foods) throw new Error('formato');
    const key = db.settings.apiKey, ckey = db.settings.claudeKey;
    db = Object.assign(blank(), d);
    if (!db.settings.apiKey) db.settings.apiKey = key;
    if (!db.settings.claudeKey) db.settings.claudeKey = ckey;
    save(); renderAjustes(); toast(`Importado: ${db.entries.length} comidas y ${db.gym?.workouts?.length || 0} entrenos`);
  } catch (e) { toast('Ese archivo no es una copia válida'); }
});

/* ---------- Foto y nota ---------- */

let pending = null; // {img: dataURL|null}

$('#btn-foto').addEventListener('click', () => { if (!hasKey()) return needKey(); $('#photo-input').click(); });
// La foto se analiza directamente; el detalle («arroz 150») se añade luego en la revisión si hace falta
$('#photo-input').addEventListener('change', async (ev) => {
  const f = ev.target.files[0]; ev.target.value = '';
  if (!f) return;
  if (!hasKey()) return needKey();
  let img;
  try { img = await shrink(f); } catch (e) { toast('No he podido leer la foto'); return; }
  analyze(img, '');
});
$('#btn-escribir').addEventListener('click', () => {
  if (!hasKey()) return needKey();
  openNote(null);
});

function openNote(img) {
  pending = { img };
  $('#note-img').hidden = !img; if (img) $('#note-img').src = img;
  $('#note-title').textContent = img ? 'Detalle de la foto' : '¿Qué has comido?';
  $('#note-text').placeholder = img ? 'Opcional: gramos o detalles («arroz 150, pollo 200»)' : 'Ej.: 200 g de pollo, 150 de arroz, un plátano';
  $('#note-text').value = img && review && review.note ? review.note : '';
  $('#note-go').textContent = img ? 'Volver a analizar' : 'Analizar';
  // Sin foto: atajos con lo que más comes, para no teclearlo entero
  const top = img ? [] : Object.values(db.foods).sort((x, y) => y.uses - x.uses).slice(0, 8);
  const nf = $('#note-foods');
  nf.hidden = !top.length;
  nf.innerHTML = top.length ? `<p class="hint" style="width:100%;margin:0">Lo que más comes</p>${top.map((f) => { const g = usualGrams(f); return `<button type="button" data-add="${esc(f.name + (g ? ` ${g} g` : ''))}">${esc(f.name)}${g ? ` <small>${g} g</small>` : ''}</button>`; }).join('')}` : '';
  openSheet($('#note'));
  setTimeout(() => $('#note-text').focus(), 60);
}
$('#note-foods').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-add]'); if (!b) return;
  const t = $('#note-text'), v = t.value.trim();
  t.value = (v ? v + ', ' : '') + b.dataset.add; t.focus();
});
$('#note-cancel').addEventListener('click', () => { closeSheet($('#note')); pending = null; });
$('#note-go').addEventListener('click', () => {
  const text = $('#note-text').value.trim();
  if (!pending.img && !text) { toast('Escribe qué has comido'); return; }
  closeSheet($('#note'));
  analyze(pending.img, text);
});

function shrink(file, max = 1024) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height));
      const c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.8));
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
    im.src = url;
  });
}

/* ---------- IA: Claude Haiku primero, Gemini de reserva ---------- */

const hasKey = () => !!(db.settings.claudeKey || db.settings.apiKey);

const CLAUDE_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          match_id: { type: 'string' },
          grams_from_note: { type: 'number' },
          grams_estimate: { type: 'number' },
          kcal: { type: 'number' }, protein: { type: 'number' }, carbs: { type: 'number' }, fat: { type: 'number' },
          packaged: { type: 'boolean' },
          brand: { type: 'string' },
          search_terms: { type: 'string' },
          unit_name: { type: 'string' },
          unit_grams: { type: 'number' },
          units: { type: 'number' },
        },
        required: ['name', 'grams_estimate', 'kcal', 'protein', 'carbs', 'fat', 'packaged', 'search_terms'],
        additionalProperties: false,
      },
    },
  },
  required: ['items'],
  additionalProperties: false,
};

let claudeClient = null, claudeClientKey = null, AnthropicSDK = null;
async function claude() {
  if (!AnthropicSDK) AnthropicSDK = (await import(ANTHROPIC_SDK)).default;
  if (!claudeClient || claudeClientKey !== db.settings.claudeKey) {
    // La clave es del propio usuario y vive solo en su móvil: por eso se permite llamar desde el navegador.
    claudeClient = new AnthropicSDK({ apiKey: db.settings.claudeKey, dangerouslyAllowBrowser: true, maxRetries: 2, timeout: 60_000 });
    claudeClientKey = db.settings.claudeKey;
  }
  return { client: claudeClient, Anthropic: AnthropicSDK };
}

async function callClaude(img, note) {
  const { client } = await claude();
  const content = [];
  if (img) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: img.split(',')[1] } });
  content.push({ type: 'text', text: prompt(note) + '\n\nSi un campo opcional no aplica, no lo incluyas (en vez de null).' });
  const msg = await client.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 16000,
    messages: [{ role: 'user', content }],
    output_config: { effort: 'low', format: { type: 'json_schema', schema: CLAUDE_SCHEMA } },
  });
  if (msg.stop_reason === 'refusal') throw new Error('Claude no ha querido analizar esta foto');
  if (msg.stop_reason === 'max_tokens') throw new Error('La respuesta de Claude se ha cortado');
  const txt = msg.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  return JSON.parse(txt).items || [];
}

function claudeErrorText(e, Anthropic) {
  if (Anthropic && e instanceof Anthropic.AuthenticationError) return 'La clave de Claude no es válida';
  if (Anthropic && e instanceof Anthropic.PermissionDeniedError) return 'La clave de Claude no tiene permiso';
  if (Anthropic && e instanceof Anthropic.RateLimitError) return 'Demasiadas fotos seguidas, espera un momento';
  if (Anthropic && e instanceof Anthropic.BadRequestError && /credit|balance/i.test(e.message)) return 'Se ha acabado el saldo de Claude (recárgalo en platform.claude.com)';
  if (Anthropic && e instanceof Anthropic.APIConnectionError) return 'Sin conexión con Claude';
  if (Anthropic && e instanceof Anthropic.APIError) return `Claude: ${e.message}`;
  return e.message || String(e);
}

async function callAI(img, note) {
  if (db.settings.claudeKey) {
    try {
      return await callClaude(img, note);
    } catch (e) {
      const why = claudeErrorText(e, AnthropicSDK);
      if (!db.settings.apiKey) throw new Error(why);
      loadingMsg('Claude ha fallado, probando con Gemini…');
      try { return await callGemini(img, note); } catch (e2) { console.error(e2); throw new Error(`${why}. Gemini tampoco ha respondido.`); }
    }
  }
  return callGemini(img, note);
}

$('#btn-probar-claude').addEventListener('click', async () => {
  const key = $('#s-claude').value.trim(), msg = $('#probar-claude-msg');
  if (!key) { msg.textContent = 'Pega primero la clave.'; return; }
  msg.textContent = 'Probando…';
  const prev = db.settings.claudeKey;
  db.settings.claudeKey = key;
  let Anthropic = null;
  try {
    const c = await claude(); Anthropic = c.Anthropic;
    await c.client.models.retrieve(CLAUDE_MODEL); // no gasta saldo
    msg.textContent = 'La clave funciona.';
  } catch (e) {
    msg.textContent = 'No funciona: ' + claudeErrorText(e, Anthropic);
  } finally { db.settings.claudeKey = prev; }
});

/* ---------- Gemini (reserva) ---------- */

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          match_id: { type: 'STRING', nullable: true },
          grams_from_note: { type: 'NUMBER', nullable: true },
          grams_estimate: { type: 'NUMBER' },
          kcal: { type: 'NUMBER' }, protein: { type: 'NUMBER' }, carbs: { type: 'NUMBER' }, fat: { type: 'NUMBER' },
          packaged: { type: 'BOOLEAN' },
          brand: { type: 'STRING', nullable: true },
          search_terms: { type: 'STRING' },
          unit_name: { type: 'STRING', nullable: true },
          unit_grams: { type: 'NUMBER', nullable: true },
          units: { type: 'NUMBER', nullable: true },
        },
        required: ['name', 'grams_estimate', 'kcal', 'protein', 'carbs', 'fat', 'packaged', 'search_terms'],
      },
    },
  },
  required: ['items'],
};

function prompt(note) {
  const known = Object.values(db.foods).map((f) => `${f.id} | ${f.name} | ${f.store}${f.unitGrams ? ` | ${f.unitName || 'unidad'} de ${f.unitGrams} g` : ''}`).join('\n') || '(ninguno todavía)';
  return `Eres un asistente de nutrición para una persona que va al gimnasio y pesa su comida.
Identifica cada alimento de esta comida${note ? ' (foto y/o nota del usuario)' : ''}. Separa los alimentos distintos (arroz, pollo, ensalada…) salvo platos que no se pueden separar (p. ej. lentejas guisadas).

Para cada alimento devuelve:
- name: nombre corto en español, como lo diría alguien en España («arroz blanco cocido», «pechuga de pollo a la plancha»).
- match_id: si es el mismo alimento que uno de la lista de alimentos conocidos del usuario, su id. Si no, null.
- grams_from_note: los gramos si el usuario los ha escrito en la nota; si no, null.
- grams_estimate: tu estimación de los gramos que hay.
- kcal, protein, carbs, fat: valores POR 100 g del alimento tal y como se come (cocido si está cocido). Si en la foto se lee la etiqueta nutricional, usa esos valores; si es un producto de marca que conoces, los de ese producto; si no, tablas estándar (BEDCA/USDA).
- packaged: true si es un producto envasado de marca (tortitas, barritas, yogures, latas, bebidas, galletas…); false si es comida de plato.
- brand: la marca del producto si es envasado (p. ej. «Gullón», «Hacendado»); si no, null.
- search_terms: 2 o 3 palabras clave tal y como salen en el envase para buscarlo en Open Food Facts, sin tildes (p. ej. «vitalday maiz», «yogur proteinas stracciatella»).
- unit_name, unit_grams: si es envasado y se come por unidades, el nombre de la unidad en singular («tortita», «barrita», «yogur», «lata») y lo que pesa UNA unidad en gramos. Sácalo de la etiqueta si se lee (p. ej. «26 kcal por tortita» con 387 kcal/100 g → 6,7 g) o de lo que sepas del producto. Si no se come por unidades, null.
- units: cuántas unidades se va a comer (lo que diga la nota; si no dice nada, 1). null si no es por unidades.

Alimentos conocidos del usuario (id | nombre | súper):
${known}

Nota del usuario: ${note || '(sin nota)'}`;
}

// Si un modelo está saturado o sin cupo, se reintenta y se pasa al siguiente.
const FALLBACK_MODELS = ['gemini-flash-latest', 'gemini-2.5-flash', 'gemini-flash-lite-latest', 'gemini-2.5-flash-lite'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function loadingMsg(t) { const el = $('#sheet-body .loading'); if (el) el.lastChild.textContent = t; }

async function callGemini(img, note) {
  const parts = [{ text: prompt(note) }];
  if (img) parts.push({ inline_data: { mime_type: 'image/jpeg', data: img.split(',')[1] } });
  const body = JSON.stringify({
    contents: [{ role: 'user', parts }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0.2 },
  });
  const models = [...new Set([db.settings.goodModel, db.settings.model || DEFAULT_MODEL, ...(await availableModels()), ...FALLBACK_MODELS].filter(Boolean))].slice(0, 6);
  const tried = [];
  let lastErr;
  for (const model of models) {
    tried.push(model);
    for (let attempt = 0; attempt < 2; attempt++) {
      let r, d;
      try {
        r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': db.settings.apiKey }, body,
        });
        d = await r.json().catch(() => ({}));
      } catch (e) { throw new Error('Sin conexión a internet'); }
      if (r.ok) {
        const txt = d.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
        try { const items = JSON.parse(txt).items || []; if (db.settings.goodModel !== model) { db.settings.goodModel = model; save(); } return items; } catch (e) { lastErr = new Error('Respuesta rara de Gemini'); continue; }
      }
      lastErr = new Error(d.error?.message || `Error ${r.status}`);
      const busy = r.status === 503 || r.status === 500 || r.status === 429;
      const missing = r.status === 404;
      if (!busy && !missing) throw lastErr; // clave mala, petición mal hecha…: no sirve reintentar
      if (missing || r.status === 429) break; // ese modelo no existe o sin cupo: al siguiente
      loadingMsg('Gemini va saturado, reintentando…');
      await sleep(1500);
    }
    loadingMsg('Probando con otro modelo de Gemini…');
  }
  console.error(`[${APP_VERSION}] Modelos probados: ${tried.join(', ')}`, lastErr);
  throw new Error('Gemini está saturado. Prueba en un minuto.');
}

// Modelos «flash» que de verdad tiene esta clave: primero los estables, los más nuevos antes.
let modelCache = null;
async function availableModels() {
  if (modelCache) return modelCache;
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': db.settings.apiKey } });
    const d = await r.json();
    const names = (d.models || [])
      .filter((m) => /flash/.test(m.name) && !/image|tts|audio|live|thinking|exp/.test(m.name) && (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m) => m.name.replace('models/', ''));
    const score = (n) => (/preview/.test(n) ? 100 : 0) + (/lite/.test(n) ? 10 : 0) - (parseFloat((n.match(/gemini-(\d+(\.\d+)?)/) || [])[1]) || 0);
    modelCache = names.sort((a, b) => score(a) - score(b));
  } catch (e) { modelCache = []; }
  return modelCache;
}

/* ---------- Revisión ---------- */

let review = null; // {img, items:[...]}

async function analyze(img, note) {
  const mine = review = { img, note, items: [] };
  openSheet($('#sheet'));
  $('#sheet-title').textContent = 'Analizando…';
  $('#sheet-body').innerHTML = `${img ? `<img class="review-img" src="${img}" alt="Tu foto">` : ''}<div class="loading" role="status"><div class="prog"><i></i></div><span>${img ? 'Mirando qué hay en el plato…' : 'Calculando las macros…'}</span></div>`;
  // Una línea que avanza una sola vez hasta el 90 % (sin ruedas que giran sin fin)
  const pb = $('#sheet-body .prog i');
  if (pb && noMotion()) pb.style.transform = 'scaleX(.04)'; // con movimiento reducido no avanza: basta el texto
  else if (pb && pb.animate) pb.animate([{ transform: 'scaleX(.04)' }, { transform: 'scaleX(.9)' }], { duration: 9000, easing: 'cubic-bezier(.1,.6,.3,1)', fill: 'forwards' });
  try {
    const found = await callAI(img, note);
    if (review !== mine) return; // cancelado o sustituido
    review.items = found.map(toItem);
    renderReview();
    if (!review.items.length) { toast('No he reconocido comida. Añádela a mano.'); $('#add-name').focus(); }
    autoSearch();
  } catch (e) {
    if (review !== mine) return;
    $('#sheet-title').textContent = 'No he podido analizarla';
    $('#sheet-body').innerHTML = `${img ? `<img class="review-img" src="${img}" alt="Tu foto">` : ''}<p class="hint">${esc(e.message)}</p>
      <div style="display:grid;gap:8px"><button class="btn-main" id="retry">Reintentar</button><button class="btn-ghost" id="manual">Apuntar a mano</button></div>`;
    $('#retry').onclick = () => analyze(img, note);
    $('#manual').onclick = () => { review.items = []; renderReview(); $('#add-name').focus(); };
  }
}

function toItem(x) {
  const food = x.match_id && db.foods[x.match_id];
  const gemPer100 = { kcal: x.kcal, p: x.protein, c: x.carbs, f: x.fat };
  if (food) {
    const it = {
      foodId: food.id, name: food.name, store: food.store, per100: { ...food.per100 }, offName: food.offName,
      grams: x.grams_from_note || usualGrams(food) || r0(x.grams_estimate) || '', estimate: r0(x.grams_estimate), learned: true,
      est: !x.grams_from_note && !usualGrams(food) && !!x.grams_estimate,
      packaged: !!food.packaged, terms: food.terms || x.search_terms, brand: food.brand,
      unitName: food.unitName || null, unitGrams: food.unitGrams || null,
      units: x.units && x.units !== 1 ? x.units : (median((food.unitsHist || []).slice(-5)) || x.units || 1),
    };
    if (it.unitGrams && !x.grams_from_note) { it.grams = r1(it.units * it.unitGrams); it.est = false; }
    return it;
  }
  const it = {
    foodId: null, name: x.name, store: 'Genérico', per100: gemPer100,
    grams: x.grams_from_note || r0(x.grams_estimate) || '', estimate: r0(x.grams_estimate), learned: false,
    est: !x.grams_from_note && !!x.grams_estimate,
    packaged: !!x.packaged, terms: x.search_terms || x.name, brand: x.brand || null,
    unitName: x.unit_name || null, unitGrams: x.packaged && x.unit_grams ? r1(x.unit_grams) : null, units: x.units || 1,
  };
  if (it.unitGrams && !x.grams_from_note) { it.grams = r1(it.units * it.unitGrams); it.est = false; }
  return it;
}

function renderReview() {
  $('#sheet-title').textContent = `${mealName()}, ${hhmm(Date.now())}`;
  $('#sheet-body').innerHTML = `
    ${review.img ? `<img class="review-img" src="${review.img}" alt="Tu foto"><button class="link link-mut r-detail" id="add-detail">${review.note ? 'Cambiar el detalle y repetir' : 'Añadir un detalle y repetir'}</button>` : ''}
    <div id="ri-list">${review.items.map(itemCard).join('')}</div>
    <div class="add-row">
      <input id="add-name" placeholder="Añadir otro alimento…" enterkeyhint="done" aria-label="Añadir otro alimento" autocomplete="off">
      <button class="btn-ghost" id="add-btn">Añadir</button>
    </div>
    <div class="total-bar" id="review-total"></div>`;
  review.items.forEach((_, i) => updateCard(i, true));
  updateTotal();
  if (!review.shown) {
    review.shown = true;
    if (!noMotion()) document.querySelectorAll('#ri-list .ri').forEach((c, k) => c.animate && c.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: OUT, delay: k * 50, fill: 'backwards' }));
  }
}
async function autoSearch() {
  for (let i = 0; i < review.items.length; i++) {
    const it = review.items[i];
    if (it.packaged && !it.learned && !it.offName) await searchOFF(i, it.terms || it.name, true);
  }
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (s) => /[aeiouáéó]$/i.test(s) ? s + 's' : s + 'es';
const storeOptions = (it) => Object.keys(STORES).map((s) => `<option${s === it.store ? ' selected' : ''}>${s}</option>`).join('');

function tagHtml(it) {
  if (it.est) return `<span class="tag est">≈ estimado</span>`;
  if (it.learned) { const u = it.foodId && db.foods[it.foodId] ? usualGrams(db.foods[it.foodId]) : null; return `<span class="tag learned">${u ? `sueles ${u} g` : 'conocido'}</span>`; }
  return `<span class="tag">nuevo</span>`;
}
const numStr = (v) => (v === '' || v == null ? '' : String(v).replace('.', ','));
function stepper(f, v, label, est) {
  const step = f === 'grams' ? '10 gramos' : 'una';
  return `<div class="gr">
    <button class="pm2" data-act="step" data-f2="${f}" data-d="-1" aria-label="${f === 'grams' ? 'Quitar' : 'Quitar'} ${step}">−</button>
    <label class="gv${est ? ' est' : ''}"><input class="nn" data-f="${f}" type="text" inputmode="${f === 'grams' ? 'numeric' : 'decimal'}" value="${esc(numStr(v))}" placeholder="—" autocomplete="off"><small>${esc(label)}</small></label>
    <button class="pm2" data-act="step" data-f2="${f}" data-d="1" aria-label="Añadir ${step}">+</button>
  </div>`;
}

function itemCard(it, i) {
  const units = !!it.unitGrams;
  return `<div class="ri" data-i="${i}">
    <div class="ri-top"><input data-f="name" value="${esc(it.name)}" aria-label="Nombre del alimento"><span data-tag>${tagHtml(it)}</span></div>
    ${units ? stepper('units', it.units, plural(it.unitName || 'unidad')) : stepper('grams', it.grams, 'gramos', it.est)}
    <div class="res" data-out></div>
    ${it.offName ? `<p class="hint" style="margin:8px 0 0">Producto: ${esc(it.offName)}</p>` : ''}
    <details class="fold"><summary data-sum></summary>
      <div class="ri-grid">
        <label>Súper<select data-f="store">${storeOptions(it)}</select></label>
        ${units ? `<label>Gramos por ${esc(it.unitName || 'unidad')}<input data-f="unitGrams" type="text" inputmode="decimal" value="${esc(numStr(it.unitGrams))}"></label>` : '<span></span>'}
      </div>
      <p class="small" style="margin-top:12px">Valores por 100 g</p>
      <div class="per100">
        ${[['kcal', 'Kcal'], ['p', 'Prot.'], ['c', 'Hidr.'], ['f', 'Grasa']].map(([k, n]) => `<label>${n}<input data-p="${k}" type="text" inputmode="decimal" value="${esc(numStr(r1(it.per100[k])))}"></label>`).join('')}
      </div>
      ${units ? `<button class="chip" data-act="togrames">Poner en gramos</button>` : it.packaged ? `<button class="chip" data-act="tounits">Contar por unidades</button>` : ''}
    </details>
    <div data-off></div>
    <div class="ri-actions"><button class="link link-mut" data-act="search">Buscar producto</button><button class="link danger" data-act="rm" aria-label="Quitar ${esc(it.name)}">Quitar</button></div>
  </div>`;
}

function updateCard(i, noTotal) {
  const el = $(`.ri[data-i="${i}"]`), it = review.items[i];
  if (!el || !it) return;
  const m = macrosOf(it);
  $('[data-out]', el).innerHTML = Number(it.grams) > 0
    ? `<span><span class="nn">${fmtN(m.kcal)}</span> <small class="u-kcal">kcal</small></span><span class="mac"><span class="mp">P ${r0(m.p)}</span> · <span class="mc">H ${r0(m.c)}</span> · <span class="mf">G ${r0(m.f)}</span>${it.unitGrams ? ` · ${r1(it.grams)} g` : ''}</span>`
    : `<span class="ask">¿Cuántos gramos? ${r0(it.per100.kcal)} kcal/100 g</span>`;
  $('[data-sum]', el).textContent = `${it.store} · ${r0(it.per100.kcal)} kcal/100 g`;
  $('[data-tag]', el).innerHTML = tagHtml(it);
  const gv = $('.gv', el); if (gv) gv.classList.toggle('est', !!it.est);
  if (!noTotal) updateTotal();
}
// Abajo: la barra del día con la comida nueva rayada y lo que quedará
function updateTotal() {
  const box = $('#review-total');
  if (!box || !review) return;
  const t = sum(review.items), g = db.settings.goals, ents = todayEntries();
  const left = g.kcal - sum(ents.flatMap((e) => e.items)).kcal - t.kcal;
  const missing = review.items.filter((it) => !(Number(it.grams) > 0)).length;
  box.innerHTML = `${dayBar(ents, g.kcal, { mini: true, extra: t.kcal })}
    <div class="total-line">
      <span><span class="mut s15">${left >= 0 ? 'Quedarán' : 'Te pasarás'}</span><br><span class="s13"><span class="mp">P ${r0(t.p)}</span> · <span class="mc">H ${r0(t.c)}</span> · <span class="mf">G ${r0(t.f)}</span></span></span>
      <span><span class="nn${left < 0 ? ' over' : ''}">${fmtN(Math.abs(left))}</span> <span class="mut s15">kcal</span></span>
    </div>
    <button class="btn-main" id="review-save">${missing ? 'Pon los gramos que faltan' : `Guardar ${esc(mealName().toLowerCase())} · ${fmtN(t.kcal)} kcal`}</button>`;
  const first = review.items.findIndex((it) => !(Number(it.grams) > 0));
  document.querySelectorAll('#ri-list .ri').forEach((el) => el.classList.toggle('need', Number(el.dataset.i) === first));
}

$('#sheet-body').addEventListener('input', (ev) => {
  const card = ev.target.closest('.ri'); if (!card) return;
  const i = Number(card.dataset.i), it = review.items[i];
  const f = ev.target.dataset.f, v = ev.target.value;
  if (f === 'name') it.name = v;
  if (f === 'grams') { it.grams = v.trim() === '' ? '' : toNum(v); it.est = false; }
  if (f === 'units') it.units = toNum(v);
  if (f === 'unitGrams') it.unitGrams = toNum(v);
  if (it.unitGrams != null && (f === 'units' || f === 'unitGrams')) it.grams = r1(it.units * it.unitGrams) || '';
  if (ev.target.dataset.p) it.per100[ev.target.dataset.p] = toNum(v);
  updateCard(i);
});

$('#sheet-body').addEventListener('change', (ev) => {
  if (ev.target.dataset.f !== 'store') return;
  const card = ev.target.closest('.ri'), i = Number(card.dataset.i), it = review.items[i];
  it.store = ev.target.value;
  if (STORES[it.store] || it.store === 'Otro') searchOFF(i, it.terms || it.name);
});

$('#sheet-body').addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.id === 'review-save') return saveReview();
  if (b.id === 'add-btn') return addManual();
  if (b.id === 'add-detail') return openNote(review.img);
  const card = b.closest('.ri'); if (!card) return;
  const i = Number(card.dataset.i), it = review.items[i];
  const act = b.dataset.act;
  if (act === 'step') {
    const f = b.dataset.f2, d = Number(b.dataset.d);
    if (f === 'grams') it.grams = Math.max(0, (Number(it.grams) || 0) + d * 10);
    else { it.units = Math.max(0, (Number(it.units) || 0) + d); it.grams = r1(it.units * it.unitGrams) || ''; }
    it.est = false;
    $(`[data-f="${f}"]`, card).value = numStr(f === 'grams' ? it.grams : it.units);
    updateCard(i);
    return;
  }
  if (act === 'togrames') { it.unitGrams = null; card.outerHTML = itemCard(it, i); updateCard(i); return; }
  if (act === 'tounits') { it.unitName = it.unitName || 'unidad'; it.units = 1; it.unitGrams = Number(it.grams) || 10; it.grams = it.unitGrams; card.outerHTML = itemCard(it, i); updateCard(i); return; }
  if (act === 'rm') {
    const [x] = review.items.splice(i, 1); review.offResults = {}; renderReview();
    const r = review;
    offerUndo(`Quitado: ${x.name}`, () => { if (review !== r) return; review.items.splice(i, 0, x); renderReview(); });
  }
  if (act === 'search') searchOFF(i, it.terms || it.name);
  if (act === 'offq') searchOFF(i, $('[data-offq]', card).value);
  if (b.dataset.pick != null) {
    const p = review.offResults[i][Number(b.dataset.pick)];
    it.per100 = p.per100; it.offName = p.label;
    if (p.serving && !it.unitGrams && it.packaged) { it.unitGrams = p.serving; it.unitName = it.unitName || 'ración'; it.units = 1; it.grams = p.serving; }
    card.outerHTML = itemCard(it, i);
    updateCard(i);
  }
});

$('#sheet-body').addEventListener('keydown', (ev) => {
  if (ev.key !== 'Enter') return;
  if (ev.target.id === 'add-name') { ev.preventDefault(); addManual(); }
  if (ev.target.dataset.offq != null) { ev.preventDefault(); const i = Number(ev.target.closest('.ri').dataset.i); searchOFF(i, ev.target.value); }
});

$('#sheet-cancel').addEventListener('click', () => {
  const r = review; review = null; closeSheet($('#sheet'));
  if (r && r.items.length) offerUndo('Comida descartada', () => { review = r; openSheet($('#sheet')); renderReview(); });
});

async function addManual() {
  const name = $('#add-name').value.trim();
  if (!name) return;
  const known = Object.values(db.foods).find((f) => norm(f.name) === norm(name));
  if (known) {
    review.items.push({ foodId: known.id, name: known.name, store: known.store, per100: { ...known.per100 }, offName: known.offName, grams: usualGrams(known) || '', estimate: 0, learned: true, est: false });
    renderReview(); return;
  }
  const btn = $('#add-btn'); btn.disabled = true; btn.textContent = 'Buscando…'; btn.setAttribute('aria-busy', 'true');
  try {
    const found = await callAI(null, name);
    found.forEach((x) => review.items.push(toItem(x)));
    renderReview();
  } catch (e) { toast('No he podido buscarlo: ' + e.message); btn.disabled = false; btn.textContent = 'Añadir'; }
}

/* ---------- Open Food Facts ---------- */

async function offQuery(q, brand) {
  const query = brand ? `${q} brands:"xx:${brand}"` : q;
  const url = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(query)}&page_size=12&langs=es&fields=code,product_name,product_name_es,brands,nutriments,quantity,serving_quantity`;
  const r = await fetch(url);
  if (!r.ok) throw new Error('Open Food Facts no responde');
  const d = await r.json();
  return (d.hits || [])
    .map((p) => {
      const n = p.nutriments || {};
      const kcal = n['energy-kcal_100g'] ?? (n['energy_100g'] ? n['energy_100g'] / 4.184 : null);
      if (kcal == null) return null;
      const brands = (Array.isArray(p.brands) ? p.brands : [p.brands]).filter(Boolean).map((b) => String(b).replace(/^xx:/, '')).join(', ');
      const name = p.product_name_es || p.product_name || 'Sin nombre';
      return {
        label: `${name}${brands ? ' · ' + brands : ''}${p.quantity ? ' · ' + p.quantity : ''}`,
        per100: { kcal: Number(kcal), p: Number(n.proteins_100g) || 0, c: Number(n.carbohydrates_100g) || 0, f: Number(n.fat_100g) || 0 },
        serving: Number(p.serving_quantity) > 0 ? Number(p.serving_quantity) : null,
      };
    })
    .filter(Boolean)
    .slice(0, 6);
}

async function searchOFF(i, q, auto = false) {
  const card = $(`.ri[data-i="${i}"]`), it = review.items[i];
  if (!card || !it) return;
  const box = $('[data-off]', card);
  // Si el producto es de una marca que no es la del súper (Gullón en Mercadona), no filtrar por la del súper.
  const storeBrand = STORES[it.store];
  const brand = storeBrand && (!it.brand || norm(it.brand).includes(storeBrand)) ? storeBrand : null;
  box.innerHTML = `<p class="hint" style="margin-top:8px">Buscando el producto…</p>`;
  const clean = (t) => norm(t).replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();
  const words = clean(q).split(' ').filter((w) => w.length > 2);
  const tries = [...new Set([clean(q), words.slice(0, 3).join(' '), words.slice(0, 2).join(' '), words.slice(-2).join(' ')].filter(Boolean))];
  let res = [];
  try {
    for (const t of tries) {
      if (brand) res = await offQuery(t, brand);
      if (!res.length) res = await offQuery(t, null);
      if (res.length) { q = t; break; }
    }
  } catch (e) {
    box.innerHTML = `<p class="hint">${esc(e.message)}. Puedes poner los valores a mano abajo.</p>`;
    return;
  }
  review.offResults = review.offResults || {};
  review.offResults[i] = res;
  box.innerHTML = `
    <div class="off-search"><input data-offq value="${esc(q)}" enterkeyhint="search" aria-label="Buscar producto"><button class="btn-ghost" data-act="offq">Buscar</button></div>
    <div class="off-results">${res.length
      ? res.map((p, k) => `<button data-pick="${k}">${esc(p.label)}<small>${r0(p.per100.kcal)} kcal · P ${r1(p.per100.p)} · H ${r1(p.per100.c)} · G ${r1(p.per100.f)} por 100 g</small></button>`).join('')
      : `<p class="hint">Sin resultados. Prueba con otras palabras o pon los valores a mano.</p>`}</div>
    ${auto && res.length ? `<p class="hint">Si alguno es el tuyo, tócalo para usar su etiqueta. Si no, se quedan los valores que ha leído la IA.</p>` : ''}`;
}

/* ---------- Guardar y aprender ---------- */

function saveReview() {
  const items = review.items.filter((it) => it.name.trim());
  if (!items.length) { toast('No hay nada que guardar'); return; }
  const missing = items.findIndex((it) => !(Number(it.grams) > 0));
  if (missing >= 0) {
    toast('Pon los gramos que faltan');
    $(`.ri[data-i="${review.items.indexOf(items[missing])}"]`)?.querySelector('[data-f="grams"],[data-f="units"]')?.focus();
    return;
  }
  const saved = items.map((it) => {
    let food = it.foodId && db.foods[it.foodId];
    if (!food) food = Object.values(db.foods).find((f) => norm(f.name) === norm(it.name) && f.store === it.store);
    if (!food) { food = { id: uid(), uses: 0, grams: [] }; db.foods[food.id] = food; }
    Object.assign(food, {
      name: it.name.trim(), store: it.store, per100: { ...it.per100 }, offName: it.offName || null,
      packaged: !!it.packaged, terms: it.terms || null, brand: it.brand || null,
      unitName: it.unitGrams ? it.unitName : null, unitGrams: it.unitGrams || null,
    });
    if (it.unitGrams) food.unitsHist = [...(food.unitsHist || []), Number(it.units)].slice(-10);
    food.grams = [...(food.grams || []), Number(it.grams)].slice(-10);
    food.uses = (food.uses || 0) + 1;
    return { foodId: food.id, name: food.name, grams: Number(it.grams), store: it.store, per100: { ...it.per100 },
      units: it.unitGrams ? Number(it.units) : null, unitName: it.unitGrams ? it.unitName : null };
  });
  const now = new Date(), g = db.settings.goals;
  const before = sum(todayEntries().flatMap((e) => e.items));
  const entry = { id: uid(), ts: now.getTime(), date: dayKey(now), meal: mealName(now), items: saved };
  db.entries.push(entry);
  save();
  const t = sum(saved);
  // «Proteína hecha» se celebra una vez al día, cuando esta comida cruza el objetivo
  const crossed = before.p < g.p && before.p + t.p >= g.p && localStorage.getItem('macros-prot') !== entry.date;
  if (crossed) localStorage.setItem('macros-prot', entry.date);
  justSaved = { id: entry.id, before, crossed };
  review = null; closeSheet($('#sheet'));
  show('hoy');
  offerUndo(`${entry.meal} guardad${fem(entry.meal)} · ${fmtN(t.kcal)} kcal`, () => {
    db.entries = db.entries.filter((e) => e.id !== entry.id); save(); refreshMeals();
  });
}

/* ---------- Arranque ---------- */

if (!hasKey()) setTimeout(() => toast('Empieza poniendo tu clave de Claude en Ajustes', 4000), 600);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
