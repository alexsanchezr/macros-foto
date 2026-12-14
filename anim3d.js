// Muñeco 3D que enseña cómo se hace cada ejercicio. Se carga solo al abrir «Técnica».
// Cada ejercicio usa un patrón de movimiento: dos posturas (estirado y contraído) y los aparatos.
import * as T from './vendor/three.module.min.js';

const R = Math.PI / 180;
const COL = { skin: 0xc8c5b9, hot: 0xff9a62, warm: 0x9c7258, prop: 0x45473f, pad: 0x2e302a, metal: 0x8a8c83, cable: 0xd9d6cb, floor: 0x24251f };
const UP = new T.Vector3(0, 1, 0);

/* ---------- Posturas ----------
   Ángulos en grados, lado izquierdo; el derecho es simétrico salvo que se escriba con R al final (shR, elR…).
   sh: [flexión hacia delante, separación lateral, cruce horizontal hacia delante]; tw: giro del brazo; el: codo
   hip: [flexión, separación]; kn: rodilla; an: tobillo; sp: tronco hacia delante; pitch: todo el cuerpo */
const BASE = { x: 0, y: 0.95, z: 0, pitch: 0, yaw: 0, sp: 0, nk: 0, sh: [0, 7, 0], tw: 0, el: 8, hip: [0, 4], kn: 2, an: 0 };
const SEAT = { y: 0.52, hip: [90, 9], kn: 88 };

// Aparatos fijos
const seat = (h = 0.44, z = 0.12, d = 0.46) => ({ t: 'box', s: [0.44, 0.08, d], p: [0, h - 0.04, z], c: 'pad', leg: true });
const back = (y = 0.26, z = -0.16, h = 0.62) => ({ t: 'spad', s: [0.42, h, 0.07], p: [0, y, z] });
const bench = (y = 0.47, z = -0.2, len = 1.15) => ({ t: 'box', s: [0.3, 0.09, len], p: [0, y - 0.045, z], c: 'pad', leg: true });
const post = (x, z, h = 2.2) => ({ t: 'box', s: [0.07, h, 0.07], p: [x, h / 2, z], c: 'prop' });
const stack = (x, z) => ({ t: 'box', s: [0.26, 0.5, 0.12], p: [x, 0.3, z], c: 'prop' });

