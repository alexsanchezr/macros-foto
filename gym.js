'use strict';
/* ---------- Gym: rutinas, entreno en marcha, entrenador, récords, progreso y mapa muscular ----------
   Usa lo que define app.js: db, save, $, esc, uid, toast, show, dayKey, sum, norm, r0, r1. */

const MUSCLES = {
  pecho: 'Pecho', hombro: 'Hombros', biceps: 'Bíceps', triceps: 'Tríceps', antebrazo: 'Antebrazos',
  abdomen: 'Abdomen', oblicuos: 'Oblicuos', dorsal: 'Dorsales', trapecio: 'Trapecio', lumbar: 'Lumbar',
  gluteo: 'Glúteos', cuadriceps: 'Cuádriceps', isquios: 'Isquios', aductores: 'Aductores', gemelo: 'Gemelos',
};

// [nombre, músculos principales, secundarios, opciones]  opciones: bw = sin peso (sube por reps) · seg = se mide en segundos · m = mancuernas (salto de 2 kg)
const CATALOG_RAW = [
  ['Press banca con barra', 'pecho', 'triceps hombro'],
  ['Press banca inclinado con barra', 'pecho', 'hombro triceps'],
  ['Press banca con mancuernas', 'pecho', 'triceps hombro', 'm'],
  ['Press inclinado con mancuernas', 'pecho', 'hombro triceps', 'm'],
  ['Press de pecho en máquina', 'pecho', 'triceps hombro'],
  ['Press inclinado en máquina', 'pecho', 'hombro triceps'],
  ['Aperturas con mancuernas', 'pecho', 'hombro', 'm'],
  ['Cruce de poleas', 'pecho', ''],
  ['Contractora (pec deck)', 'pecho', ''],
  ['Fondos en paralelas', 'pecho triceps', 'hombro'],
  ['Flexiones', 'pecho', 'triceps hombro abdomen', 'bw'],
  ['Dominadas', 'dorsal', 'biceps antebrazo'],
  ['Dominadas supinas', 'dorsal biceps', 'antebrazo'],
  ['Jalón al pecho', 'dorsal', 'biceps'],
  ['Jalón agarre estrecho', 'dorsal', 'biceps'],
  ['Remo con barra', 'dorsal trapecio', 'biceps lumbar'],
  ['Remo con mancuerna', 'dorsal', 'biceps trapecio', 'm'],
  ['Remo en polea baja', 'dorsal trapecio', 'biceps'],
  ['Remo en máquina', 'dorsal trapecio', 'biceps'],
  ['Remo en T', 'dorsal trapecio', 'biceps lumbar'],
  ['Pullover en polea', 'dorsal', ''],
  ['Peso muerto', 'lumbar isquios gluteo', 'trapecio antebrazo cuadriceps dorsal'],
  ['Encogimientos', 'trapecio', 'antebrazo'],
  ['Hiperextensiones', 'lumbar', 'gluteo isquios'],
  ['Face pull', 'hombro', 'trapecio'],
  ['Press militar con barra', 'hombro', 'triceps'],
  ['Press de hombro con mancuernas', 'hombro', 'triceps', 'm'],
  ['Press de hombro en máquina', 'hombro', 'triceps'],
  ['Elevaciones laterales', 'hombro', '', 'm'],
  ['Elevaciones laterales en polea', 'hombro', ''],
  ['Pájaros (deltoides posterior)', 'hombro', 'trapecio', 'm'],
  ['Deltoides posterior en máquina', 'hombro', 'trapecio'],
  ['Elevaciones frontales', 'hombro', '', 'm'],
  ['Curl con barra', 'biceps', 'antebrazo'],
  ['Curl con barra Z', 'biceps', 'antebrazo'],
  ['Curl con mancuernas', 'biceps', 'antebrazo', 'm'],
  ['Curl inclinado con mancuernas', 'biceps', '', 'm'],
  ['Curl martillo', 'biceps antebrazo', '', 'm'],
  ['Curl en polea', 'biceps', ''],
  ['Curl predicador', 'biceps', ''],
  ['Extensión de tríceps en polea', 'triceps', ''],
  ['Extensión de tríceps con cuerda', 'triceps', ''],
  ['Extensión de tríceps sobre la cabeza', 'triceps', ''],
  ['Press francés', 'triceps', ''],
  ['Press banca agarre cerrado', 'triceps', 'pecho hombro'],
  ['Curl de muñeca', 'antebrazo', ''],
  ['Sentadilla con barra', 'cuadriceps gluteo', 'aductores lumbar'],
  ['Sentadilla frontal', 'cuadriceps', 'gluteo abdomen'],
  ['Sentadilla hack', 'cuadriceps', 'gluteo'],
  ['Sentadilla en multipower', 'cuadriceps gluteo', ''],
  ['Prensa de piernas', 'cuadriceps gluteo', 'aductores'],
  ['Zancadas', 'cuadriceps gluteo', 'isquios', 'm'],
  ['Sentadilla búlgara', 'cuadriceps gluteo', 'aductores', 'm'],
  ['Extensión de cuádriceps', 'cuadriceps', ''],
  ['Curl femoral tumbado', 'isquios', ''],
  ['Curl femoral sentado', 'isquios', ''],
  ['Peso muerto rumano', 'isquios gluteo', 'lumbar'],
  ['Hip thrust', 'gluteo', 'isquios'],
  ['Patada de glúteo en polea', 'gluteo', ''],
  ['Abductores en máquina', 'gluteo', ''],
  ['Aductores en máquina', 'aductores', ''],
  ['Elevación de gemelos de pie', 'gemelo', ''],
  ['Elevación de gemelos sentado', 'gemelo', ''],
  ['Gemelos en prensa', 'gemelo', ''],
  ['Crunch', 'abdomen', '', 'bw'],
  ['Crunch en polea', 'abdomen', ''],
  ['Elevaciones de piernas colgado', 'abdomen', 'oblicuos', 'bw'],
  ['Rueda abdominal', 'abdomen', 'oblicuos', 'bw'],
  ['Plancha', 'abdomen', 'oblicuos', 'bw seg'],
  ['Russian twist', 'oblicuos', 'abdomen'],
  ['Leñador en polea', 'oblicuos', 'abdomen'],
];

const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const CATALOG = {};
CATALOG_RAW.forEach(([name, p, s, o = '']) => {
  const id = slug(name);
  CATALOG[id] = { id, name, prim: p.split(' '), sec: s ? s.split(' ') : [], bw: o.includes('bw'), seg: o.includes('seg'), inc: o.includes('m') ? 2 : 2.5 };
});

