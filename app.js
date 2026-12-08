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
const APP_VERSION = 'v7';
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
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), ms);
}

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
  document.querySelectorAll('.view').forEach((v) => (v.hidden = v.id !== 'view-' + view));
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.view === view));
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

function renderHoy() {
  const today = dayKey();
  const d = new Date();
  $('#hoy-fecha').textContent = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase());
  const entries = db.entries.filter((e) => e.date === today);
  const t = sum(entries.flatMap((e) => e.items));
  const g = db.settings.goals;
  const left = r0(g.kcal - t.kcal);
  $('#goals').innerHTML = `
    <div class="kcal-big"><b>${r0(t.kcal)}</b><span>/ ${g.kcal} kcal · ${left >= 0 ? `quedan ${left}` : `te pasas ${-left}`}</span></div>
    ${bar(t.kcal, g.kcal)}
    <div class="macros3">
      ${[['p', 'Proteína'], ['c', 'Hidratos'], ['f', 'Grasa']].map(([k, n]) => `
        <div class="macro ${k}"><small>${n}</small><b>${r0(t[k])}</b><small style="display:inline"> / ${g[k]} g</small>${bar(t[k], g[k])}</div>`).join('')}
    </div>`;
  $('#hoy-gym').innerHTML = typeof gymTodayCard === 'function' ? gymTodayCard() : '';
  $('#hoy-lista').innerHTML = entries.length
    ? entries.slice().reverse().map(mealCard).join('')
    : `<p class="empty">Aún no has apuntado nada hoy.</p>`;
}

function mealCard(e) {
  const t = sum(e.items);
  const hora = new Date(e.ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  return `<div class="meal">
    <div class="meal-head"><h3>${esc(e.meal)}</h3><span>${hora} · ${r0(t.kcal)} kcal · ${r0(t.p)} P</span></div>
    ${e.items.map((it) => {
      const m = macrosOf(it);
      const qty = it.units ? `${r1(it.units)} ${esc(it.units === 1 ? it.unitName : plural(it.unitName))} · ${r0(it.grams)} g` : `${r0(it.grams)} g`;
      return `<div class="item"><span>${esc(it.name)} <span class="m">${qty}</span></span><span class="m">${r0(m.kcal)} kcal · ${r1(m.p)} P</span></div>`;
    }).join('')}
    <div class="ri-actions"><span></span><button class="link danger" data-del="${e.id}">Borrar</button></div>
  </div>`;
}

document.addEventListener('click', (ev) => {
  const del = ev.target.closest('[data-del]');
  if (!del) return;
  const id = del.dataset.del;
  if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = '¿Seguro? Toca otra vez'; return; }
  db.entries = db.entries.filter((e) => e.id !== id);
  save();
  renderHoy(); if (!$('#view-historial').hidden) renderHistorial();
});

/* ---------- Historial ---------- */