const P = {
  press_maq: {
    view: 52, base: { ...SEAT }, A: { sh: [0, 76, -28], el: 100 }, B: { sh: [0, 82, 80], el: 12 },
    props: [seat(), back(), { t: 'grip', j: 'hand' }, post(0.42, -0.2, 1.5), post(-0.42, -0.2, 1.5)],
    con: 'Empuja', ecc: 'Vuelve despacio',
  },
  press_inc_maq: {
    view: 52, base: { ...SEAT, pitch: -22, hip: [68, 9], y: 0.53 }, A: { sh: [0, 76, -28], el: 100 }, B: { sh: [14, 82, 80], el: 12 },
    props: [seat(), back(), { t: 'grip', j: 'hand' }, post(0.42, -0.3, 1.7), post(-0.42, -0.3, 1.7)],
    con: 'Empuja hacia arriba', ecc: 'Baja despacio',
  },
  bench: {
    view: 70, base: { y: 0.58, pitch: -90, hip: [8, 14], kn: 95 }, A: { sh: [0, 72, -22], el: 98 }, B: { sh: [0, 76, 78], el: 12 },
    props: [bench(), { t: 'bar', j: 'hand', ext: 0.32 }],
    con: 'Empuja', ecc: 'Baja despacio al pecho',
  },
  bench_inc: {
    view: 70, base: { y: 0.55, pitch: -50, hip: [60, 14], kn: 80 }, A: { sh: [0, 72, -22], el: 98 }, B: { sh: [8, 76, 78], el: 12 },
    props: [seat(0.47, 0.1, 0.4), back(0.3, -0.16, 0.8), { t: 'bar', j: 'hand', ext: 0.32 }],
    con: 'Empuja', ecc: 'Baja despacio al pecho',
  },
  pecdeck: {
    view: 35, base: { ...SEAT, tw: 0 }, A: { sh: [0, 84, -22], el: 22 }, B: { sh: [0, 84, 70], el: 22 },
    props: [seat(), back(), { t: 'grip', j: 'hand' }, post(0.5, -0.22, 1.9), post(-0.5, -0.22, 1.9)],
    con: 'Junta los brazos', ecc: 'Abre despacio y estira',
  },
  cable_fly: {
    view: 35, base: { sp: 12 }, A: { sh: [10, 80, -20], el: 22 }, B: { sh: [10, 80, 75], el: 22 },
    props: [{ t: 'grip', j: 'hand' }, { t: 'cable', j: 'hand', to: [0.95, 1.75, -0.15] }, post(0.95, -0.15), post(-0.95, -0.15)],
    con: 'Junta delante del pecho', ecc: 'Abre despacio',
  },
  fly_bench: {
    view: 70, base: { y: 0.58, pitch: -90, hip: [8, 14], kn: 95 }, A: { sh: [0, 88, -15], el: 25 }, B: { sh: [0, 82, 82], el: 25 },
    props: [bench(), { t: 'db', j: 'hand' }],
    con: 'Junta arriba', ecc: 'Abre despacio y estira',
  },
  pulldown: {
    view: 35, base: { ...SEAT, pitch: -14, hip: [76, 9], tw: 90 }, A: { sh: [0, 160, 8], el: 12 }, B: { sh: [0, 30, 18], el: 108 },
    props: [seat(), { t: 'bar', j: 'hand', ext: 0.24 }, { t: 'cable', j: 'mid', to: [0, 2.35, 0.05] }, { t: 'roller', j: 'kn', p: [0, 0.07, 0.02], fixed: true }, post(0, -0.25, 2.4)],
    con: 'Tira de los codos hacia abajo', ecc: 'Sube despacio y estira',
  },
  pulldown_close: {
    view: 75, base: { ...SEAT, pitch: -16, hip: [74, 9] }, A: { sh: [165, 8, 0], el: 8 }, B: { sh: [-12, 12, 0], el: 118 },
    props: [seat(), { t: 'vgrip', j: 'hand' }, { t: 'cable', j: 'mid', to: [0, 2.35, 0.1] }, { t: 'roller', j: 'kn', p: [0, 0.07, 0.02], fixed: true }, post(0, -0.25, 2.4)],
    con: 'Codos abajo y atrás', ecc: 'Sube despacio y estira',
  },
  pullup: {
    view: 40, anchor: 'hands', base: { y: 1.25, tw: 90, kn: 25, hip: [10, 4] }, A: { sh: [0, 165, 8], el: 8 }, B: { sh: [0, 45, 18], el: 120 },
    props: [{ t: 'bar', j: 'hand', ext: 0.3 }, post(0.62, 0, 2.45), post(-0.62, 0, 2.45)],
    con: 'Sube llevando el pecho a la barra', ecc: 'Baja despacio',
  },
  row_cable: {
    view: 80, base: { y: 0.5, hip: [78, 8], kn: 28, an: -10 }, A: { sp: 18, sh: [72, 8, 0], el: 4 }, B: { sp: -4, sh: [-22, 12, 0], el: 108 },
    props: [{ t: 'box', s: [0.32, 0.08, 1.1], p: [0, 0.4, 0.15], c: 'pad', leg: true }, { t: 'vgrip', j: 'hand' }, { t: 'cable', j: 'mid', to: [0, 0.55, 1.25] }, { t: 'box', s: [0.4, 0.4, 0.06], p: [0, 0.22, 0.98], c: 'prop', rx: -20 }, stack(0, 1.35)],
    con: 'Codos atrás, pecho fuera', ecc: 'Estira los brazos despacio',
  },
  row_machine: {
    view: 80, base: { ...SEAT, sp: 8 }, A: { sh: [80, 8, 0], el: 4, sp: 14 }, B: { sh: [-22, 12, 0], el: 105, sp: 4 },
    props: [seat(), { t: 'box', s: [0.3, 0.45, 0.08], p: [0, 0.82, 0.3], c: 'pad' }, { t: 'grip', j: 'hand' }, post(0.3, 0.95, 1.5), post(-0.3, 0.95, 1.5)],
    con: 'Codos atrás', ecc: 'Estira despacio',
  },
  row_uni: {
    view: 60, base: { ...SEAT, sp: 8, shR: [58, 10, 0], elR: 35 }, A: { shL: [82, 6, 0], elL: 4, sp: 14, spT: -8 }, B: { shL: [-12, 10, 0], elL: 112, sp: 6, spT: 6 },
    props: [seat(), { t: 'box', s: [0.3, 0.45, 0.08], p: [0, 0.82, 0.3], c: 'pad' }, { t: 'grip', j: 'handL' }, { t: 'lever', j: 'handL', to: [0.32, 1.45, 0.95], one: true }, post(0.32, 0.95, 1.5), post(-0.32, 0.95, 1.5)],
    con: 'Lleva el codo atrás', ecc: 'Estira y deja ir el hombro',
  },
  row_bent: {
    view: 48, anchor: 'feet', base: { pitch: 50, hip: [42, 8], kn: 22 }, A: { sh: [50, 10, 0], el: 4 }, B: { sh: [-10, 18, 0], el: 100 },
    props: [{ t: 'bar', j: 'hand', ext: 0.55, plates: true }],
    con: 'Lleva la barra al ombligo', ecc: 'Baja despacio',
  },
  row_db: {
    view: 80, anchor: 'feet', base: { pitch: 60, hip: [60, 10], kn: 18, shR: [62, 8, 0], elR: 12 }, A: { shL: [60, 8, 0], elL: 4 }, B: { shL: [-14, 14, 0], elL: 100 },
    props: [{ t: 'db', j: 'handL' }, { t: 'box', s: [0.3, 0.09, 0.7], p: [-0.2, 0.62, 0.45], c: 'pad', leg: true }],
    con: 'Codo atrás, hacia la cadera', ecc: 'Baja despacio y estira',
  },
  pullover: {
    view: 80, anchor: 'feet', base: { pitch: 28, hip: [24, 8], kn: 14 }, A: { sh: [150, 8, 0], el: 14 }, B: { sh: [22, 8, 0], el: 14 },
    props: [{ t: 'bar', j: 'hand', ext: 0.1 }, { t: 'cable', j: 'mid', to: [0, 2.15, 0.95] }, post(0, 1.0, 2.25)],
    con: 'Brazos rectos hacia los muslos', ecc: 'Sube despacio y estira la espalda',
  },
  rdl: {
    view: 48, anchor: 'feet', base: { kn: 14 }, A: { pitch: 60, hip: [55, 6], sh: [60, 6, 0], kn: 20, nk: -8 }, B: { pitch: 2, hip: [2, 6], sh: [2, 6, 0] },
    props: [{ t: 'bar', j: 'hand', ext: 0.55, plates: true }],
    con: 'Cadera adelante, sin echarte atrás', ecc: 'Cadera atrás, barra pegada a las piernas',
  },
  deadlift: {
    view: 48, anchor: 'feet', base: {}, A: { pitch: 55, hip: [100, 8], sh: [55, 6, 0], kn: 80, an: 20 }, B: { pitch: 0, hip: [0, 6], kn: 2, an: 0 },
    props: [{ t: 'bar', j: 'hand', ext: 0.55, plates: true }],
    con: 'Empuja el suelo y endereza', ecc: 'Baja controlando, espalda recta',
  },
  shrug: {
    view: 35, base: { sh: [4, 8, 0], el: 2 }, A: { y: 0.95 }, B: { y: 0.95, shrug: 1 },
    props: [{ t: 'db', j: 'hand' }], con: 'Hombros a las orejas', ecc: 'Baja despacio',
  },
  ohp: {
    view: 20, anchor: 'feet', base: { tw: 90 }, A: { sh: [0, 82, 22], el: 112 }, B: { sh: [0, 168, 8], el: 6 },
    props: [{ t: 'bar', j: 'hand', ext: 0.5, plates: true }], con: 'Empuja arriba', ecc: 'Baja despacio a la barbilla',
  },
  shoulder_press: {
    view: 40, base: { ...SEAT, tw: 90 }, A: { sh: [0, 82, 22], el: 112 }, B: { sh: [0, 168, 8], el: 6 },
    props: [seat(), back(0.32, -0.16, 0.8), { t: 'grip', j: 'hand' }, post(0.5, -0.4, 1.9), post(-0.5, -0.4, 1.9)],
    con: 'Empuja arriba', ecc: 'Baja despacio',
  },
  lateral: {
    view: 20, base: { sp: 6 }, A: { sh: [8, 12, 0], el: 14 }, B: { sh: [8, 86, 0], el: 14 },
    props: [{ t: 'db', j: 'hand' }], con: 'Sube abriendo, codo primero', ecc: 'Baja en 2 segundos',
  },
  lateral_cable: {
    view: 20, base: { sp: 4, shR: [10, 14, 0], elR: 40, hipR: [0, 10] }, A: { shL: [6, -8, 6], elL: 14 }, B: { shL: [6, 84, 0], elL: 14 },
    props: [{ t: 'grip', j: 'handL' }, { t: 'cable', j: 'handL', to: [-0.4, 0.12, 0.05], one: true }, stack(-0.55, -0.05), post(-0.55, 0.05, 2.0)],
    con: 'Sube abriendo, codo primero', ecc: 'Baja en 2 segundos',
  },
  front_raise: {
    view: 75, base: {}, A: { sh: [4, 8, 0], el: 10 }, B: { sh: [88, 8, 0], el: 10 },
    props: [{ t: 'db', j: 'hand' }], con: 'Sube hasta los ojos', ecc: 'Baja despacio',
  },
  rear_cable: {
    view: 20, base: { sp: 6 }, A: { sh: [0, 86, 62], el: 10 }, B: { sh: [0, 86, -28], el: 10 },
    props: [{ t: 'grip', j: 'hand' }, { t: 'cable', j: 'hand', to: [-0.85, 1.6, 0.6] }, post(0.85, 0.6), post(-0.85, 0.6)],
    con: 'Abre hacia atrás, brazos largos', ecc: 'Cruza despacio',
  },
  rear_machine: {
    view: 155, base: { ...SEAT, sp: 6 }, A: { sh: [0, 84, 70], el: 10 }, B: { sh: [0, 84, -22], el: 10 },
    props: [seat(), { t: 'box', s: [0.3, 0.5, 0.08], p: [0, 0.82, 0.3], c: 'pad' }, { t: 'grip', j: 'hand' }],
    con: 'Abre hacia atrás', ecc: 'Vuelve despacio',
  },
  rear_db: {
    view: 20, anchor: 'feet', base: { pitch: 65, hip: [62, 8], kn: 22 }, A: { sh: [62, 12, 0], el: 14 }, B: { sh: [62, 84, -8], el: 14 },
    props: [{ t: 'db', j: 'hand' }], con: 'Abre hacia los lados', ecc: 'Baja despacio',
  },
  facepull: {
    view: 30, anchor: 'feet', base: { pitch: -6, tw: 90 }, A: { sh: [0, 82, 82], el: 6 }, B: { sh: [0, 84, -18], el: 100 },
    props: [{ t: 'rope', j: 'hand' }, { t: 'cable', j: 'mid', to: [0, 1.75, 1.1] }, post(0, 1.15, 2.1)],
    con: 'Tira hacia la cara, codos altos', ecc: 'Estira despacio',
  },
  curl: {
    view: 70, anchor: 'feet', base: {}, A: { sh: [-4, 8, 0], el: 6 }, B: { sh: [8, 8, 0], el: 138 },
    props: [{ t: 'bar', j: 'hand', ext: 0.18 }], con: 'Sube sin mover los codos', ecc: 'Baja en 2 segundos',
  },
  curl_db: {
    view: 70, anchor: 'feet', base: {}, A: { sh: [-4, 8, 0], el: 6 }, B: { sh: [8, 8, 0], el: 138 },
    props: [{ t: 'db', j: 'hand' }], con: 'Sube sin mover los codos', ecc: 'Baja en 2 segundos',
  },
  curl_cable: {
    view: 70, anchor: 'feet', base: {}, A: { sh: [-2, 8, 0], el: 8 }, B: { sh: [8, 8, 0], el: 138 },
    props: [{ t: 'bar', j: 'hand', ext: 0.12 }, { t: 'cable', j: 'mid', to: [0, 0.12, 0.45] }, stack(0, 0.6)],
    con: 'Sube sin mover los codos', ecc: 'Baja en 2 segundos',
  },
  curl_rope: {
    view: 70, anchor: 'feet', base: {}, A: { sh: [-2, 8, 0], el: 8 }, B: { sh: [8, 8, 0], el: 138 },
    props: [{ t: 'rope', j: 'hand' }, { t: 'cable', j: 'mid', to: [0, 0.12, 0.45] }, stack(0, 0.6)],
    con: 'Sube con las palmas mirándose', ecc: 'Baja en 2 segundos',
  },
  pushdown: {
    view: 70, anchor: 'feet', base: { pitch: 10, hip: [8, 6], kn: 10, sh: [-8, 6, 0] }, A: { el: 105 }, B: { el: 4 },
    props: [{ t: 'bar', j: 'hand', ext: 0.1 }, { t: 'cable', j: 'mid', to: [0, 2.1, 0.32] }, post(0, 0.45, 2.2)],
    con: 'Empuja abajo, codos quietos', ecc: 'Sube despacio',
  },
  pushdown_rope: {
    view: 70, anchor: 'feet', base: { pitch: 10, hip: [8, 6], kn: 10, sh: [-8, 6, 0] }, A: { el: 105 }, B: { el: 4, sh: [-8, 14, 0] },
    props: [{ t: 'rope', j: 'hand' }, { t: 'cable', j: 'mid', to: [0, 2.1, 0.32] }, post(0, 0.45, 2.2)],
    con: 'Empuja abajo y abre la cuerda', ecc: 'Sube despacio',
  },
  oh_ext: {
    view: 75, anchor: 'feet', base: { pitch: 9, hip: [12, 6], hipR: [-16, 6], kn: 12, knR: 4, sh: [165, 10, 0] }, A: { el: 128 }, B: { el: 6 },
    props: [{ t: 'rope', j: 'hand' }, { t: 'cable', j: 'mid', to: [0, 1.35, -0.75] }, post(0, -0.85, 2.2)],
    con: 'Estira los brazos', ecc: 'Baja despacio detrás de la cabeza',
  },
  squat: {
    view: 50, anchor: 'feet', base: { tw: 90, sh: [0, 60, -10], el: 120, hip: [0, 14] }, A: { pitch: 2, hip: [2, 14], kn: 2 }, B: { pitch: 42, hip: [112, 16], kn: 112, an: 28 },
    props: [{ t: 'bar', j: 'neck', p: [0.2, 0.0, -0.09], ext: 0.55, plates: true }],
    con: 'Empuja el suelo y sube', ecc: 'Baja controlando',
  },
  hack: {
    view: 70, anchor: 'feet', base: { tw: 90, sh: [0, 50, 0], el: 125, hip: [0, 14] }, A: { pitch: -18, hip: [-14, 14], kn: 4, an: -10 }, B: { pitch: -8, hip: [100, 16], kn: 115, an: 12 },
    props: [back(0.2, -0.16, 0.85), { t: 'box', s: [0.55, 0.04, 0.42], p: [0, 0.03, 0.1], c: 'prop' }],
    con: 'Empuja con todo el pie', ecc: 'Baja despacio y hondo',
  },
  legpress: {
    view: 80, base: { y: 0.6, pitch: -55, sh: [10, 22, 0], el: 25 }, A: { hip: [110, 12], kn: 95 }, B: { hip: [60, 12], kn: 10 },
    props: [{ t: 'box', s: [0.44, 0.08, 0.5], p: [0, 0.46, -0.05], c: 'pad', leg: true }, back(0.26, -0.15, 0.7), { t: 'plate', j: 'an', p: [0, -0.07, 0.07], tilt: -50 }],
    con: 'Empuja con todo el pie', ecc: 'Baja despacio',
  },
  calf_press: {
    view: 85, base: { y: 0.6, pitch: -55, sh: [10, 22, 0], el: 25, hip: [62, 12], kn: 8 }, A: { an: 28 }, B: { an: -30 },
    props: [{ t: 'box', s: [0.44, 0.08, 0.5], p: [0, 0.46, -0.05], c: 'pad', leg: true }, back(0.26, -0.15, 0.7), { t: 'plate', j: 'toe', p: [0, -0.01, 0], tilt: -50 }],
    con: 'Empuja con las puntas', ecc: 'Baja despacio y estira',
  },
  calf_stand: {
    view: 80, anchor: 'toes', base: { tw: 90, sh: [0, 50, 0], el: 125 }, A: { an: 20 }, B: { an: -32 },
    props: [{ t: 'box', s: [0.5, 0.08, 0.2], p: [0, 0.04, 0.14], c: 'prop' }], con: 'Sube de puntillas', ecc: 'Baja despacio y estira',
  },
  lunge: {
    view: 80, anchor: 'none', base: { y: 0.95, hipR: [-25, 4], knR: 10 }, A: { y: 0.94, hipL: [28, 4], knL: 6, hipR: [-24, 4], knR: 6 }, B: { y: 0.6, hipL: [88, 4], knL: 92, hipR: [-10, 4], knR: 96, anR: -40 },
    props: [{ t: 'db', j: 'hand' }], con: 'Empuja con el pie de delante', ecc: 'Baja recto',
  },
  legext: {
    view: 80, base: { ...SEAT, pitch: -8, hip: [82, 9] }, A: { kn: 92 }, B: { kn: 6 },
    props: [seat(), back(), { t: 'roller', j: 'kn', p: [0, -0.36, 0.09] }],
    con: 'Estira la pierna y aprieta', ecc: 'Baja despacio',
  },
  legcurl_seated: {
    view: 80, base: { ...SEAT, pitch: -14, hip: [76, 9] }, A: { kn: 8 }, B: { kn: 105 },
    props: [seat(), back(), { t: 'roller', j: 'kn', p: [0, -0.36, -0.09] }, { t: 'roller', j: 'hip', p: [0, -0.36, 0.11], fixed: true }],
    con: 'Lleva los talones abajo', ecc: 'Sube despacio',
  },
  legcurl_lying: {
    view: 80, base: { y: 0.62, pitch: 90, sh: [165, 12, 0], el: 30, an: 10 }, A: { kn: 6 }, B: { kn: 115 },
    props: [{ t: 'box', s: [0.32, 0.09, 1.25], p: [0, 0.48, -0.15], c: 'pad', leg: true }, { t: 'roller', j: 'kn', p: [0, -0.36, -0.08] }],
    con: 'Talones al glúteo', ecc: 'Baja despacio',
  },
  hipthrust: {
    view: 50, anchor: 'feet', base: { sh: [8, 24, 0], el: 22 }, A: { pitch: -55, hip: [62, 12], kn: 62 }, B: { pitch: -92, hip: [2, 12], kn: 92 },
    props: [{ t: 'box', s: [0.6, 0.42, 0.3], p: [0, 0.21, -0.62], c: 'pad' }, { t: 'bar', j: 'hip', p: [0, -0.02, 0.13], ext: 0.75, plates: true }],
    con: 'Sube la cadera y aprieta', ecc: 'Baja despacio',
  },
  adductor: {
    view: 10, base: { ...SEAT, pitch: -10, hip: [80, 9], kn: 86 }, A: { hip: [80, 38] }, B: { hip: [80, 4] },
    props: [seat(), back(), { t: 'pads', j: 'kn', p: [-0.1, -0.02, 0] }],
    con: 'Cierra las piernas', ecc: 'Abre despacio',
  },
  abductor: {
    view: 10, base: { ...SEAT, pitch: -10, hip: [80, 9], kn: 86 }, A: { hip: [80, 4] }, B: { hip: [80, 36] },
    props: [seat(), back(), { t: 'pads', j: 'kn', p: [0.1, -0.02, 0] }],
    con: 'Abre las piernas', ecc: 'Cierra despacio',
  },
  cable_crunch: {
    view: 80, anchor: 'knees', base: { y: 0.55, hip: [8, 8], kn: 92, an: -40, sh: [150, 14, 0], el: 135, nk: 10 }, A: { pitch: 6, sp: 0 }, B: { pitch: 16, hip: [28, 8], sp: 40, nk: 22 },
    props: [{ t: 'rope', j: 'hand' }, { t: 'cable', j: 'mid', to: [0, 2.2, 0.2] }, post(0, 0.4, 2.3)],
    con: 'Enrolla el tronco hacia abajo', ecc: 'Sube despacio',
  },
  hanging_raise: {
    view: 80, anchor: 'hands', base: { y: 1.2, sh: [180, 14, 0], el: 2 }, A: { hip: [2, 4], kn: 6 }, B: { hip: [100, 4], kn: 14, pitch: -8 },
    props: [{ t: 'bar', j: 'hand', ext: 0.3 }, post(0.62, 0, 2.45), post(-0.62, 0, 2.45)],
    con: 'Sube las piernas sin balancear', ecc: 'Baja despacio',
  },
  dips: {
    view: 75, anchor: 'hands', base: { y: 1.25, kn: 70, hip: [10, 4], pitch: 12 }, A: { sh: [-50, 12, 0], el: 95 }, B: { sh: [-4, 10, 0], el: 6 },
    props: [{ t: 'box', s: [0.05, 0.05, 0.6], p: [0.26, 1.08, 0.05], c: 'metal' }, { t: 'box', s: [0.05, 0.05, 0.6], p: [-0.26, 1.08, 0.05], c: 'metal' }],
    con: 'Empuja arriba', ecc: 'Baja despacio',
  },
};