function G() {
  const g = db.gym || (db.gym = {});
  g.routines = g.routines || [];
  g.workouts = g.workouts || [];
  g.custom = g.custom || {};
  if (g.active === undefined) g.active = null;
  return g;
}
const exById = (id) => CATALOG[id] || G().custom[id] || { id, name: 'Ejercicio borrado', prim: [], sec: [], inc: 2.5 };
const RESTS = [45, 60, 90, 120, 150, 180, 240, 300];
const PHASES = { deficit: 'Déficit', volumen: 'Volumen limpio', mantener: 'Mantenimiento' };
const phase = () => db.settings.phase || 'deficit';

/* ---------- Utilidades ---------- */

const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : null; };
const e1rm = (kg, reps) => (kg > 0 && reps > 0 ? kg * (1 + Math.min(reps, 15) / 30) : 0); // fórmula de Epley
const fmtKg = (n) => (Math.round((n || 0) * 100) / 100).toLocaleString('es-ES');
const fmtInt = (n) => Math.round(n || 0).toLocaleString('es-ES');
const roundTo = (v, step) => Math.round(v / step) * step;
const fmtDur = (ms) => { const m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
function clock(s) {
  s = Math.max(0, Math.floor(s));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
}
const dayProtein = (date) => sum(db.entries.filter((e) => e.date === date).flatMap((e) => e.items)).p;
const volume = (w) => w.exercises.reduce((t, e) => t + e.sets.reduce((a, s) => a + (s.kg || 0) * (s.reps || 0), 0), 0);
const setCount = (w) => w.exercises.reduce((t, e) => t + e.sets.length, 0);
const sorted = () => [...G().workouts].sort((a, b) => a.start - b.start);
function relDay(ts) {
  const d = Math.round((new Date(dayKey() + 'T12:00') - new Date(dayKey(new Date(ts)) + 'T12:00')) / 864e5);
  return d === 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`;
}
function parseRange(t) {
  const m = String(t || '').match(/(\d+)\s*(?:[-–a]\s*(\d+))?/);
  if (!m) return null;
  const lo = Number(m[1]), hi = Number(m[2] || m[1]);
  return { lo: Math.min(lo, hi), hi: Math.max(lo, hi) };
}
function setTxt(s, ex) {
  const t = s.kg > 0 ? `${fmtKg(s.kg)}×${s.reps}` : `${s.reps}${ex.seg ? ' s' : ''}`;
  return s.pr ? `<b class="pr-txt">${t}</b>` : t;
}
function sure(b, txt = '¿Seguro? Toca otra vez') {
  if (b.dataset.sure === '1') return true;
  b.dataset.sure = '1'; b.dataset.old = b.textContent; b.textContent = txt;
  setTimeout(() => { if (b.isConnected && b.dataset.sure === '1') { b.dataset.sure = ''; b.textContent = b.dataset.old; } }, 3500);
  return false;
}

/* ---------- Historial de un ejercicio ---------- */

// Sesiones de un ejercicio, de la más vieja a la más nueva. Con rid, primero las de esa rutina
// (así el día pesado se compara con el día pesado y el ligero con el ligero).
function sessions(exId, rid) {
  const all = [];
  sorted().forEach((w) => {
    const es = w.exercises.filter((e) => e.exId === exId);
    if (!es.length) return;
    const sets = es.flatMap((e) => e.sets);
    all.push({
      w, sets, deload: es.some((e) => e.deload), date: w.date, start: w.start,
      kg: Math.max(...sets.map((s) => s.kg || 0)),
      e1: Math.max(...sets.map((s) => e1rm(s.kg, s.reps))),
      vol: sets.reduce((a, s) => a + (s.kg || 0) * (s.reps || 0), 0),
      reps: Math.max(...sets.map((s) => s.reps || 0)),
    });
  });
  if (rid) { const same = all.filter((s) => s.w.routineId === rid); if (same.length) return same; }
  return all;
}

/* ---------- Entrenador: qué toca hoy ---------- */

function suggest(e) {
  const ex = exById(e.exId), range = parseRange(e.target);
  const ss = sessions(e.exId, e.rid);
  if (!ss.length) return null;
  const last = ss[ss.length - 1];
  const top = last.kg;
  const atTop = last.sets.filter((s) => (s.kg || 0) === top);
  const minReps = Math.min(...atTop.map((s) => s.reps || 0));
  const unit = ex.seg ? 's' : 'reps';

  // Sin peso: se progresa por repeticiones (o segundos).
  if (ex.bw || (top === 0 && !range)) {
    const best = Math.max(...last.sets.map((s) => s.reps || 0));
    return { kg: 0, reps: best + 1, why: `Intenta ${best + 1} ${unit}, una más que la última vez` };
  }

  // ¿Estancado? Sesiones desde la última descarga sin mejorar el 1RM estimado.
  const need = phase() === 'deficit' ? 3 : 2;
  const lastDel = ss.map((s) => s.deload).lastIndexOf(true);
  const seg = ss.slice(lastDel + 1);
  if (top > 0 && seg.length > need) {
    const before = Math.max(...seg.slice(0, -need).map((s) => s.e1));
    const recent = Math.max(...seg.slice(-need).map((s) => s.e1));
    if (recent <= before) {
      const kg = Math.max(ex.inc, roundTo(top * 0.9, ex.inc));
      return {
        kg, reps: range ? range.hi : minReps, deload: true,
        why: phase() === 'deficit'
          ? `${need} sesiones sin mejorar (normal en déficit). Hoy descarga a ${fmtKg(kg)} kg y vuelve a subir desde ahí`
          : `${need} sesiones sin mejorar: hoy descarga a ${fmtKg(kg)} kg (−10 %) y vuelve a subir desde ahí`,
      };
    }
  }

  // Doble progresión: cuando llegas al tope de reps en todas las series, sube peso.
  if (range) {
    if (atTop.every((s) => (s.reps || 0) >= range.hi)) {
      const kg = top + ex.inc;
      return { kg, reps: range.lo, why: `Hiciste ${range.hi} en todas: sube a ${fmtKg(kg)} kg y vuelve a ${range.lo} reps` };
    }
    const reps = Math.min(range.hi, minReps + 1);
    return { kg: top, reps, why: `Mismo peso, busca ${reps} reps. Subes cuando hagas ${range.hi} en todas` };
  }
  return { kg: top, reps: minReps + 1, why: `Mismo peso, intenta una rep más (${minReps + 1})` };
}

/* ---------- Entreno en marcha ---------- */

function newExEntry(exId, opt = {}) {
  const e = { exId, rid: opt.rid || null, target: opt.reps || '', rest: Number(opt.rest) || 120, sets: [] };
  const ss = sessions(exId, e.rid);
  const prev = ss.length ? ss[ss.length - 1].sets : [];
  const sug = suggest(e);
  e.sug = sug;
  if (sug && sug.deload) e.deload = true;
  const n = Math.max(1, Number(opt.sets) || prev.length || 3);
  const range = parseRange(e.target);
  for (let j = 0; j < n; j++) {
    const p = prev[j] || prev[prev.length - 1];
    e.sets.push({
      kg: '', reps: '', done: false,
      pkg: sug ? String(sug.kg) : p ? String(p.kg) : '',
      preps: sug ? String(sug.reps) : p ? String(p.reps) : range ? String(range.hi) : '',
    });
  }
  return e;
}

function startWorkout(r) {
  const g = G();
  if (g.active) { toast('Ya tienes un entreno en marcha'); show('gym'); return; }
  const a = { id: uid(), start: Date.now(), name: r ? r.name : 'Entreno libre', routineId: r ? r.id : null, exercises: [], restEnd: 0 };
  if (r) r.items.forEach((it) => a.exercises.push(newExEntry(it.exId, { rid: r.id, sets: it.sets, reps: it.reps, rest: it.rest })));
  g.active = a; save();
  show('gym');
}

function renderWorkout() {
  const a = G().active;
  $('#gym-body').innerHTML = `
    <header class="top w-top">
      <div><h1>${esc(a.name)}</h1><span class="hint num" id="w-clock"></span></div>
      <button class="btn-small" data-g="finish">Terminar</button>
    </header>
    ${a.exercises.map(exCard).join('') || '<p class="empty">Añade el primer ejercicio.</p>'}
    <button class="btn-ghost" data-g="add-ex">+ Añadir ejercicio</button>
    <button class="link danger center" data-g="discard">Descartar entreno</button>`;
  tick();
}

function exCard(e, i) {
  const ex = exById(e.exId);
  const ss = sessions(e.exId, e.rid);
  const prev = ss.length ? ss[ss.length - 1].sets : [];
  const unit = ex.seg ? 'seg' : 'reps';
  const rows = e.sets.map((s, j) => {
    const p = prev[j];
    const prevTxt = p ? (p.kg ? `${fmtKg(p.kg)}×${p.reps}` : `${p.reps}`) : '—';
    return `<div class="set${s.done ? ' done' : ''}" data-i="${i}" data-j="${j}">
      <span class="set-n">${s.pr ? '<b class="pr">PR</b>' : j + 1}</span>
      <span class="set-prev">${prevTxt}</span>
      ${ex.bw ? '<span class="set-bw">—</span>' : `<input class="set-in" data-k="kg" inputmode="decimal" value="${esc(s.kg)}" placeholder="${esc(s.pkg)}" aria-label="Kilos serie ${j + 1}">`}
      <input class="set-in" data-k="reps" inputmode="numeric" value="${esc(s.reps)}" placeholder="${esc(s.preps)}" aria-label="${unit} serie ${j + 1}">
      <button class="set-ok" data-g="check" aria-label="Marcar serie ${j + 1}">✓</button>
    </div>`;
  }).join('');
  return `<section class="ex-card">
    <div class="ex-head">
      <button class="ex-name" data-g="progress" data-ex="${e.exId}">${esc(ex.name)}</button>
      <button class="link" data-g="rest" data-i="${i}">Descanso ${clock(e.rest)}</button>
    </div>
    ${e.sug ? `<p class="coach${e.sug.deload ? ' deload' : ''}">${esc(e.sug.why)}</p>` : e.target ? '' : ''}
    ${e.target ? `<p class="hint target">Objetivo: ${esc(e.target)} ${unit}</p>` : ''}
    <div class="set set-h"><span>Serie</span><span>Anterior</span><span>${ex.bw ? '' : 'kg'}</span><span>${unit}</span><span></span></div>
    ${rows}
    <div class="ex-foot">
      <button class="link" data-g="add-set" data-i="${i}">+ Serie</button>
      <button class="link" data-g="rm-set" data-i="${i}">− Serie</button>
      <button class="link danger" data-g="rm-ex" data-i="${i}">Quitar</button>
    </div>
  </section>`;
}

function prOf(exId, kg, reps, a, self) {
  let any = false, mk = 0, me = 0, mr = 0;
  const consider = (x) => { any = true; mk = Math.max(mk, x.kg); me = Math.max(me, e1rm(x.kg, x.reps)); if (!x.kg) mr = Math.max(mr, x.reps); };
  G().workouts.forEach((w) => w.exercises.forEach((e) => { if (e.exId === exId) e.sets.forEach(consider); }));
  if (!any) return null; // primera vez: no hay con qué comparar
  a.exercises.forEach((e) => { if (e.exId === exId) e.sets.forEach((x) => { if (x.done && x !== self) consider({ kg: num(x.kg) || 0, reps: num(x.reps) || 0 }); }); });
  if (kg > 0 && kg > mk) return 'peso';
  if (kg > 0 && e1rm(kg, reps) > me + 0.05) return '1rm';
  if (!kg && !mk && reps > mr) return 'reps';
  return null;
}
function prText(pr, kg, reps, ex) {
  if (pr === 'peso') return `récord de peso en ${ex.name}: ${fmtKg(kg)} kg`;
  if (pr === '1rm') return `mejor marca en ${ex.name}: ${fmtKg(kg)}×${reps}`;
  return `récord en ${ex.name}: ${reps} ${ex.seg ? 's' : 'reps'}`;
}

function checkSet(i, j) {
  const a = G().active, e = a.exercises[i], s = e.sets[j], ex = exById(e.exId);
  unlockAudio();
  if (s.done) { s.done = false; s.pr = null; save(); renderWorkout(); return; }
  const kg = ex.bw ? 0 : num(s.kg) ?? num(s.pkg) ?? 0;
  const reps = num(s.reps) ?? num(s.preps);
  if (!(reps > 0)) {
    toast(ex.seg ? 'Pon los segundos' : 'Pon las repeticiones');
    $(`.set[data-i="${i}"][data-j="${j}"] [data-k="reps"]`)?.focus();
    return;
  }
  Object.assign(s, { kg: String(kg), reps: String(reps), done: true });
  // Las series siguientes sin rellenar toman esta como sugerencia si no tenían.
  e.sets.slice(j + 1).forEach((n) => { if (!n.done && !n.pkg) n.pkg = String(kg); if (!n.done && !n.preps) n.preps = String(reps); });
  s.pr = prOf(e.exId, kg, reps, a, s);
  a.restEnd = Date.now() + e.rest * 1000; a.restTotal = e.rest; a.restAlerted = false;
  save(); renderWorkout();
  if (s.pr) toast('¡' + cap(prText(s.pr, kg, reps, ex)) + '!', 4000);
}

function finishWorkout() {
  const g = G(), a = g.active;
  const exercises = a.exercises
    .map((e) => ({ exId: e.exId, deload: !!e.deload, sets: e.sets.filter((s) => s.done).map((s) => ({ kg: num(s.kg) || 0, reps: num(s.reps) || 0, pr: s.pr || null })) }))
    .filter((e) => e.sets.length);
  if (!exercises.length) { toast('No has marcado ninguna serie. Márcalas o descarta el entreno.'); return; }
  const w = { id: a.id, date: dayKey(new Date(a.start)), start: a.start, end: Date.now(), name: a.name, routineId: a.routineId, exercises };
  g.workouts.push(w); g.active = null; save(); tick();
  renderGym(); openSummary(w);
}

/* ---------- Temporizador de descanso ---------- */

let audioCtx = null;
function unlockAudio() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) {}
}
function beep() {
  try {
    unlockAudio();
    const t0 = audioCtx.currentTime;
    [0, 0.25, 0.5].forEach((t) => {
      const o = audioCtx.createOscillator(), gn = audioCtx.createGain();
      o.frequency.value = 880;
      gn.gain.setValueAtTime(0.0001, t0 + t);
      gn.gain.exponentialRampToValueAtTime(0.35, t0 + t + 0.02);
      gn.gain.exponentialRampToValueAtTime(0.0001, t0 + t + 0.18);
      o.connect(gn).connect(audioCtx.destination);
      o.start(t0 + t); o.stop(t0 + t + 0.2);
    });
  } catch (e) {}
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
}

function tick() {
  const a = db.gym && db.gym.active;
  const c = $('#w-clock');
  if (c && a) c.textContent = clock((Date.now() - a.start) / 1000);
  const bar = $('#rest');
  if (!a || !a.restEnd) { bar.hidden = true; document.body.classList.remove('resting'); return; }
  const left = (a.restEnd - Date.now()) / 1000;
  bar.hidden = false; document.body.classList.add('resting');
  if (left > 0) {
    bar.classList.remove('done');
    $('#rest-t').textContent = clock(Math.ceil(left));
    $('#rest-fill').style.width = `${Math.max(0, Math.min(100, (left / (a.restTotal || 1)) * 100))}%`;
  } else if (left > -5) {
    bar.classList.add('done');
    $('#rest-t').textContent = '¡A por la siguiente!';
    $('#rest-fill').style.width = '0%';
    if (!a.restAlerted) { a.restAlerted = true; save(); beep(); }
  } else {
    a.restEnd = 0; save(); tick();
  }
}
setInterval(tick, 500);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

$('#rest').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-r]'); const a = G().active;
  if (!b || !a) return;
  if (b.dataset.r === 'skip') a.restEnd = 0;
  else { a.restEnd = Math.max(Date.now() + 1000, a.restEnd + Number(b.dataset.r) * 1000); a.restTotal = Math.max(a.restTotal, (a.restEnd - Date.now()) / 1000); a.restAlerted = false; }
  save(); tick();
});

/* ---------- Pantalla Gym ---------- */

function renderGym() {
  if (G().active) return renderWorkout();
  const g = G();
  const week = muscleWeek();
  const nW = g.workouts.filter((w) => w.start >= Date.now() - 7 * 864e5).length;
  const recent = sorted().reverse().slice(0, 5);
  $('#gym-body').innerHTML = `
    <header class="top"><h1>Gym</h1></header>
    <section>
      ${g.routines.length ? g.routines.map(routineCard).join('') : `<p class="hint">Crea tus rutinas (Push, Pull, Pierna…) una vez. En el gym abres la del día y solo vas marcando series: la app te dice el peso y las reps que tocan.</p>`}
      <div class="row" style="margin-top:8px">
        <button class="btn-ghost" data-g="new-routine">+ Nueva rutina</button>
        <button class="btn-ghost" data-g="free">Entreno libre</button>
      </div>
    </section>

    <section class="card" style="margin-top:16px">
      <h2>Músculos · últimos 7 días</h2>
      ${bodyMap(week)}
      ${muscleList(week)}
      <p class="hint">${nW} ${nW === 1 ? 'entreno' : 'entrenos'} en los últimos 7 días. Para ganar músculo se suelen recomendar 10–20 series por músculo a la semana.</p>
    </section>

    <button class="btn-ghost" data-g="exercises">Progreso y récords por ejercicio</button>

    ${recent.length ? `<h2 class="sec">Últimos entrenos</h2>${recent.map(workoutCard).join('')}` : ''}`;
}

function routineCard(r) {
  const last = sorted().reverse().find((w) => w.routineId === r.id);
  const names = r.items.map((it) => exById(it.exId).name).join(' · ');
  return `<div class="routine">
    <button class="routine-info" data-g="edit" data-id="${r.id}">
      <h3>${esc(r.name)}</h3>
      <small>${esc(names) || 'Sin ejercicios'}</small>
      <small class="muted2">${last ? 'Última vez ' + relDay(last.start) : 'Sin hacer todavía'} · tocar para editar</small>
    </button>
    <button class="btn-small" data-g="start" data-id="${r.id}">Empezar</button>
  </div>`;
}

function workoutCard(w) {
  const goal = db.settings.goals.p, prot = dayProtein(w.date);
  const hora = new Date(w.start).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const fecha = new Date(w.start).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
  const prs = w.exercises.reduce((t, e) => t + e.sets.filter((s) => s.pr).length, 0);
  return `<div class="meal wcard">
    <div class="meal-head"><h3>${esc(w.name)}</h3><span>${fecha} ${hora}</span></div>
    <p class="hint" style="margin:0 0 6px">${fmtDur(w.end - w.start)} · ${setCount(w)} series · ${fmtInt(volume(w))} kg${prs ? ` · <b class="pr-txt">${prs} ${prs === 1 ? 'récord' : 'récords'}</b>` : ''}</p>
    ${w.exercises.map((e) => { const ex = exById(e.exId); return `<div class="wex"><span>${esc(ex.name)}${e.deload ? ' <small class="muted2">(descarga)</small>' : ''}</span><small>${e.sets.map((s) => setTxt(s, ex)).join(' · ')}</small></div>`; }).join('')}
    <p class="hint">Proteína ese día: ${r0(prot)} / ${goal} g</p>
    <div class="ri-actions"><button class="link" data-g="to-routine" data-id="${w.id}">Guardar como rutina</button><button class="link danger" data-g="del-w" data-id="${w.id}">Borrar</button></div>
  </div>`;
}

/* ---------- Mapa muscular ---------- */

const E2 = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/><ellipse cx="${100 - cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`;
const R2 = (x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/><rect x="${100 - x - w}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const BASE = `<circle cx="50" cy="14" r="9"/><rect x="45.5" y="21" width="9" height="9" rx="3"/>
  <rect x="32" y="29" width="36" height="62" rx="10"/><rect x="34" y="82" width="32" height="20" rx="7"/>
  ${R2(20, 31, 12, 34, 6)}${R2(17, 63, 10, 36, 5)}<circle cx="22" cy="103" r="4.5"/><circle cx="78" cy="103" r="4.5"/>
  ${R2(34, 96, 15.5, 52, 7)}${R2(36, 145, 12, 45, 6)}${E2(42, 193, 6.5, 3.5)}`;
const FRONT = {
  hombro: E2(29.5, 38, 7, 7.5),
  pecho: R2(36, 34, 13.5, 17, 5),
  biceps: E2(26, 53, 4.6, 10),
  antebrazo: E2(22, 80, 4, 13),
  abdomen: `<rect x="43" y="53" width="14" height="32" rx="4"/>`,
  oblicuos: R2(35.5, 55, 6, 25, 3),
  cuadriceps: E2(40.5, 121, 6, 21),
  aductores: E2(47.8, 110, 2, 10),
};
const BACK = {
  trapecio: `<path d="M42,27 L58,27 L67,35 L56,50 L50,56 L44,50 L33,35 Z"/>`,
  hombro: E2(29.5, 38, 7, 7.5),
  dorsal: `<path d="M35,44 L48,54 L48,76 L39,70 Q34,58 35,44 Z"/><path d="M65,44 L52,54 L52,76 L61,70 Q66,58 65,44 Z"/>`,
  triceps: E2(26, 53, 4.6, 10),
  antebrazo: E2(22, 80, 4, 13),
  lumbar: `<rect x="43" y="74" width="14" height="13" rx="4"/>`,
  gluteo: E2(42.5, 96, 8, 8.5),
  isquios: E2(41.5, 124, 6, 18),
  gemelo: E2(42, 160, 5, 12),
};

function muscleWeek() {
  const from = Date.now() - 7 * 864e5, t = {};
  Object.keys(MUSCLES).forEach((m) => (t[m] = 0));
  const add = (exId, n) => { const ex = exById(exId); ex.prim.forEach((m) => (t[m] = (t[m] || 0) + n)); ex.sec.forEach((m) => (t[m] = (t[m] || 0) + n / 2)); };
  G().workouts.filter((w) => w.start >= from).forEach((w) => w.exercises.forEach((e) => add(e.exId, e.sets.length)));
  if (G().active) G().active.exercises.forEach((e) => add(e.exId, e.sets.filter((s) => s.done).length));
  return t;
}
const heat = (v) => (v > 0 ? Math.min(1, 0.3 + (v / 12) * 0.7) : 0);
function bodyMap(t) {
  const fig = (shapes, dx, label) => `<g transform="translate(${dx} 0)">
    <g fill="#24261f">${BASE}</g>
    ${Object.entries(shapes).map(([m, s]) => { const op = heat(t[m]); return `<g fill="#3a3d33">${s}</g>${op ? `<g fill="#e8ff6b" fill-opacity="${op.toFixed(2)}">${s}</g>` : ''}`; }).join('')}
    <text x="50" y="208" text-anchor="middle" fill="#9a988e" font-size="9">${label}</text></g>`;
  return `<svg class="body-map" viewBox="0 0 215 212" role="img" aria-label="Músculos trabajados en los últimos 7 días">${fig(FRONT, 0, 'Delante')}${fig(BACK, 115, 'Detrás')}</svg>`;
}
function muscleList(t) {
  const done = Object.entries(t).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const none = Object.entries(t).filter(([, v]) => !v).map(([m]) => MUSCLES[m]);
  return `<div class="mlist">${done.map(([m, v]) => `<span class="mchip"><i style="opacity:${heat(v).toFixed(2)}"></i>${MUSCLES[m]} <b>${r1(v).toLocaleString('es-ES')}</b></span>`).join('')}</div>
    ${none.length ? `<p class="hint">Sin trabajar: ${none.join(', ')}</p>` : ''}`;
}

/* ---------- Hoja (rutinas, progreso, resumen) ---------- */

function openGSheet(title) {
  $('#gsheet-title').textContent = title;
  $('#gsheet').hidden = false;
  $('#gsheet').scrollTop = 0;
}
function closeGSheet() {
  $('#gsheet').hidden = true; editing = null;
  if (!$('#view-gym').hidden) renderGym();
  if (!$('#view-hoy').hidden) renderHoy();
}
$('#gsheet-close').addEventListener('click', closeGSheet);

/* Editor de rutinas */
let editing = null;
function openRoutineEditor(id) {
  const r = G().routines.find((x) => x.id === id);
  editing = r ? JSON.parse(JSON.stringify(r)) : { id: null, name: '', items: [] };
  openGSheet(r ? 'Editar rutina' : 'Nueva rutina');
  renderEditor();
}
function renderEditor() {
  $('#gsheet-body').innerHTML = `
    <input id="r-name" placeholder="Nombre (Push, Pull, Pierna, Torso…)" value="${esc(editing.name)}" aria-label="Nombre de la rutina">
    <p class="hint">En «Reps» pon un rango, como 5-8 o 8-12. Cuando hagas el número alto en todas las series, la app te sube el peso.</p>
    ${editing.items.map((it, k) => `<div class="ri">
      <div class="ri-top"><strong>${esc(exById(it.exId).name)}</strong>
        <span class="ord"><button class="link" data-g="r-up" data-k="${k}" aria-label="Subir">↑</button><button class="link" data-g="r-down" data-k="${k}" aria-label="Bajar">↓</button><button class="link danger" data-g="r-rm" data-k="${k}">Quitar</button></span></div>
      <div class="grid3">
        <label>Series<input data-rf="sets" data-k="${k}" inputmode="numeric" value="${esc(it.sets)}"></label>
        <label>Reps<input data-rf="reps" data-k="${k}" value="${esc(it.reps)}" placeholder="8-12"></label>
        <label>Descanso<select data-rf="rest" data-k="${k}">${RESTS.map((s) => `<option value="${s}"${Number(it.rest) === s ? ' selected' : ''}>${clock(s)}</option>`).join('')}</select></label>
      </div></div>`).join('')}
    <button class="btn-ghost" data-g="r-add">+ Añadir ejercicio</button>
    <button class="btn-main" data-g="r-save" style="margin-top:12px">Guardar rutina</button>
    ${editing.id ? '<button class="link danger center" data-g="r-del">Borrar rutina</button>' : ''}`;
}

/* Selector de ejercicios */
let pickCb = null, pickMuscle = null;
function openPicker(cb) {
  pickCb = cb; pickMuscle = null;
  $('#picker-q').value = '';
  $('#picker').hidden = false; $('#picker').scrollTop = 0;
  renderPicker();
}
$('#picker-close').addEventListener('click', () => { $('#picker').hidden = true; pickCb = null; });
$('#picker-q').addEventListener('input', renderPicker);
function renderPicker() {
  const raw = $('#picker-q').value.trim(), q = norm(raw);
  const uses = {};
  G().workouts.forEach((w) => w.exercises.forEach((e) => (uses[e.exId] = (uses[e.exId] || 0) + 1)));
  const list = [...Object.values(CATALOG), ...Object.values(G().custom)]
    .filter((e) => (!q || norm(e.name).includes(q)) && (!pickMuscle || e.prim.includes(pickMuscle) || e.sec.includes(pickMuscle)))
    .sort((a, b) => (uses[b.id] || 0) - (uses[a.id] || 0) || (pickMuscle ? b.prim.includes(pickMuscle) - a.prim.includes(pickMuscle) : 0));
  const exact = list.some((e) => norm(e.name) === q);
  $('#picker-chips').innerHTML = Object.entries(MUSCLES).map(([m, n]) => `<button class="chip-m${pickMuscle === m ? ' on' : ''}" data-g="pm" data-m="${m}">${n}</button>`).join('');
  $('#picker-list').innerHTML = list.map((e) => `<button class="pick" data-g="pick" data-ex="${e.id}">${esc(e.name)}<small>${e.prim.map((m) => MUSCLES[m]).join(', ')}${uses[e.id] ? ` · hecho ${uses[e.id]} ${uses[e.id] === 1 ? 'vez' : 'veces'}` : ''}</small></button>`).join('')
    + (raw && !exact ? `<div class="card new-ex"><p>¿No está? Crea «${esc(raw)}»</p>
      <label class="small">Músculo principal<select id="new-ex-m">${Object.entries(MUSCLES).map(([m, n]) => `<option value="${m}"${pickMuscle === m ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="check"><input type="checkbox" id="new-ex-bw"> Sin peso (solo cuentan las reps)</label>
      <button class="btn-ghost" data-g="create-ex">Crear y añadir</button></div>`
      : !list.length ? '<p class="empty">Nada con ese nombre.</p>' : '');
}

/* Progreso de un ejercicio */
let progEx = null, progMetric = 'e1';
function openProgressList() {
  openGSheet('Progreso');
  const ids = [...new Set(sorted().reverse().flatMap((w) => w.exercises.map((e) => e.exId)))];
  $('#gsheet-body').innerHTML = ids.length
    ? `<p class="hint">Toca un ejercicio para ver su gráfica y sus récords.</p>` + ids.map((id) => {
      const ex = exById(id), ss = sessions(id);
      const best = ex.bw ? `${Math.max(...ss.map((s) => s.reps))} ${ex.seg ? 's' : 'reps'}` : `${fmtKg(Math.max(...ss.map((s) => s.kg)))} kg máx.`;
      return `<button class="pick" data-g="progress" data-ex="${id}">${esc(ex.name)}<small>${best} · ${ss.length} ${ss.length === 1 ? 'sesión' : 'sesiones'} · ${relDay(ss[ss.length - 1].start)}</small></button>`;
    }).join('')
    : '<p class="empty">Cuando termines tu primer entreno, aquí verás cómo sube cada ejercicio.</p>';
}
function openProgress(exId) {
  progEx = exId;
  openGSheet(exById(exId).name);
  renderProgress();
}
function renderProgress() {
  const ex = exById(progEx), ss = sessions(progEx);
  const muscles = `<p class="hint">${ex.prim.map((m) => MUSCLES[m]).join(', ')}${ex.sec.length ? ` · también ${ex.sec.map((m) => MUSCLES[m]).join(', ').toLowerCase()}` : ''}</p>`;
  if (!ss.length) { $('#gsheet-body').innerHTML = muscles + '<p class="empty">Aún no has hecho este ejercicio.</p>'; return; }
  const bw = ex.bw || ss.every((s) => s.kg === 0);
  const metrics = bw ? [['reps', ex.seg ? 'Segundos' : 'Reps máx.']] : [['e1', '1RM estimado'], ['kg', 'Peso máx.'], ['vol', 'Volumen']];
  if (!metrics.some((m) => m[0] === progMetric)) progMetric = metrics[0][0];
  const allSets = ss.flatMap((s) => s.sets.map((x) => ({ ...x, start: s.start })));
  let recs;
  if (bw) {
    const b = allSets.reduce((a, x) => (x.reps > a.reps ? x : a));
    recs = [[`${b.reps} ${ex.seg ? 's' : 'reps'}`, 'Mejor serie', b.start]];
  } else {
    const mk = allSets.reduce((a, x) => (x.kg > a.kg || (x.kg === a.kg && x.reps > a.reps) ? x : a));
    const me = allSets.reduce((a, x) => (e1rm(x.kg, x.reps) > e1rm(a.kg, a.reps) ? x : a));
    const mv = ss.reduce((a, x) => (x.vol > a.vol ? x : a));
    recs = [
      [`${fmtKg(mk.kg)} kg`, `Peso máx. (×${mk.reps})`, mk.start],
      [`${fmtKg(r1(e1rm(me.kg, me.reps)))} kg`, `1RM est. (${fmtKg(me.kg)}×${me.reps})`, me.start],
      [`${fmtInt(mv.vol)} kg`, 'Volumen en un día', mv.start],
    ];
  }
  const first = ss[0][progMetric], lastV = ss[ss.length - 1][progMetric];
  const unitM = progMetric === 'reps' ? '' : ' kg';
  const change = ss.length > 1 && first > 0 ? `<p class="hint">Desde el ${new Date(ss[0].start).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}: ${lastV >= first ? '+' : ''}${fmtKg(r1(lastV - first))}${unitM} (${lastV >= first ? '+' : ''}${r0(((lastV - first) / first) * 100)} %)</p>` : '';
  $('#gsheet-body').innerHTML = `${muscles}
    <div class="recs">${recs.map(([v, l, ts]) => `<div><b>${v}</b><small>${l}</small><small class="muted2">${relDay(ts)}</small></div>`).join('')}</div>
    ${metrics.length > 1 ? `<div class="seg">${metrics.map(([k, n]) => `<button data-g="metric" data-m="${k}" class="${k === progMetric ? 'on' : ''}">${n}</button>`).join('')}</div>` : ''}
    ${chart(ss.map((s) => ({ y: s[progMetric], t: s.start })), unitM)}
    ${change}
    ${progMetric === 'e1' ? '<p class="hint">1RM estimado: lo que podrías levantar a una sola repetición, calculado con tus series. Sirve para comparar días con pesos y reps distintos.</p>' : ''}
    <h2 class="sec">Sesiones</h2>
    ${ss.slice().reverse().map((s) => `<div class="wex"><span>${new Date(s.start).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })} · ${esc(s.w.name)}${s.deload ? ' <small class="muted2">(descarga)</small>' : ''}</span><small>${s.sets.map((x) => setTxt(x, ex)).join(' · ')}</small></div>`).join('')}`;
}
function chart(pts, unit) {
  if (pts.length < 2) return '<p class="hint chart-empty">Haz este ejercicio en otro entreno y aquí verás la evolución.</p>';
  const W = 320, H = 150, L = 34, B = 20;
  const ys = pts.map((p) => p.y);
  const lo0 = Math.min(...ys), hi0 = Math.max(...ys);
  let lo = lo0, hi = hi0; if (hi === lo) { hi += 1; lo -= 1; }
  const pad = (hi - lo) * 0.12; lo -= pad; hi += pad;
  const X = (i) => L + (i * (W - L - 10)) / (pts.length - 1);
  const Y = (v) => 8 + (H - B - 8) * (1 - (v - lo) / (hi - lo));
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
  const lbl = (t) => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  const f = (v) => fmtKg(Math.round(v));
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución">
    <line x1="${L}" x2="${W}" y1="${Y(hi0)}" y2="${Y(hi0)}" stroke="#2c2e28" stroke-dasharray="3 3"/>
    <line x1="${L}" x2="${W}" y1="${Y(lo0)}" y2="${Y(lo0)}" stroke="#2c2e28" stroke-dasharray="3 3"/>
    <text x="${L - 6}" y="${Y(hi0) + 3}" text-anchor="end" fill="#9a988e" font-size="10">${f(hi0)}</text>
    ${hi0 !== lo0 ? `<text x="${L - 6}" y="${Y(lo0) + 3}" text-anchor="end" fill="#9a988e" font-size="10">${f(lo0)}</text>` : ''}
    <path d="${d}" fill="none" stroke="#e8ff6b" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.map((p, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${i === pts.length - 1 ? 4 : 2.5}" fill="${i === pts.length - 1 ? '#e8ff6b' : '#1c1d19'}" stroke="#e8ff6b" stroke-width="1.5"/>`).join('')}
    <text x="${L}" y="${H - 4}" fill="#9a988e" font-size="10">${lbl(pts[0].t)}</text>
    <text x="${W - 2}" y="${H - 4}" text-anchor="end" fill="#9a988e" font-size="10">${lbl(pts[pts.length - 1].t)}</text>
  </svg>`;
}

/* Resumen al terminar */
function openSummary(w) {
  openGSheet('Entreno guardado');
  const goal = db.settings.goals.p, prot = dayProtein(w.date), left = goal - prot;
  const prs = w.exercises.flatMap((e) => e.sets.filter((s) => s.pr).map((s) => prText(s.pr, s.kg, s.reps, exById(e.exId))));
  $('#gsheet-body').innerHTML = `
    <div class="recs">
      <div><b>${fmtDur(w.end - w.start)}</b><small>Duración</small></div>
      <div><b>${setCount(w)}</b><small>Series</small></div>
      <div><b>${fmtInt(volume(w))}</b><small>kg movidos</small></div>
    </div>
    ${prs.length ? `<section class="card"><h2>Récords de hoy</h2>${prs.map((p) => `<p class="pr-line">${esc(cap(p))}</p>`).join('')}</section>` : ''}
    <section class="card">
      <h2>Proteína de hoy</h2>
      <div class="kcal-big"><b>${r0(prot)}</b><span>/ ${goal} g</span></div>
      ${bar(prot, goal)}
      <p class="hint" style="margin-top:10px">${left > 0 ? `Te faltan ${r0(left)} g. Después de entrenar es buen momento para meterlos.` : 'Proteína cumplida. Así se recupera el músculo.'}</p>
    </section>
    <button class="btn-main" data-g="close-sheet">Hecho</button>`;
}

/* ---------- Tarjeta en «Hoy» e historial ---------- */

function gymTodayCard() {
  const g = db.gym; if (!g) return '';
  if (g.active) return `<button class="gym-today" data-g="go-gym"><span><small>Entreno en marcha</small><b>${esc(g.active.name)}</b></span><span class="go">Volver →</span></button>`;
  const ws = (g.workouts || []).filter((w) => w.date === dayKey());
  if (!ws.length) return '';
  const goal = db.settings.goals.p, left = goal - dayProtein(dayKey());
  const sets = ws.reduce((t, w) => t + setCount(w), 0), vol = ws.reduce((t, w) => t + volume(w), 0);
  return `<button class="gym-today" data-g="go-gym"><span><small>Hoy has entrenado</small><b>${esc(ws.map((w) => w.name).join(' + '))}</b><small>${sets} series · ${fmtInt(vol)} kg</small></span>
    <span class="go">${left > 0 ? `Faltan ${r0(left)} g<br>de proteína` : 'Proteína<br>cumplida'}</span></button>`;
}
function gymDayHtml(date) { return (db.gym?.workouts || []).filter((w) => w.date === date).map(workoutCard).join(''); }
const gymDayTag = (date) => ((db.gym?.workouts || []).some((w) => w.date === date) ? ' <span class="tag gym">Gym</span>' : '');

/* ---------- Clics y escritura ---------- */

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-g]'); if (!b) return;
  const g = G(), a = g.active, act = b.dataset.g;
  const i = Number(b.dataset.i ?? b.closest('[data-i]')?.dataset.i), j = Number(b.closest('[data-j]')?.dataset.j);
  const k = Number(b.dataset.k);
  switch (act) {
    case 'go-gym': return show('gym');
    case 'start': return startWorkout(g.routines.find((r) => r.id === b.dataset.id));
    case 'free': return startWorkout(null);
    case 'new-routine': return openRoutineEditor(null);
    case 'edit': return openRoutineEditor(b.dataset.id);
    case 'exercises': return openProgressList();
    case 'progress': progMetric = 'e1'; return openProgress(b.dataset.ex);
    case 'metric': progMetric = b.dataset.m; return renderProgress();
    case 'close-sheet': return closeGSheet();
    case 'del-w':
      if (!sure(b)) return;
      g.workouts = g.workouts.filter((w) => w.id !== b.dataset.id); save();
      if (!$('#view-gym').hidden) renderGym(); if (!$('#view-historial').hidden) renderHistorial();
      return;
    case 'to-routine': {
      const w = g.workouts.find((x) => x.id === b.dataset.id);
      g.routines.push({ id: uid(), name: w.name === 'Entreno libre' ? 'Rutina nueva' : w.name + ' (copia)', items: w.exercises.map((e) => ({ exId: e.exId, sets: e.sets.length, reps: '', rest: 120 })) });
      save(); toast('Rutina creada. Tócala en Gym para ponerle nombre y reps.'); return show('gym');
    }
    // Entreno en marcha
    case 'check': return checkSet(i, j);
    case 'add-set': {
      const e = a.exercises[i], last = e.sets[e.sets.length - 1];
      e.sets.push({ kg: '', reps: '', done: false, pkg: last ? last.kg || last.pkg : '', preps: last ? last.reps || last.preps : '' });
      save(); return renderWorkout();
    }
    case 'rm-set': {
      const e = a.exercises[i];
      if (e.sets.length <= 1) { toast('Para quitarlo entero, toca «Quitar»'); return; }
      e.sets.pop(); save(); return renderWorkout();
    }
    case 'rm-ex': if (!sure(b)) return; a.exercises.splice(i, 1); save(); return renderWorkout();
    case 'rest': {
      const e = a.exercises[i]; e.rest = RESTS[(RESTS.indexOf(e.rest) + 1) % RESTS.length]; save();
      b.textContent = `Descanso ${clock(e.rest)}`; return;
    }
    case 'add-ex': return openPicker((id) => { a.exercises.push(newExEntry(id, { rid: a.routineId })); save(); renderWorkout(); window.scrollTo(0, document.body.scrollHeight); });
    case 'finish': if (!sure(b, '¿Terminar? Toca otra vez')) return; return finishWorkout();
    case 'discard': if (!sure(b, 'Se borra lo de hoy. ¿Seguro?')) return; g.active = null; save(); tick(); return renderGym();
    // Editor de rutinas
    case 'r-add': return openPicker((id) => { const prev = editing.items[editing.items.length - 1]; editing.items.push({ exId: id, sets: 3, reps: prev ? prev.reps : '8-12', rest: 120 }); renderEditor(); });
    case 'r-up': case 'r-down': {
      const to = act === 'r-up' ? k - 1 : k + 1;
      if (to < 0 || to >= editing.items.length) return;
      [editing.items[k], editing.items[to]] = [editing.items[to], editing.items[k]]; return renderEditor();
    }
    case 'r-rm': editing.items.splice(k, 1); return renderEditor();
    case 'r-save': {
      editing.name = $('#r-name').value.trim();
      if (!editing.name) { toast('Ponle nombre a la rutina'); $('#r-name').focus(); return; }
      if (!editing.items.length) { toast('Añade al menos un ejercicio'); return; }
      editing.items.forEach((it) => { it.sets = Math.min(10, Math.max(1, Number(it.sets) || 3)); });
      if (editing.id) g.routines[g.routines.findIndex((r) => r.id === editing.id)] = editing;
      else { editing.id = uid(); g.routines.push(editing); }
      save(); toast('Rutina guardada'); return closeGSheet();
    }
    case 'r-del':
      if (!sure(b)) return;
      g.routines = g.routines.filter((r) => r.id !== editing.id); save(); return closeGSheet();
    // Selector
    case 'pm': pickMuscle = pickMuscle === b.dataset.m ? null : b.dataset.m; return renderPicker();
    case 'pick': { const cb = pickCb; $('#picker').hidden = true; pickCb = null; return cb && cb(b.dataset.ex); }
    case 'create-ex': {
      const name = $('#picker-q').value.trim(); if (!name) return;
      const id = 'c-' + uid();
      g.custom[id] = { id, name: name.charAt(0).toUpperCase() + name.slice(1), prim: [$('#new-ex-m').value], sec: [], bw: $('#new-ex-bw').checked, inc: 2.5 };
      save();
      const cb = pickCb; $('#picker').hidden = true; pickCb = null; return cb && cb(id);
    }
  }
});

document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (t.classList.contains('set-in')) {
    const row = t.closest('.set'), a = G().active; if (!a) return;
    a.exercises[Number(row.dataset.i)].sets[Number(row.dataset.j)][t.dataset.k] = t.value;
    save();
  } else if (t.dataset.rf && editing) {
    editing.items[Number(t.dataset.k)][t.dataset.rf] = t.dataset.rf === 'rest' ? Number(t.value) : t.value;
  } else if (t.id === 'r-name' && editing) editing.name = t.value;
});
document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (t.tagName === 'SELECT' && t.dataset.rf === 'rest' && editing) editing.items[Number(t.dataset.k)].rest = Number(t.value);
});

/* ---------- Arranque ---------- */

G();
renderHoy();
if (G().active) show('gym');
tick();