function renderHistorial() {
  const byDay = {};
  db.entries.forEach((e) => (byDay[e.date] = byDay[e.date] || []).push(e));
  const wDays = (db.gym?.workouts || []).map((w) => w.date);
  const days = [...new Set([...Object.keys(byDay), ...wDays])].sort().reverse().slice(0, 60);
  if (!days.length) { $('#historial-lista').innerHTML = `<p class="empty">Todavía no hay días guardados.</p>`; return; }
  const g = db.settings.goals;
  $('#historial-lista').innerHTML = days.map((d) => {
    const t = sum((byDay[d] || []).flatMap((e) => e.items));
    const label = new Date(d + 'T12:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
    return `<details class="day"><summary><strong>${label}${gymDayTag(d)}</strong><span>${byDay[d] ? `${r0(t.kcal)}/${g.kcal} kcal · ${r0(t.p)}/${g.p} P` : 'sin comidas apuntadas'}</span></summary>
      ${gymDayHtml(d)}${(byDay[d] || []).map(mealCard).join('')}</details>`;
  }).join('');
}

/* ---------- Ajustes ---------- */

function renderAjustes() {
  const s = db.settings;
  $('#app-version').textContent = `Macros ${APP_VERSION}` + (s.goodModel ? ` · último modelo que funcionó: ${s.goodModel}` : '');
  $('#g-kcal').value = s.goals.kcal; $('#g-p').value = s.goals.p; $('#g-c').value = s.goals.c; $('#g-f').value = s.goals.f;
  $('#s-phase').value = s.phase || 'deficit';
  $('#s-weight').value = s.weight ? String(s.weight).replace('.', ',') : '';
  phaseTip();
  $('#s-key').value = s.apiKey;
  $('#s-claude').value = s.claudeKey || '';
  const sel = $('#s-model');
  if (![...sel.options].some((o) => o.value === s.model)) sel.innerHTML = `<option>${esc(s.model)}</option>` + sel.innerHTML;
  sel.value = s.model;
  const foods = Object.values(db.foods).sort((a, b) => b.uses - a.uses);
  $('#foods-lista').innerHTML = foods.length ? foods.map((f) => `
    <div class="food-row"><div>${esc(f.name)}<small>${esc(f.store)} · sueles ${usualGrams(f) ?? '?'} g · ${r0(f.per100.kcal)} kcal/100 g</small></div>
    <button class="link danger" data-forget="${f.id}">Olvidar</button></div>`).join('')
    : `<p class="hint">Aquí aparecerá lo que la app vaya aprendiendo de ti.</p>`;
}

$('#foods-lista').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-forget]');
  if (!b) return;
  delete db.foods[b.dataset.forget]; save(); renderAjustes();
});

// Proteína orientativa por fase: más alta en déficit para no perder músculo.
const PROT_PER_KG = { deficit: 2.2, volumen: 1.8, mantener: 2 };
function phaseTip() {
  const ph = $('#s-phase').value, w = parseFloat($('#s-weight').value.replace(',', '.'));
  const kcal = { deficit: 'Calorías: unas 300–500 por debajo de tu mantenimiento. En déficit es normal que la fuerza suba más despacio; la app tarda más en proponerte descargas.',
    volumen: 'Calorías: unas 200–300 por encima de tu mantenimiento, para ganar músculo sin perder la definición. Si subes más de ~0,5 kg al mes, baja un poco.',
    mantener: 'Calorías: las de tu mantenimiento.' }[ph];
  const btn = $('#btn-phase-p');
  if (w > 0) {
    const p = Math.round((w * PROT_PER_KG[ph]) / 5) * 5;
    $('#phase-tip').textContent = `Proteína recomendada: unos ${p} g al día (${PROT_PER_KG[ph].toLocaleString('es-ES')} g por kilo). ${kcal}`;
    btn.hidden = Number($('#g-p').value) === p; btn.textContent = `Poner ${p} g como objetivo de proteína`; btn.dataset.p = p;
  } else { $('#phase-tip').textContent = 'Pon tu peso y te digo cuánta proteína te toca. ' + kcal; btn.hidden = true; }
}
$('#s-phase').addEventListener('change', phaseTip);
$('#s-weight').addEventListener('input', phaseTip);
$('#g-p').addEventListener('input', phaseTip);
$('#btn-phase-p').addEventListener('click', (ev) => { $('#g-p').value = ev.target.dataset.p; phaseTip(); toast('Dale a «Guardar ajustes» para aplicarlo'); });

$('#btn-guardar-ajustes').addEventListener('click', () => {
  const n = (id, def) => Math.max(0, Number($(id).value) || def);
  db.settings.goals = { kcal: n('#g-kcal', 2500), p: n('#g-p', 160), c: n('#g-c', 280), f: n('#g-f', 75) };
  db.settings.apiKey = $('#s-key').value.trim();
  db.settings.claudeKey = $('#s-claude').value.trim();
  db.settings.model = $('#s-model').value || DEFAULT_MODEL;
  db.settings.phase = $('#s-phase').value;
  db.settings.weight = parseFloat($('#s-weight').value.replace(',', '.')) || null;
  save(); toast('Ajustes guardados'); show('hoy');
});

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
    msg.textContent = 'La clave funciona. Dale a «Guardar ajustes».';
  } catch (e) {
    msg.textContent = 'No funciona: ' + e.message;
  }
});