// Ejercicio del catálogo → patrón
const MAP = {
  'Press banca con barra': 'bench', 'Press banca agarre cerrado': ['bench', { A: { sh: [0, 40, -10], el: 98 }, B: { sh: [0, 42, 82], el: 10 } }],
  'Press banca inclinado con barra': 'bench_inc', 'Press banca con mancuernas': ['bench', { db: true }], 'Press inclinado con mancuernas': ['bench_inc', { db: true }],
  'Press de pecho en máquina': 'press_maq', 'Press inclinado en máquina': 'press_inc_maq',
  'Aperturas con mancuernas': 'fly_bench', 'Cruce de poleas': 'cable_fly', 'Contractora (pec deck)': 'pecdeck', 'Fondos en paralelas': 'dips',
  'Dominadas': 'pullup', 'Dominadas supinas': 'pullup', 'Jalón al pecho': 'pulldown', 'Jalón agarre estrecho': 'pulldown_close',
  'Remo con barra': 'row_bent', 'Remo en T': 'row_bent', 'Remo con mancuerna': 'row_db', 'Remo en polea baja': 'row_cable', 'Remo en máquina': 'row_machine', 'Remo unilateral en máquina': 'row_uni',
  'Pullover en polea': 'pullover', 'Peso muerto': 'deadlift', 'Peso muerto rumano': 'rdl', 'Encogimientos': 'shrug', 'Face pull': 'facepull',
  'Press militar con barra': 'ohp', 'Press de hombro con mancuernas': ['shoulder_press', { db: true }], 'Press de hombro en máquina': 'shoulder_press',
  'Elevaciones laterales': 'lateral', 'Elevaciones laterales en polea': 'lateral_cable', 'Elevaciones frontales': 'front_raise',
  'Pájaros (deltoides posterior)': 'rear_db', 'Deltoides posterior en máquina': 'rear_machine', 'Pájaros en polea': 'rear_cable',
  'Curl con barra': 'curl', 'Curl con barra Z': 'curl', 'Curl con mancuernas': 'curl_db', 'Curl martillo': 'curl_db', 'Curl en polea': 'curl_cable', 'Curl martillo en polea': 'curl_rope',
  'Extensión de tríceps en polea': 'pushdown', 'Extensión de tríceps con cuerda': 'pushdown_rope', 'Extensión de tríceps sobre la cabeza': 'oh_ext',
  'Sentadilla con barra': 'squat', 'Sentadilla frontal': 'squat', 'Sentadilla en multipower': 'squat', 'Sentadilla hack': 'hack', 'Prensa de piernas': 'legpress',
  'Zancadas': 'lunge', 'Sentadilla búlgara': 'lunge', 'Extensión de cuádriceps': 'legext', 'Curl femoral tumbado': 'legcurl_lying', 'Curl femoral sentado': 'legcurl_seated',
  'Hip thrust': 'hipthrust', 'Abductores en máquina': 'abductor', 'Aductores en máquina': 'adductor',
  'Elevación de gemelos de pie': 'calf_stand', 'Gemelos en prensa': 'calf_press', 'Crunch en polea': 'cable_crunch', 'Elevaciones de piernas colgado': 'hanging_raise',
};
export const has = (name) => !!MAP[name];

function patternFor(name) {
  const m = MAP[name]; if (!m) return null;
  const [key, mod] = Array.isArray(m) ? m : [m, null];
  const p = { ...P[key], key };
  if (mod) {
    if (mod.A) p.A = { ...p.A, ...mod.A };
    if (mod.B) p.B = { ...p.B, ...mod.B };
    if (mod.db) p.props = p.props.map((x) => (x.t === 'bar' ? { t: 'db', j: x.j } : x));
  }
  return p;
}

/* ---------- Cuerpo ---------- */
const sphere = (r, m) => new T.Mesh(new T.SphereGeometry(r, 20, 14), m);
const capsule = (r, len, m) => new T.Mesh(new T.CapsuleGeometry(r, len, 6, 16), m);

// Zonas de músculo: dónde va cada una y sobre qué articulación
const ZONES = {
  pecho: [['spine', [0.07, 0.335, 0.066], [0.098, 0.072, 0.03], 2]],
  abdomen: [['spine', [0, 0.14, 0.09], [0.085, 0.12, 0.035]]],
  oblicuos: [['spine', [0.125, 0.15, 0.03], [0.035, 0.1, 0.06], 2]],
  dorsal: [['spine', [0.115, 0.26, -0.06], [0.06, 0.13, 0.045], 2]],
  trapecio: [['spine', [0, 0.43, -0.05], [0.13, 0.05, 0.05]]],
  lumbar: [['spine', [0, 0.08, -0.085], [0.08, 0.08, 0.03]]],
  delt_ant: [['tw', [0, -0.035, 0.045], [0.05, 0.07, 0.035], 2]],
  delt_lat: [['tw', [0.045, -0.035, 0], [0.035, 0.07, 0.05], 2, true]],
  delt_post: [['tw', [0, -0.035, -0.045], [0.05, 0.07, 0.035], 2]],
  biceps: [['tw', [0, -0.15, 0.035], [0.042, 0.09, 0.032], 2]],
  triceps: [['tw', [0, -0.15, -0.035], [0.042, 0.09, 0.032], 2]],
  antebrazo: [['el', [0, -0.1, 0], [0.047, 0.09, 0.047], 2]],
  gluteo: [['root', [0.065, -0.06, -0.08], [0.075, 0.085, 0.055], 2]],
  cuadriceps: [['hip', [0, -0.2, 0.04], [0.066, 0.16, 0.045], 2]],
  isquios: [['hip', [0, -0.2, -0.04], [0.06, 0.15, 0.045], 2]],
  aductores: [['hip', [-0.04, -0.14, 0], [0.032, 0.13, 0.05], 2, true]],
  gemelo: [['kn', [0, -0.12, -0.035], [0.045, 0.1, 0.04], 2]],
};