$('#btn-export').addEventListener('click', async () => {
  const data = JSON.stringify({ ...db, settings: { ...db.settings, apiKey: '', claudeKey: '' } }, null, 1);
  const name = `macros-${dayKey()}.json`;
  const file = new File([data], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
});

$('#import-input').addEventListener('change', async (ev) => {
  const f = ev.target.files[0]; ev.target.value = '';
  if (!f) return;
  try {
    const d = JSON.parse(await f.text());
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

$('#photo-input').addEventListener('change', async (ev) => {
  const f = ev.target.files[0]; ev.target.value = '';
  if (!f) return;
  if (!hasKey()) { toast('Primero pon tu clave de Claude en Ajustes'); show('ajustes'); return; }
  try {
    const img = await shrink(f);
    openNote(img);
  } catch (e) { toast('No he podido leer la foto'); }
});
$('#btn-escribir').addEventListener('click', () => {
  if (!hasKey()) { toast('Primero pon tu clave de Claude en Ajustes'); show('ajustes'); return; }
  openNote(null);
});

function openNote(img) {
  pending = { img };
  $('#note-img').hidden = !img; if (img) $('#note-img').src = img;
  $('#note-title').textContent = img ? 'Foto lista' : '¿Qué has comido?';
  $('#note-text').placeholder = img ? 'Opcional: gramos o detalles («arroz 150, pollo 200»)' : 'Ej.: 200 g de pollo, 150 de arroz, un plátano';
  $('#note-text').value = '';
  $('#note').hidden = false;
  if (!img) setTimeout(() => $('#note-text').focus(), 50);
}
$('#note-cancel').addEventListener('click', () => { $('#note').hidden = true; pending = null; });
$('#note-go').addEventListener('click', () => {
  const text = $('#note-text').value.trim();
  if (!pending.img && !text) { toast('Escribe qué has comido'); return; }
  $('#note').hidden = true;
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
      try { return await callGemini(img, note); } catch (e2) { throw new Error(`${why}. Gemini tampoco: ${e2.message}`); }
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
    msg.textContent = 'La clave funciona. Dale a «Guardar ajustes».';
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
  throw new Error(`Gemini está saturado ahora mismo. Prueba en un minuto. [${APP_VERSION}] Modelos probados: ${tried.join(', ')}. Último error: ${lastErr.message}`);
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
  review = { img, items: [] };
  $('#sheet').hidden = false;
  $('#sheet-title').textContent = 'Analizando…';
  $('#sheet-body').innerHTML = `${img ? `<img class="review-img" src="${img}" alt="">` : ''}<div class="loading"><div class="spinner"></div>Mirando qué hay en el plato…</div>`;
  try {
    const found = await callAI(img, note);
    if (!review) return; // cancelado
    review.items = found.map(toItem);
    if (!review.items.length) toast('No he reconocido comida. Añádela a mano.');
    renderReview();
    autoSearch();
  } catch (e) {
    if (!review) return;
    $('#sheet-title').textContent = 'Algo ha fallado';
    $('#sheet-body').innerHTML = `<p class="hint">${esc(e.message)}</p><button class="btn-main" id="retry">Reintentar</button>`;
    $('#retry').onclick = () => analyze(img, note);
  }
}

function toItem(x) {
  const food = x.match_id && db.foods[x.match_id];
  const gemPer100 = { kcal: x.kcal, p: x.protein, c: x.carbs, f: x.fat };
  if (food) {
    const it = {
      foodId: food.id, name: food.name, store: food.store, per100: { ...food.per100 }, offName: food.offName,
      grams: x.grams_from_note || usualGrams(food) || '', estimate: r0(x.grams_estimate), learned: true,
      packaged: !!food.packaged, terms: food.terms || x.search_terms, brand: food.brand,
      unitName: food.unitName || null, unitGrams: food.unitGrams || null,
      units: x.units && x.units !== 1 ? x.units : (median((food.unitsHist || []).slice(-5)) || x.units || 1),
    };
    if (it.unitGrams && !x.grams_from_note) it.grams = r1(it.units * it.unitGrams);
    return it;
  }
  const it = {
    foodId: null, name: x.name, store: 'Genérico', per100: gemPer100,
    grams: x.grams_from_note || '', estimate: r0(x.grams_estimate), learned: false,
    packaged: !!x.packaged, terms: x.search_terms || x.name, brand: x.brand || null,
    unitName: x.unit_name || null, unitGrams: x.packaged && x.unit_grams ? r1(x.unit_grams) : null, units: x.units || 1,
  };
  if (it.unitGrams && !x.grams_from_note) it.grams = r1(it.units * it.unitGrams);
  return it;
}

function renderReview() {
  $('#sheet-title').textContent = 'Revisar comida';
  const items = review.items;
  $('#sheet-body').innerHTML = `
    ${review.img ? `<img class="review-img" src="${review.img}" alt="">` : ''}
    <div id="ri-list">${items.map(itemCard).join('')}</div>
    <div class="off-search" style="margin-bottom:12px">
      <input id="add-name" placeholder="Añadir otro alimento…" enterkeyhint="done">
      <button class="btn-ghost" id="add-btn">Añadir</button>
    </div>
    <div class="total-bar">
      <div class="total-line" id="review-total"></div>
      <button class="btn-main" id="review-save">Guardar ${esc(mealName().toLowerCase())}</button>
    </div>`;
  items.forEach((_, i) => updateCard(i));
  updateTotal();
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

function itemCard(it, i) {
  const usual = it.foodId && db.foods[it.foodId] ? usualGrams(db.foods[it.foodId]) : null;
  const tag = it.learned ? `<span class="tag learned">${usual ? `sueles ${usual} g` : 'conocido'}</span>` : `<span class="tag">nuevo</span>`;
  return `<div class="ri${it.grams ? '' : ' need'}" data-i="${i}">
    <div class="ri-top"><input data-f="name" value="${esc(it.name)}" aria-label="Nombre">${tag}</div>
    ${it.unitGrams ? `
    <div class="ri-grid">
      <label>${esc(cap(plural(it.unitName || 'unidad')))}<input data-f="units" type="number" inputmode="decimal" value="${esc(it.units)}"></label>
      <label>Gramos por ${esc(it.unitName || 'unidad')}<input data-f="unitGrams" type="number" inputmode="decimal" value="${esc(it.unitGrams)}"></label>
    </div>
    <div class="ri-grid">
      <label>Súper<select data-f="store">${storeOptions(it)}</select></label>
      <label>&nbsp;<button class="chip" data-act="togrames" style="margin-top:10px">Poner en gramos</button></label>
    </div>` : `
    <div class="ri-grid">
      <label>Gramos<input data-f="grams" type="number" inputmode="decimal" value="${esc(it.grams)}" placeholder="${it.estimate ? '≈ ' + it.estimate : 'g'}">
        ${!it.grams && it.estimate ? `<button class="chip" data-act="est">Usar ≈ ${it.estimate} g</button>` : ''}</label>
      <label>Súper<select data-f="store">${storeOptions(it)}</select></label>
    </div>
    ${it.packaged ? `<button class="chip" data-act="tounits">Contar por unidades</button>` : ''}`}
    ${it.offName ? `<p class="hint" style="margin:8px 0 0">Producto: ${esc(it.offName)}</p>` : ''}
    <div class="ri-macros" data-out></div>
    <div data-off></div>
    <details class="ed"><summary class="hint" style="margin:8px 0 0">Valores por 100 g</summary>
      <div class="per100">
        ${[['kcal', 'Kcal'], ['p', 'Prot.'], ['c', 'Hidr.'], ['f', 'Grasa']].map(([k, n]) => `<label>${n}<input data-p="${k}" type="number" inputmode="decimal" value="${r1(it.per100[k])}"></label>`).join('')}
      </div>
    </details>
    <div class="ri-actions"><button class="link" data-act="search">Buscar producto</button><button class="link danger" data-act="rm">Quitar</button></div>
  </div>`;
}

function updateCard(i) {
  const el = $(`.ri[data-i="${i}"]`), it = review.items[i];
  if (!el || !it) return;
  const m = macrosOf(it);
  el.classList.toggle('need', !it.grams);
  $('[data-out]', el).innerHTML = it.grams
    ? `<b>${r0(m.kcal)} kcal</b> · P ${r1(m.p)} · H ${r1(m.c)} · G ${r1(m.f)}${it.unitGrams ? ` · ${r1(it.grams)} g` : ''}`
    : `Pon los gramos (${r0(it.per100.kcal)} kcal/100 g)`;
  updateTotal();
}
function updateTotal() {
  const t = sum(review.items);
  const tl = $('#review-total');
  if (tl) tl.innerHTML = `<strong>${r0(t.kcal)} kcal</strong><span>P ${r0(t.p)} · H ${r0(t.c)} · G ${r0(t.f)}</span>`;
}

$('#sheet-body').addEventListener('input', (ev) => {
  const card = ev.target.closest('.ri'); if (!card) return;
  const i = Number(card.dataset.i), it = review.items[i];
  if (ev.target.dataset.f === 'name') it.name = ev.target.value;
  if (ev.target.dataset.f === 'grams') { it.grams = ev.target.value === '' ? '' : Number(ev.target.value); const chip = $('[data-act="est"]', card); if (chip) chip.remove(); }
  if (ev.target.dataset.f === 'units') it.units = Number(ev.target.value) || 0;
  if (ev.target.dataset.f === 'unitGrams') it.unitGrams = Number(ev.target.value) || 0;
  if (it.unitGrams != null && (ev.target.dataset.f === 'units' || ev.target.dataset.f === 'unitGrams')) it.grams = r1(it.units * it.unitGrams) || '';
  if (ev.target.dataset.p) it.per100[ev.target.dataset.p] = Number(ev.target.value) || 0;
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
  const card = b.closest('.ri'); if (!card) return;
  const i = Number(card.dataset.i), it = review.items[i];
  const act = b.dataset.act;
  if (act === 'est') { ev.preventDefault(); it.grams = it.estimate; $('[data-f="grams"]', card).value = it.estimate; b.remove(); updateCard(i); }
  if (act === 'togrames') { it.unitGrams = null; card.outerHTML = itemCard(it, i); updateCard(i); return; }
  if (act === 'tounits') { it.unitName = it.unitName || 'unidad'; it.units = 1; it.unitGrams = Number(it.grams) || 10; it.grams = it.unitGrams; card.outerHTML = itemCard(it, i); updateCard(i); return; }
  if (act === 'rm') { review.items.splice(i, 1); review.offResults = {}; renderReview(); }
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

$('#sheet-cancel').addEventListener('click', () => { review = null; $('#sheet').hidden = true; });

async function addManual() {
  const name = $('#add-name').value.trim();
  if (!name) return;
  const known = Object.values(db.foods).find((f) => norm(f.name) === norm(name));
  if (known) {
    review.items.push({ foodId: known.id, name: known.name, store: known.store, per100: { ...known.per100 }, offName: known.offName, grams: usualGrams(known) || '', estimate: 0, learned: true });
    renderReview(); return;
  }
  const btn = $('#add-btn'); btn.disabled = true; btn.textContent = '…';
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
    ${auto && res.length ? `<p class="hint">Si alguno es el tuyo, tócalo para usar su etiqueta. Si no, se quedan los valores que ha leído Gemini.</p>` : ''}`;
}

/* ---------- Guardar y aprender ---------- */

function saveReview() {
  const items = review.items.filter((it) => it.name.trim());
  if (!items.length) { toast('No hay nada que guardar'); return; }
  const missing = items.findIndex((it) => !(Number(it.grams) > 0));
  if (missing >= 0) {
    toast('Falta poner los gramos');
    $(`.ri[data-i="${review.items.indexOf(items[missing])}"] [data-f="grams"]`)?.focus();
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
  const now = new Date();
  db.entries.push({ id: uid(), ts: now.getTime(), date: dayKey(now), meal: mealName(now), items: saved });
  save();
  review = null; $('#sheet').hidden = true;
  show('hoy');
  const t = sum(saved);
  toast(`Guardado: ${r0(t.kcal)} kcal · ${r0(t.p)} g de proteína`);
}

/* ---------- Arranque ---------- */

if (!hasKey()) setTimeout(() => toast('Empieza poniendo tu clave de Claude en Ajustes', 4000), 600);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