function makeBody(prim, sec) {
  const skin = new T.MeshStandardMaterial({ color: COL.skin, roughness: 0.72 });
  const hot = new T.MeshStandardMaterial({ color: COL.hot, roughness: 0.6 });
  const warm = new T.MeshStandardMaterial({ color: COL.warm, roughness: 0.7 });
  const J = {};
  const root = (J.root = new T.Group());
  const pel = capsule(0.105, 0.15, skin); pel.rotation.z = Math.PI / 2; pel.scale.set(1, 1, 0.85); root.add(pel);
  const spine = (J.spine = new T.Group()); spine.position.y = 0.06; root.add(spine);
  const waist = capsule(0.11, 0.08, skin); waist.position.y = 0.1; waist.scale.set(1.15, 1, 0.8); spine.add(waist);
  const torso = capsule(0.13, 0.2, skin); torso.position.y = 0.29; torso.scale.set(1.32, 1, 0.78); spine.add(torso);
  const neck = (J.neck = new T.Group()); neck.position.y = 0.47; spine.add(neck);
  const nm = capsule(0.045, 0.06, skin); nm.position.y = 0.04; neck.add(nm);
  const head = sphere(0.105, skin); head.position.set(0, 0.17, 0.01); head.scale.set(0.88, 1.06, 1); neck.add(head);
  [[1, 'L'], [-1, 'R']].forEach(([s, k]) => {
    const sh = (J['sh' + k] = new T.Group()); sh.position.set(s * 0.205, 0.415, 0); spine.add(sh);
    const tw = (J['tw' + k] = new T.Group()); sh.add(tw);
    const cap = sphere(0.058, skin); tw.add(cap);
    const up = capsule(0.05, 0.2, skin); up.position.y = -0.145; tw.add(up);
    const el = (J['el' + k] = new T.Group()); el.position.y = -0.29; tw.add(el);
    const fo = capsule(0.042, 0.18, skin); fo.position.y = -0.13; el.add(fo);
    const hand = (J['hand' + k] = new T.Group()); hand.position.y = -0.275; el.add(hand);
    const hm = sphere(0.046, skin); hm.scale.set(0.8, 1.1, 0.9); hand.add(hm);
    const hip = (J['hip' + k] = new T.Group()); hip.position.set(s * 0.1, -0.04, 0); root.add(hip);
    const th = capsule(0.072, 0.29, skin); th.position.y = -0.215; hip.add(th);
    const kn = (J['kn' + k] = new T.Group()); kn.position.y = -0.43; hip.add(kn);
    const shn = capsule(0.054, 0.3, skin); shn.position.y = -0.21; kn.add(shn);
    const an = (J['an' + k] = new T.Group()); an.position.y = -0.42; kn.add(an);
    const ft = new T.Mesh(new T.BoxGeometry(0.085, 0.055, 0.22), skin); ft.position.set(0, -0.03, 0.06); an.add(ft);
    const toe = (J['toe' + k] = new T.Group()); toe.position.set(0, -0.055, 0.15); an.add(toe);
    J['side' + k] = s;
  });
  // Músculos que trabaja: principal en naranja, secundario más apagado
  const add = (m, mt) => (ZONES[m] || []).forEach(([j, p, sc, both, mirrorX]) => {
    const sides = both ? [['L', 1], ['R', -1]] : [['', 1]];
    sides.forEach(([k, s]) => {
      const parent = j === 'spine' || j === 'root' ? J[j] : J[j + (k || 'L')];
      const z = sphere(1, mt); z.scale.set(...sc);
      const x = j === 'spine' || j === 'root' ? p[0] * s : (mirrorX ? p[0] * s : p[0]);
      z.position.set(x, p[1], p[2]); parent.add(z);
    });
  });
  sec.forEach((m) => add(m, warm));
  prim.forEach((m) => add(m, hot));
  return J;
}

/* ---------- Postura ---------- */
function mix(a, b) { const o = { ...a }; for (const k in b) o[k] = b[k]; return o; }
function lerp(a, b, u) {
  const o = {};
  for (const k in a) {
    const x = a[k], y = b[k] ?? x;
    o[k] = Array.isArray(x) ? x.map((v, i) => v + ((y[i] ?? v) - v) * u) : typeof x === 'number' ? x + (y - x) * u : x;
  }
  for (const k in b) if (!(k in o)) o[k] = b[k];
  return o;
}
function apply(J, p) {
  J.root.position.set(p.x, p.y, p.z);
  J.root.rotation.set(p.pitch * R, (p.yaw || 0) * R, (p.roll || 0) * R);
  J.spine.rotation.set(p.sp * R, (p.spT || 0) * R, 0);
  J.neck.rotation.x = (p.nk || 0) * R;
  ['L', 'R'].forEach((k) => {
    const s = J['side' + k], g = (n) => p[n + k] ?? p[n];
    const sh = g('sh');
    J['sh' + k].rotation.set(-sh[0] * R, -sh[2] * R * s, sh[1] * R * s);
    J['sh' + k].position.y = 0.415 + (p.shrug || 0) * 0.05;
    J['tw' + k].rotation.y = g('tw') * R * s;
    J['el' + k].rotation.x = -g('el') * R;
    const hp = g('hip');
    J['hip' + k].rotation.set(-hp[0] * R, 0, hp[1] * R * s);
    J['kn' + k].rotation.x = g('kn') * R;
    J['an' + k].rotation.x = g('an') * R;
  });
}
// Posición de un punto del cuerpo en el sistema del escenario (el grupo que gira con el dedo)
let STAGE = null;
const wp = (o, v = [0, 0, 0]) => { const p = o.localToWorld(new T.Vector3(...v)); return STAGE ? STAGE.worldToLocal(p) : p; };
function anchorPoint(J, a) {
  const two = (n, v) => wp(J[n + 'L'], v).add(wp(J[n + 'R'], v)).multiplyScalar(0.5);
  if (a === 'feet') return two('an');
  if (a === 'toes') return two('toe');
  if (a === 'knees') return two('kn');
  if (a === 'hands') return two('hand');
  return null;
}

/* ---------- Aparatos ---------- */
function cylBetween(m, a, b) {
  const d = b.clone().sub(a), L = d.length() || 1e-4;
  m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(1, L, 1);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
}
function buildProps(scene, J, list) {
  const mt = (c) => new T.MeshStandardMaterial({ color: COL[c] || c, roughness: c === 'metal' ? 0.4 : 0.8, metalness: c === 'metal' ? 0.3 : 0 });
  const cyl = (r, c) => new T.Mesh(new T.CylinderGeometry(r, r, 1, 14), mt(c));
  const upd = [];
  const pt = (j, side, p = [0, 0, 0]) => {
    if (j === 'mid') return wp(J.handL).add(wp(J.handR)).multiplyScalar(0.5);
    if (j === 'neck' || j === 'spine' || j === 'root') return wp(J[j], [p[0] * (side === 'R' ? -1 : 1), p[1], p[2]]);
    if (j.endsWith('L') || j.endsWith('R')) return wp(J[j], p);
    return wp(J[j + side], [p[0] * (side === 'R' ? -1 : 1), p[1], p[2]]);
  };
  list.forEach((d) => {
    if (d.t === 'box') {
      const m = new T.Mesh(new T.BoxGeometry(...d.s), mt(d.c || 'prop')); m.position.set(...d.p); if (d.rx) m.rotation.x = d.rx * R; scene.add(m);
      if (d.leg) { const l = new T.Mesh(new T.BoxGeometry(0.08, d.p[1] - d.s[1] / 2, 0.08), mt('prop')); l.position.set(d.p[0], (d.p[1] - d.s[1] / 2) / 2, d.p[2]); scene.add(l); }
    } else if (d.t === 'spad') {
      const m = new T.Mesh(new T.BoxGeometry(...d.s), mt('pad')); m.position.set(...d.p); J.spine.add(m);
    } else if (d.t === 'grip' || d.t === 'db' || d.t === 'rope') {
      const sides = d.j.endsWith('L') ? ['L'] : ['L', 'R'];
      sides.forEach((k) => {
        const g = new T.Group();
        if (d.t === 'grip') { const c = cyl(0.022, 'metal'); c.scale.y = 0.16; c.rotation.x = Math.PI / 2; g.add(c); }
        if (d.t === 'rope') { const c = cyl(0.016, 'cable'); c.scale.y = 0.18; c.position.y = 0.06; g.add(c); }
        if (d.t === 'db') {
          const c = cyl(0.016, 'metal'); c.scale.y = 0.2; c.rotation.z = Math.PI / 2; g.add(c);
          [-1, 1].forEach((q) => { const w = cyl(0.055, 'prop'); w.scale.y = 0.06; w.rotation.z = Math.PI / 2; w.position.x = q * 0.085; g.add(w); });
        }
        J['hand' + k].add(g);
      });
    } else if (d.t === 'bar' || d.t === 'roller' || d.t === 'vgrip') {
      const r = d.t === 'roller' ? 0.05 : 0.016, m = cyl(r, d.t === 'roller' ? 'pad' : 'metal'); scene.add(m);
      const plates = d.plates ? [cyl(0.2, 'prop'), cyl(0.2, 'prop')] : [];
      plates.forEach((p) => { p.scale.y = 0.05; scene.add(p); });
      const ext = d.ext ?? 0.06, j = d.j === 'hand' ? 'hand' : d.j;
      let fixedAB = null;
      upd.push(() => {
        if (d.fixed && fixedAB) return;
        let a = pt(j, 'L', d.p), b = pt(j, 'R', d.p);
        if (d.t === 'vgrip') { const c = a.clone().add(b).multiplyScalar(0.5); a = c.clone().add(new T.Vector3(0.07, 0, 0)); b = c.clone().add(new T.Vector3(-0.07, 0, 0)); }
        const dir = a.clone().sub(b).normalize();
        const A = a.clone().addScaledVector(dir, ext), B = b.clone().addScaledVector(dir, -ext);
        cylBetween(m, A, B);
        plates.forEach((p, i) => { const at = (i ? B : A).clone().addScaledVector(dir, i ? 0.06 : -0.06); p.position.copy(at); p.quaternion.setFromUnitVectors(UP, dir); });
        if (d.fixed) fixedAB = true;
      });
    } else if (d.t === 'pads') {
      ['L', 'R'].forEach((k) => { const m = cyl(0.06, 'pad'); m.scale.y = 0.2; scene.add(m); upd.push(() => { m.position.copy(pt(d.j, k, d.p)); }); });
    } else if (d.t === 'plate') {
      const m = new T.Mesh(new T.BoxGeometry(0.62, 0.035, 0.5), mt('prop')); m.rotation.x = d.tilt * R; scene.add(m);
      upd.push((u) => { if (d.fixedAt && m.userData.done) return; m.position.copy(pt(d.j, 'L', d.p).add(pt(d.j, 'R', d.p)).multiplyScalar(0.5)); if (d.fixedAt) m.userData.done = true; });
    } else if (d.t === 'cable' || d.t === 'lever') {
      const sides = d.one || d.j === 'mid' ? [d.j === 'mid' ? 'M' : 'L'] : ['L', 'R'];
      sides.forEach((k) => {
        const m = cyl(d.t === 'lever' ? 0.024 : 0.006, d.t === 'lever' ? 'metal' : 'cable'); scene.add(m);
        const to = new T.Vector3(k === 'R' ? -d.to[0] : d.to[0], d.to[1], d.to[2]);
        const pul = sphere(d.t === 'lever' ? 0.04 : 0.035, mt('metal')); pul.position.copy(to); scene.add(pul);
        upd.push(() => { const from = k === 'M' ? pt('mid') : pt(d.j.endsWith('L') ? d.j : 'hand', k === 'M' ? 'L' : k); cylBetween(m, from, to); });
      });
    }
  });
  return upd;
}

/* ---------- Escena ---------- */
const TL = [['hold', 0.4], ['con', 1.0], ['top', 0.5], ['ecc', 2.0]];
const TOTAL = TL.reduce((a, [, d]) => a + d, 0);
const ease = (x) => 0.5 - Math.cos(Math.PI * x) / 2;
function phaseAt(t) {
  let x = t % TOTAL;
  for (const [n, d] of TL) {
    if (x < d) { const s = x / d; return { n, u: n === 'hold' ? 0 : n === 'top' ? 1 : n === 'con' ? ease(s) : 1 - ease(s) }; }
    x -= d;
  }
  return { n: 'hold', u: 0 };
}

let current = null;
export function mount(el, name, prim = [], sec = []) {
  const pat = patternFor(name); if (!pat) return null;
  if (current) current.dispose();
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return null; }
  el.innerHTML = `<div class="m3d-stage"></div>
    <div class="m3d-bar"><span class="m3d-ph"></span><button class="m3d-play" type="button"></button></div>
    <p class="m3d-hint">Naranja: músculo principal · marrón: los que ayudan. Arrastra para girarlo.</p>`;
  const stage = el.querySelector('.m3d-stage'), phEl = el.querySelector('.m3d-ph'), btn = el.querySelector('.m3d-play');
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = T.SRGBColorSpace;
  stage.appendChild(renderer.domElement);
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xf4f1e6, 0x2a2b25, 2.2));
  const key = new T.DirectionalLight(0xffffff, 1.6); key.position.set(2, 4, 3); scene.add(key);
  const rim = new T.DirectionalLight(0xffffff, 0.6); rim.position.set(-3, 2, -3); scene.add(rim);
  const turn = new T.Group(); scene.add(turn);
  const world = new T.Group(); turn.add(world);

  const J = makeBody(prim, sec); world.add(J.root); STAGE = world;
  const pA = mix(mix(BASE, pat.base), pat.A), pB = mix(mix(BASE, pat.base), pat.B);
  const anchor = pat.anchor || 'none';
  apply(J, pA); world.updateMatrixWorld(true);
  const target = anchorPoint(J, anchor);
  // Con anclaje en los pies, que apoyen en el suelo
  if (target && (anchor === 'feet' || anchor === 'toes')) target.y = anchor === 'toes' ? 0.055 : 0.088;
  const upd = buildProps(world, J, pat.props);

  let lastU = 0;
  const pose = (u) => {
    lastU = u;
    apply(J, lerp(pA, pB, u));
    if (target) {
      world.updateMatrixWorld(true);
      const now = anchorPoint(J, anchor);
      J.root.position.add(target.clone().sub(now));
    }
    world.updateMatrixWorld(true);
    upd.forEach((f) => f(u));
  };
  // Encuadre: lo que ocupa el ejercicio en las dos posturas
  const box = new T.Box3();
  pose(0); box.expandByObject(world, true); pose(1); box.expandByObject(world, true);
  const c = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3());
  world.position.set(-c.x, 0, -c.z);
  const floor = new T.Mesh(new T.CircleGeometry(Math.min(1.15, Math.max(0.85, Math.hypot(size.x, size.z) * 0.55)), 48), new T.MeshStandardMaterial({ color: COL.floor, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(c.x, 0.001, c.z); world.add(floor);
  const cam = new T.PerspectiveCamera(30, 1, 0.1, 50);
  const fit = () => {
    const w = stage.clientWidth || 320, h = Math.round(w * 0.86);
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = h + 'px';
    cam.aspect = w / h; cam.updateProjectionMatrix();
    const span = Math.max(size.y * 1.08, Math.hypot(size.x, size.z) / cam.aspect * 1.0, 1.3);
    const dist = span / 2 / Math.tan((cam.fov / 2) * R) + 0.3;
    cam.position.set(0, c.y + span * 0.16, dist); cam.lookAt(0, c.y, 0);
  };
  fit();
  let yaw = (pat.view ?? 40) * R; turn.rotation.y = yaw;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let playing = !reduce, t = 0, last = performance.now(), raf = 0, frozen = null;
  const setBtn = () => { btn.textContent = playing ? 'Pausa' : 'Ver movimiento'; btn.setAttribute('aria-pressed', String(!playing)); };
  setBtn();
  const label = (n) => (n === 'con' || n === 'top' ? pat.con : pat.ecc);
  phEl.textContent = reduce ? pat.con : label('hold');
  btn.addEventListener('click', () => { if (gone) return; playing = !playing; last = performance.now(); setBtn(); if (playing) loop(); });

  // Girar con el dedo; el desplazamiento vertical sigue moviendo la hoja
  let drag = null;
  const cv = renderer.domElement; cv.style.touchAction = 'pan-y';
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `Animación de ${name.toLowerCase()}`);
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: yaw }; });
  cv.addEventListener('pointermove', (e) => { if (!drag) return; yaw = drag.y + (e.clientX - drag.x) * 0.012; turn.rotation.y = yaw; if (!playing) render(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => cv.addEventListener(n, () => (drag = null)));

  const render = () => renderer.render(scene, cam);
  let gone = false;
  const dispose = () => {
    if (gone) return; gone = true;
    cancelAnimationFrame(raf); ro.disconnect(); if (current === api) current = null;
    scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    renderer.dispose();
  };
  function frame(now) {
    if (!cv.isConnected || cv.offsetParent === null) return dispose();
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (playing) t += dt;
    const ph = frozen != null ? { n: frozen ? 'top' : 'hold', u: frozen } : phaseAt(t);
    pose(ph.u);
    if (playing) phEl.textContent = label(ph.n);
    render();
    if (playing) raf = requestAnimationFrame(frame);
  }
  const loop = () => { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); };
  const ro = new ResizeObserver(() => { if (!cv.isConnected) return ro.disconnect(); fit(); if (!playing) { pose(lastU); render(); } });
  ro.observe(stage);
  pose(reduce ? 1 : 0); render();
  if (playing) loop();
  // Para pruebas: dejarlo quieto en una postura (0 estirado, 1 contraído)
  const api = { dispose, freeze(u) { frozen = u; playing = false; setBtn(); pose(u); render(); }, yaw(d) { yaw = d * R; turn.rotation.y = yaw; render(); } };
  current = api;
  return api;
}
