'use strict';
/* ---------- Gym v7: modo serie a pantalla completa, barra cargada, descanso que se vacía, récords con tarjeta,
   previsión de fuerza, recuperación con rangos. Usa de app.js: db, save, $, esc, uid, toast, show, dayKey, sum,
   norm, r0, r1, bar, cap, renderHoy, renderHistorial. ---------- */

const MUSCLES = {
  pecho: 'Pecho', delt_ant: 'Hombro delantero', delt_lat: 'Hombro lateral', delt_post: 'Hombro trasero', biceps: 'Bíceps', triceps: 'Tríceps', antebrazo: 'Antebrazos',
  abdomen: 'Abdomen', oblicuos: 'Oblicuos', dorsal: 'Dorsales', trapecio: 'Trapecio', lumbar: 'Lumbar',
  gluteo: 'Glúteos', cuadriceps: 'Cuádriceps', isquios: 'Isquios', aductores: 'Aductores', gemelo: 'Gemelos',
};

// [nombre, principales, secundarios, opciones]  b = barra olímpica · m = mancuernas (salto de 2 kg) · bw = sin peso · seg = segundos
const CATALOG_RAW = [
  ['Press banca con barra', 'pecho', 'triceps delt_ant', 'b'],
  ['Press banca inclinado con barra', 'pecho', 'delt_ant triceps', 'b'],
  ['Press banca con mancuernas', 'pecho', 'triceps delt_ant', 'm'],
  ['Press inclinado con mancuernas', 'pecho', 'delt_ant triceps', 'm'],
  ['Press de pecho en máquina', 'pecho', 'triceps delt_ant'],
  ['Press inclinado en máquina', 'pecho', 'delt_ant triceps'],
  ['Aperturas con mancuernas', 'pecho', 'delt_ant', 'm'],
  ['Cruce de poleas', 'pecho', ''],
  ['Contractora (pec deck)', 'pecho', ''],
  ['Fondos en paralelas', 'pecho triceps', 'delt_ant'],
  ['Flexiones', 'pecho', 'triceps delt_ant abdomen', 'bw'],
  ['Dominadas', 'dorsal', 'biceps antebrazo'],
  ['Dominadas supinas', 'dorsal biceps', 'antebrazo'],
  ['Jalón al pecho', 'dorsal', 'biceps'],
  ['Jalón agarre estrecho', 'dorsal', 'biceps'],
  ['Remo con barra', 'dorsal trapecio', 'biceps lumbar delt_post', 'b'],
  ['Remo con mancuerna', 'dorsal', 'biceps trapecio delt_post', 'm'],
  ['Remo en polea baja', 'dorsal trapecio', 'biceps delt_post'],
  ['Remo en máquina', 'dorsal trapecio', 'biceps delt_post'],
  ['Remo en T', 'dorsal trapecio', 'biceps lumbar delt_post'],
  ['Remo unilateral en máquina', 'dorsal trapecio', 'biceps delt_post'],
  ['Pullover en polea', 'dorsal', ''],
  ['Peso muerto', 'lumbar isquios gluteo', 'trapecio antebrazo cuadriceps dorsal', 'b'],
  ['Encogimientos', 'trapecio', 'antebrazo'],
  ['Hiperextensiones', 'lumbar', 'gluteo isquios'],
  ['Face pull', 'delt_post', 'trapecio'],
  ['Press militar con barra', 'delt_ant', 'triceps delt_lat', 'b'],
  ['Press de hombro con mancuernas', 'delt_ant', 'triceps delt_lat', 'm'],
  ['Press de hombro en máquina', 'delt_ant', 'triceps delt_lat'],
  ['Elevaciones laterales', 'delt_lat', '', 'm'],
  ['Elevaciones laterales en polea', 'delt_lat', ''],
  ['Pájaros (deltoides posterior)', 'delt_post', 'trapecio', 'm'],
  ['Deltoides posterior en máquina', 'delt_post', 'trapecio'],
  ['Pájaros en polea', 'delt_post', 'trapecio'],
  ['Elevaciones frontales', 'delt_ant', '', 'm'],
  ['Curl con barra', 'biceps', 'antebrazo', 'b'],
  ['Curl con barra Z', 'biceps', 'antebrazo'],
  ['Curl con mancuernas', 'biceps', 'antebrazo', 'm'],
  ['Curl inclinado con mancuernas', 'biceps', '', 'm'],
  ['Curl martillo', 'biceps antebrazo', '', 'm'],
  ['Curl en polea', 'biceps', ''],
  ['Curl martillo en polea', 'biceps antebrazo', ''],
  ['Curl predicador', 'biceps', ''],
  ['Extensión de tríceps en polea', 'triceps', ''],
  ['Extensión de tríceps con cuerda', 'triceps', ''],
  ['Extensión de tríceps sobre la cabeza', 'triceps', ''],
  ['Press francés', 'triceps', ''],
  ['Press banca agarre cerrado', 'triceps', 'pecho delt_ant', 'b'],
  ['Curl de muñeca', 'antebrazo', ''],
  ['Sentadilla con barra', 'cuadriceps gluteo', 'aductores lumbar', 'b'],
  ['Sentadilla frontal', 'cuadriceps', 'gluteo abdomen', 'b'],
  ['Sentadilla hack', 'cuadriceps', 'gluteo'],
  ['Sentadilla en multipower', 'cuadriceps gluteo', ''],
  ['Prensa de piernas', 'cuadriceps gluteo', 'aductores'],
  ['Zancadas', 'cuadriceps gluteo', 'isquios', 'm'],
  ['Sentadilla búlgara', 'cuadriceps gluteo', 'aductores', 'm'],
  ['Extensión de cuádriceps', 'cuadriceps', ''],
  ['Curl femoral tumbado', 'isquios', ''],
  ['Curl femoral sentado', 'isquios', ''],
  ['Peso muerto rumano', 'isquios gluteo', 'lumbar', 'b'],
  ['Hip thrust', 'gluteo', 'isquios', 'b'],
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
// Consejos de técnica por ejercicio (por nombre del catálogo). Cortos, para leerlos entre series.
const TIPS_RAW = {
  'Press banca con barra': ['Junta las escápulas y bájalas hacia el bolsillo antes de sacar la barra; así se quedan todo el rato.', 'Pies firmes en el suelo y un ligero arco en la espalda, sin despegar el culo del banco.', 'Baja controlado hasta rozar el pecho, a la altura del esternón, con los codos a unos 45° del cuerpo.', 'Empuja hacia arriba y un poco hacia la cara, sin rebotar la barra en el pecho.'],
  'Press banca inclinado con barra': ['Banco a 30°: más inclinado se lo lleva el hombro.', 'Escápulas juntas y abajo, como en la banca plana.', 'La barra baja a la parte alta del pecho, debajo de la clavícula.', 'Codos un poco por debajo de la barra, nunca abiertos del todo.'],
  'Press banca con mancuernas': ['Sube las mancuernas apoyándolas en los muslos y túmbate con ellas, no las levantes desde el suelo.', 'Baja hasta notar el pecho estirado, con los codos a 45°.', 'Arriba no choques las mancuernas: así el pecho no pierde tensión.'],
  'Press inclinado con mancuernas': ['Banco a 30°.', 'Baja hasta que las mancuernas queden a los lados del pecho alto y notes el estiramiento.', 'Sube juntándolas un poco por encima de los ojos, sin chocarlas.'],
  'Press de pecho en máquina': ['Ajusta el asiento para que las asas queden a la altura del pecho medio.', 'Espalda pegada al respaldo y escápulas juntas todo el rato.', 'Vuelve despacio hasta notar el estiramiento antes de empujar otra vez.', 'Con el agarre vertical (palmas enfrentadas) el hombro sufre menos.'],
  'Press inclinado en máquina': ['Ajusta el asiento para que las asas salgan a la altura de la clavícula.', 'Escápulas juntas y pegadas al respaldo; que no se te adelanten los hombros al empujar.', 'Baja lento hasta notar el pecho estirado: ahí está el crecimiento.', 'Empuja fuerte y baja en 2-3 segundos.'],
  'Aperturas con mancuernas': ['Codos un poco flexionados y fijos, como si abrazaras un árbol.', 'Baja hasta notar el estiramiento, sin pasarte de la línea del hombro.', 'Sube pensando en juntar los codos, no las manos.'],
  'Cruce de poleas': ['Un pie adelantado y el tronco un poco inclinado para estar estable.', 'Codos ligeramente flexionados y fijos todo el recorrido.', 'Abre hasta notar el pecho estirado y cierra apretando un segundo.', 'Poleas abajo y subiendo en diagonal: trabaja más el pecho alto.'],
  'Contractora (pec deck)': ['Ajusta el asiento para que los brazos queden a la altura del pecho.', 'Pecho fuera y espalda pegada: que no se te vayan los hombros hacia delante.', 'Abre despacio hasta notar el estiramiento y cierra apretando un segundo.'],
  'Fondos en paralelas': ['Inclínate un poco hacia delante para cargar más el pecho; recto, más tríceps.', 'Baja hasta que el hombro quede a la altura del codo, sin forzar más.', 'Hombros abajo, lejos de las orejas.'],
  'Flexiones': ['Cuerpo recto como una tabla: ni culo arriba ni cadera caída.', 'Manos algo más abiertas que los hombros y codos a 45°.', 'Baja hasta casi tocar el suelo con el pecho.'],
  'Dominadas': ['Empieza colgado con los brazos estirados y baja los hombros antes de tirar.', 'Lleva el pecho hacia la barra y los codos hacia los bolsillos.', 'Baja controlado hasta estirar del todo; sin balanceos.'],
  'Dominadas supinas': ['Palmas hacia ti, a la anchura de los hombros.', 'Tira llevando el pecho a la barra; el bíceps trabaja mucho aquí.', 'Baja del todo y controlado.'],
  'Jalón al pecho': ['Antes de doblar los brazos, baja los hombros y abre el pecho: así arranca la espalda y no el bíceps.', 'No te balancees: el tronco casi quieto, un poco inclinado hacia atrás.', 'Tira de la barra hacia el pecho alto pensando en llevar los codos hacia los bolsillos.', 'Baja con fuerza y sube suave, dejando que los brazos se estiren del todo arriba.'],
  'Jalón agarre estrecho': ['Agarre neutro (palmas enfrentadas) y pecho fuera.', 'Tira llevando los codos pegados al cuerpo hacia las costillas.', 'Arriba estira del todo y deja subir los hombros un poco para estirar el dorsal.'],
  'Remo con barra': ['Espalda recta e inclinada unos 45°, con las rodillas un poco flexionadas.', 'Tira de la barra hacia el ombligo, no hacia el pecho.', 'Sin tirones de espalda: si tienes que impulsarte, sobra peso.'],
  'Remo con mancuerna': ['Mano y rodilla apoyadas en el banco y espalda plana.', 'Tira del codo hacia la cadera, como si arrancaras una cortadora de césped.', 'Abajo deja que el hombro baje para estirar la espalda.'],
  'Remo en polea baja': ['Espalda recta y pecho fuera; el tronco casi no se mueve.', 'Tira hacia el ombligo juntando las escápulas al final.', 'Al volver, deja que los brazos se estiren y los hombros vayan adelante para estirar la espalda.'],
  'Remo en máquina': ['Pecho pegado al apoyo todo el rato.', 'Tira con los codos hacia atrás y aprieta las escápulas un segundo.', 'Vuelve despacio hasta estirar.'],
  'Remo en T': ['Espalda recta, sin redondear la zona lumbar.', 'Tira hacia el abdomen y junta las escápulas.', 'Baja controlado; si te impulsas con la espalda, sobra peso.'],
  'Remo unilateral en máquina': ['Pecho pegado al apoyo: el tronco no gira.', 'Tira con el codo hacia la cadera, no hacia el hombro.', 'Al volver, deja que el hombro se vaya adelante para estirar bien.', 'Empieza por el brazo débil y con el otro haz las mismas reps.'],
  'Pullover en polea': ['Con cuerda o barra, un paso lejos de la polea y el tronco echado hacia delante.', 'Brazos casi rectos todo el recorrido: el movimiento sale del hombro.', 'Lleva las manos hasta los muslos y sube despacio hasta notar el dorsal estirado.', 'Peso moderado y lento; si dobla los codos, se convierte en un tríceps.'],
  'Peso muerto': ['Barra pegada a las espinillas y sobre la mitad del pie.', 'Espalda recta y pecho fuera antes de tirar; empuja el suelo con las piernas.', 'La barra sube rozando las piernas. Arriba, cadera recta sin echarte atrás.'],
  'Encogimientos': ['Sube los hombros hacia las orejas en línea recta, sin hacer círculos.', 'Aguanta un segundo arriba.', 'Baja del todo para estirar el trapecio.'],
  'Hiperextensiones': ['Cadera apoyada justo por encima del cojín, para doblar desde ahí.', 'Baja con la espalda recta y sube hasta quedar en línea, sin pasarte hacia atrás.', 'Aprieta el glúteo al subir.'],
  'Face pull': ['Polea a la altura de la cara y cuerda.', 'Tira hacia la frente separando las manos, con los codos altos.', 'Al final, gira los antebrazos hacia arriba como si sacaras músculo.', 'Peso ligero y muchas reps: es un ejercicio de hombro sano.'],
  'Press militar con barra': ['Glúteo y abdomen apretados: el cuerpo no se arquea.', 'La barra sube cerca de la cara; mete la cabeza debajo cuando pase.', 'Codos un poco por delante de la barra.'],
  'Press de hombro con mancuernas': ['Respaldo casi vertical y espalda pegada.', 'Baja hasta que las mancuernas queden a la altura de las orejas.', 'Sube sin chocarlas y sin bloquear los codos.'],
  'Press de hombro en máquina': ['Ajusta el asiento para que las asas salgan a la altura de los hombros.', 'Espalda pegada al respaldo, sin arquear.', 'Baja hasta la altura de las orejas y sube sin bloquear los codos.'],
  'Elevaciones laterales': ['Sube hasta la altura del hombro, no más.', 'Piensa en empujar las manos hacia fuera, no hacia arriba.', 'Codos un poco flexionados y por delante de las manos.', 'Sin balanceos: si te ayudas del cuerpo, baja el peso.'],
  'Elevaciones laterales en polea': ['Ponte de lado, con el cable pasando por detrás del cuerpo.', 'Inclínate un poco hacia fuera, alejándote de la máquina: así trabaja también abajo.', 'Sube hasta la altura del hombro empujando la mano hacia fuera.', 'Baja lento: la bajada también cuenta.'],
  'Pájaros (deltoides posterior)': ['Tronco inclinado casi paralelo al suelo y espalda recta.', 'Abre los brazos llevando los codos hacia fuera y atrás.', 'Peso ligero y sin balanceo; si notas la espalda en vez del hombro, baja el peso.'],
  'Pájaros en polea': ['Cables cruzados y a la altura del hombro.', 'Abre los brazos casi rectos llevando los codos hacia fuera y atrás.', 'No juntes las escápulas del todo: así trabaja el hombro de atrás y no la espalda.', 'Ligero, lento y sin tirones.'],
  'Deltoides posterior en máquina': ['Pecho pegado al apoyo y asas a la altura del hombro.', 'Abre con los brazos casi rectos y los codos hacia fuera.', 'Vuelve despacio sin dejar caer el peso.'],
  'Elevaciones frontales': ['Sube hasta la altura de los ojos, sin balancear.', 'Baja despacio.', 'Si ya haces press, casi no hace falta: el hombro delantero trabaja de sobra.'],
  'Curl con barra': ['Codos pegados a los costados y quietos.', 'Sube sin echar el cuerpo atrás.', 'Baja del todo, despacio, hasta estirar el brazo.'],
  'Curl con barra Z': ['Agarre en la parte inclinada: la muñeca va más cómoda.', 'Codos quietos a los lados.', 'Baja controlado y estira del todo.'],
  'Curl con mancuernas': ['Gira la palma hacia arriba mientras subes.', 'Codo quieto, sin echarlo hacia delante.', 'Baja despacio hasta estirar.'],
  'Curl inclinado con mancuernas': ['Banco a 45-60° y brazos colgando por detrás del cuerpo.', 'El bíceps arranca estirado: no adelantes los codos.', 'Peso más bajo que el curl normal; baja lento.'],
  'Curl martillo': ['Palmas enfrentadas todo el recorrido.', 'Codos quietos a los lados.', 'Trabaja el braquial y el antebrazo: da grosor al brazo.'],
  'Curl martillo en polea': ['Con cuerda y palmas enfrentadas.', 'Codos pegados al cuerpo y quietos.', 'Sube apretando y baja despacio hasta estirar.'],
  'Curl en polea': ['Codos quietos a los lados del cuerpo.', 'Para estirar más el bíceps, ponte de espaldas a la polea con el brazo un poco por detrás del cuerpo.', 'Sube apretando y baja lento: la polea no deja de tirar.'],
  'Curl predicador': ['Axila bien apoyada en el borde del banco.', 'No estires del todo de golpe abajo: es donde más se lesiona el codo.', 'Sube sin despegar el brazo del apoyo.'],
  'Extensión de tríceps en polea': ['Codos pegados a los costados y quietos.', 'Estira del todo abajo apretando el tríceps un segundo.', 'Sube hasta que el antebrazo quede paralelo al suelo, no más.'],
  'Extensión de tríceps con cuerda': ['Codos pegados y quietos.', 'Abajo separa las puntas de la cuerda hacia fuera.', 'Sube controlado.'],
  'Extensión de tríceps sobre la cabeza': ['De espaldas a la polea, con los brazos por encima de la cabeza.', 'Baja las manos por detrás de la cabeza hasta notar el tríceps bien estirado.', 'Codos apuntando hacia delante y sin abrirlos.', 'Es el que más trabaja la cabeza larga, la parte más grande del tríceps.'],
  'Press francés': ['Codos apuntando al techo y quietos.', 'Baja la barra hacia la frente o justo por detrás de la cabeza.', 'Sube sin mover los hombros.'],
  'Press banca agarre cerrado': ['Manos a la anchura de los hombros, no más juntas.', 'Codos pegados al cuerpo al bajar.', 'Baja a la parte baja del pecho.'],
  'Curl de muñeca': ['Antebrazos apoyados en los muslos o en el banco.', 'Deja que la barra ruede hacia los dedos y súbela.', 'Muchas reps y peso ligero.'],
  'Sentadilla con barra': ['Barra apoyada en el trapecio, no en el cuello.', 'Rodillas en la dirección de las puntas de los pies.', 'Baja hasta que la cadera quede a la altura de la rodilla o más, con la espalda recta.', 'Sube empujando el suelo y sin que el culo suba antes que el pecho.'],
  'Sentadilla frontal': ['Barra sobre la parte delantera de los hombros y codos altos.', 'Tronco muy recto.', 'Baja hondo y sube con los codos arriba.'],
  'Sentadilla hack': ['Espalda y culo pegados al respaldo.', 'Baja todo lo que puedas sin que se despegue la zona lumbar.', 'Las rodillas pueden pasar las puntas de los pies: así trabaja el cuádriceps.', 'Sube empujando con el pie entero.'],
  'Sentadilla en multipower': ['Pies un poco por delante de la barra.', 'Baja hondo con la espalda recta.', 'Sube empujando el suelo.'],
  'Prensa de piernas': ['Culo y espalda pegados al asiento todo el rato.', 'Baja hasta que las rodillas lleguen cerca del pecho, sin que el culo se levante.', 'No bloquees las rodillas arriba.', 'Pies más bajos en la plataforma: más cuádriceps. Más altos: más glúteo.'],
  'Zancadas': ['Paso largo y tronco recto.', 'La rodilla de atrás baja casi hasta el suelo.', 'Empuja con el talón de la pierna de delante.'],
  'Sentadilla búlgara': ['Pie de atrás apoyado en el banco y el de delante bastante adelantado.', 'Baja recto hasta que la rodilla de atrás casi toque el suelo.', 'Tronco un poco inclinado: más glúteo. Recto: más cuádriceps.'],
  'Extensión de cuádriceps': ['Ajusta el respaldo para que la rodilla quede alineada con el eje de la máquina.', 'Sube hasta estirar del todo y aguanta un segundo.', 'Baja lento hasta doblar bien la rodilla.', 'Agárrate a las asas para no levantar el culo.'],
  'Curl femoral tumbado': ['Cadera pegada al banco: que no se levante el culo.', 'Sube los talones hacia el culo y aguanta un segundo.', 'Baja despacio hasta estirar casi del todo.'],
  'Curl femoral sentado': ['Rodilla alineada con el eje de la máquina y el rodillo justo encima del tobillo.', 'Échate un poco hacia delante: el femoral se estira más y crece más.', 'Baja lento y estira del todo.'],
  'Peso muerto rumano': ['Rodillas un poco flexionadas y quietas.', 'Lleva el culo hacia atrás, como si cerraras una puerta con él.', 'La barra o las mancuernas bajan pegadas a las piernas hasta notar el femoral tirando.', 'Espalda recta siempre. Si notas la zona lumbar en vez del femoral, baja el peso.'],
  'Hip thrust': ['Espalda alta apoyada en el banco, a la altura de las escápulas.', 'Barbilla metida y costillas abajo.', 'Sube hasta que la cadera quede recta y aprieta el glúteo un segundo.', 'Pies a una distancia en la que, arriba, las espinillas queden verticales.'],
  'Patada de glúteo en polea': ['Tobillera en la polea baja y el tronco un poco inclinado.', 'Lleva la pierna hacia atrás sin arquear la espalda.', 'Aprieta el glúteo arriba.'],
  'Abductores en máquina': ['Espalda pegada al respaldo.', 'Abre las piernas y aguanta un segundo.', 'Vuelve despacio.'],
  'Aductores en máquina': ['Abre hasta notar el estiramiento por dentro del muslo, sin forzar.', 'Cierra apretando y vuelve despacio.', 'Espalda pegada al respaldo.'],
  'Elevación de gemelos de pie': ['Baja el talón todo lo que puedas y aguanta 2 segundos abajo.', 'Sube del todo, de puntillas.', 'Sin rebotes: el rebote lo hace el tendón, no el gemelo.'],
  'Elevación de gemelos sentado': ['Rodillas a 90°: trabaja sobre todo el sóleo.', 'Baja del todo y aguanta abajo.', 'Sube del todo y sin rebotes.'],
  'Gemelos en prensa': ['Solo la punta de los pies en el borde de la plataforma.', 'Piernas casi rectas, sin bloquear la rodilla.', 'Deja bajar el talón todo lo que puedas y aguanta 2 segundos abajo.', 'Sube del todo y sin rebotar.'],
  'Crunch': ['Enrolla la espalda llevando las costillas hacia la cadera.', 'No tires del cuello con las manos.', 'Sube poco: el movimiento es corto.'],
  'Crunch en polea': ['De rodillas, con la cuerda junto a la cabeza.', 'Enrolla la columna llevando el pecho hacia la cadera.', 'No tires con los brazos ni bajes la cadera: se mueve solo el tronco.'],
  'Elevaciones de piernas colgado': ['Cuelga quieto, sin balanceo.', 'Sube las rodillas y enrolla la cadera hacia arriba al final.', 'Baja despacio.'],
  'Rueda abdominal': ['Empieza de rodillas.', 'Abdomen apretado y espalda redondeada: que no se hunda la zona lumbar.', 'Llega solo hasta donde controles.'],
  'Plancha': ['Cuerpo recto de la cabeza a los talones.', 'Aprieta glúteo y abdomen.', 'Mejor 3 series bien hechas que una larga mal.'],
  'Russian twist': ['Tronco inclinado hacia atrás y espalda recta.', 'Gira desde el tronco, no solo los brazos.', 'Controla el ritmo.'],
  'Leñador en polea': ['Brazos casi rectos y el giro sale del tronco.', 'Pies firmes y cadera estable.', 'Sube y baja controlado.'],
};
const SHORT = {
  'press-banca-con-barra': 'Banca', 'sentadilla-con-barra': 'Sentadilla', 'peso-muerto': 'Peso muerto',
  'press-militar-con-barra': 'Press militar', 'remo-con-barra': 'Remo', 'hip-thrust': 'Hip thrust', 'peso-muerto-rumano': 'Rumano',
};

const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const CATALOG = {};
CATALOG_RAW.forEach(([name, p, s, o = '']) => {
  const id = slug(name), f = o.split(' ');
  CATALOG[id] = { id, name, tips: TIPS_RAW[name] || [], prim: p.split(' '), sec: s ? s.split(' ') : [], bw: f.includes('bw'), seg: f.includes('seg'), bar: f.includes('b'), db: f.includes('m'), inc: f.includes('m') ? 2 : 2.5 };
});

// Rangos orientativos: 1RM estimado / peso corporal para llegar a Plata, Oro y Élite (por debajo de Plata, Bronce).
// El tercer valor marca los ejercicios con el propio cuerpo, donde lo que se anota es el lastre.
const RANKS = ['Bronce', 'Plata', 'Oro', 'Élite'];
const RANK_COL = ['#c98a5a', '#c9ccd1', '#e8c35a', '#e8ff6b'];
const STD = {
  pecho: [['press-banca-con-barra', [1, 1.25, 1.5]], ['press-banca-inclinado-con-barra', [0.85, 1.05, 1.3]], ['press-banca-con-mancuernas', [0.4, 0.5, 0.62]], ['fondos-en-paralelas', [1.4, 1.7, 2], 1]],
  delt_ant: [['press-militar-con-barra', [0.6, 0.8, 1]], ['press-de-hombro-con-mancuernas', [0.25, 0.33, 0.42]]],
  dorsal: [['dominadas', [1.3, 1.55, 1.8], 1], ['remo-con-barra', [0.8, 1, 1.25]], ['jalon-al-pecho', [0.8, 1, 1.2]]],
  trapecio: [['remo-con-barra', [0.8, 1, 1.25]], ['peso-muerto', [1.5, 2, 2.5]]],
  cuadriceps: [['sentadilla-con-barra', [1.25, 1.5, 2]], ['prensa-de-piernas', [2.5, 3, 4]], ['sentadilla-hack', [1.25, 1.6, 2]]],
  gluteo: [['sentadilla-con-barra', [1.25, 1.5, 2]], ['hip-thrust', [1.5, 2, 2.5]]],
  isquios: [['peso-muerto', [1.5, 2, 2.5]], ['peso-muerto-rumano', [1.25, 1.6, 2]]],
  lumbar: [['peso-muerto', [1.5, 2, 2.5]]],
  biceps: [['curl-con-barra', [0.45, 0.6, 0.75]], ['curl-con-mancuernas', [0.2, 0.27, 0.35]]],
  triceps: [['press-banca-agarre-cerrado', [0.9, 1.1, 1.3]], ['fondos-en-paralelas', [1.4, 1.7, 2], 1]],
};

function G() {
  const g = db.gym || (db.gym = {});
  g.routines = g.routines || [];
  g.workouts = g.workouts || [];
  g.custom = g.custom || {};
  Object.values(g.custom).forEach((c) => ['prim', 'sec'].forEach((k) => { if (c[k] && c[k].includes('hombro')) c[k] = c[k].map((m) => (m === 'hombro' ? 'delt_ant' : m)); }));
  if (!g.priority) g.priority = ['pecho', 'delt_lat'];
  if (g.active === undefined) g.active = null;
  return g;
}
// Salto de peso del ejercicio en esta rutina (la pila de la máquina manda) o el del catálogo
const incOf = (e) => num(e && e.inc) || exById(e.exId).inc;
const exById = (id) => CATALOG[id] || G().custom[id] || { id, name: 'Ejercicio borrado', prim: [], sec: [], inc: 2.5 };
const short = (ex) => SHORT[ex.id] || ex.name;
const RESTS = [45, 60, 90, 120, 150, 180, 240, 300];
const phase = () => db.settings.phase || 'deficit';
const DAYS = [[1, 'L'], [2, 'M'], [3, 'X'], [4, 'J'], [5, 'V'], [6, 'S'], [0, 'D']];
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = 'cubic-bezier(0.23,1,0.32,1)', SPRING = 'cubic-bezier(0.34,1.56,0.64,1)';

/* ---------- Utilidades ---------- */

const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : null; };
const e1rm = (kg, reps) => (kg > 0 && reps > 0 ? kg * (1 + Math.min(reps, 15) / 30) : 0); // Epley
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
const dayDiff = (ts) => Math.round((new Date(dayKey(new Date(ts)) + 'T12:00') - new Date(dayKey() + 'T12:00')) / 864e5);
function relDay(ts) {
  const d = -dayDiff(ts);
  if (d === 0) return 'hoy'; if (d === 1) return 'ayer';
  if (d < 7) return 'el ' + new Date(ts).toLocaleDateString('es-ES', { weekday: 'long' });
  return `hace ${d} días`;
}
function whenFuture(ts) {
  const d = dayDiff(ts);
  if (d <= 0) return 'hoy a las ' + new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }); if (d === 1) return 'mañana';
  if (d < 7) return 'el ' + new Date(ts).toLocaleDateString('es-ES', { weekday: 'long' });
  return 'el ' + new Date(ts).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}
const dateShort = (ts) => new Date(ts).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '');
const dateLong = (ts) => new Date(ts).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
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
function roll(el, dir = 1) {
  if (!el || reduceMotion() || !el.animate) return;
  el.animate([{ transform: `translateY(${dir * 28}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: EASE });
}

/* ---------- Discos y barra ---------- */

const PLATES = [[25, '#d94a3a', 72, 13], [20, '#3f7fe0', 72, 12], [15, '#f0c330', 62, 11], [10, '#3fae5a', 52, 10], [5, '#f1efe7', 38, 8], [2.5, '#d94a3a', 28, 6], [1.25, '#c9ccd1', 22, 5]];
function platesFor(kg, barKg = 20) {
  let side = (kg - barKg) / 2;
  if (side < -1e-6) return null;
  const out = [];
  for (const [p] of PLATES) while (side >= p - 1e-6) { out.push(p); side -= p; }
  return { plates: out, rest: r1(side * 2) };
}
function plateText(pl) {
  if (!pl) return 'Menos que la barra (20 kg)';
  if (!pl.plates.length) return 'Solo la barra (20 kg)';
  return `Barra 20 · por lado: ${pl.plates.map(fmtKg).join(' + ')}` + (pl.rest ? ` · sobran ${fmtKg(pl.rest)} kg` : '');
}
function barSVG(plates, W = 290, H = 80, dark = false) {
  const cy = H / 2, k = H / 80, steel = dark ? '#1a1c0c' : '#8d8f86';
  let g = `<rect x="6" y="${cy - 2}" width="${W - 12}" height="4" rx="2" fill="${steel}"/>`;
  const side = (x0, dir) => {
    let x = x0;
    g += `<rect x="${dir > 0 ? x - 4 : x}" y="${cy - 9 * k}" width="4" height="${18 * k}" rx="1" fill="${steel}"/>`;
    x += dir * 6;
    plates.forEach((p, n) => {
      const [, c, h0, w0] = PLATES.find((q) => q[0] === p); const h = h0 * k, w = w0 * k;
      g += `<rect class="pl" style="--n:${n}" x="${dir > 0 ? x : x - w}" y="${cy - h / 2}" width="${w}" height="${h}" rx="2.5" fill="${c}"${dark ? ' stroke="#1a1c0c" stroke-width="1.5"' : ''}/>`;
      x += dir * (w + 2);
    });
  };
  side(W * 0.3, -1); side(W * 0.7, 1);
  return `<svg class="barbell" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Barra cargada: ${plates.map(fmtKg).join(', ')} kg por lado">${g}</svg>`;
}

/* ---------- Historial, entrenador, récords y previsión ---------- */

// Sesiones de un ejercicio, de la más vieja a la más nueva. Con rid, primero las de esa rutina
// (así el día pesado se compara con el pesado y el ligero con el ligero).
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
const bestE1 = (exId) => Math.max(0, ...sessions(exId).map((s) => s.e1));

function suggest(e) {
  const ex = exById(e.exId), range = parseRange(e.target);
  const ss = sessions(e.exId, e.rid);
  if (!ss.length) return null;
  const last = ss[ss.length - 1], top = last.kg;
  const atTop = last.sets.filter((s) => (s.kg || 0) === top);
  const minReps = Math.min(...atTop.map((s) => s.reps || 0));
  const unit = ex.seg ? 's' : 'reps';
  if (ex.bw || (top === 0 && !range)) {
    const best = Math.max(...last.sets.map((s) => s.reps || 0));
    return { kg: 0, reps: best + 1, why: `Intenta ${best + 1} ${unit}, una más que la última vez` };
  }
  const need = phase() === 'deficit' ? 3 : 2;
  const lastDel = ss.map((s) => s.deload).lastIndexOf(true);
  const seg = ss.slice(lastDel + 1);
  if (top > 0 && seg.length > need) {
    const before = Math.max(...seg.slice(0, -need).map((s) => s.e1));
    const recent = Math.max(...seg.slice(-need).map((s) => s.e1));
    if (recent <= before) {
      const kg = Math.max(incOf(e), roundTo(top * 0.9, incOf(e)));
      return { kg, reps: range ? range.hi : minReps, deload: true,
        why: phase() === 'deficit' ? `${need} sesiones sin mejorar, normal en déficit. Hoy descarga a ${fmtKg(kg)} kg y vuelve a subir` : `${need} sesiones sin mejorar: hoy descarga a ${fmtKg(kg)} kg y vuelve a subir` };
    }
  }
  // «Te sobraban»: todas las series apuntadas con 3 o más reps en la recámara
  const rated = atTop.filter((s) => s.rir != null);
  const easy = rated.length > 0 && rated.length === atTop.length && rated.every((s) => s.rir >= 3);
  if (range) {
    if (atTop.every((s) => (s.reps || 0) >= range.hi)) {
      const kg = top + incOf(e) * (easy ? 2 : 1);
      return { kg, reps: range.lo, why: easy ? `Hiciste ${range.hi} en todas y te sobraban: sube a ${fmtKg(kg)} kg` : `Hiciste ${range.hi} en todas: toca subir a ${fmtKg(kg)} kg` };
    }
    if (easy) return { kg: top, reps: range.hi, why: `La última vez te sobraban reps. Mismo peso y a por ${range.hi}, hasta quedarte a 1-2 del fallo` };
    const reps = Math.min(range.hi, minReps + 1);
    return { kg: top, reps, why: phase() === 'deficit' ? `Mismo peso, busca ${reps}.` : `Mismo peso, busca ${reps}. Subes al hacer ${range.hi} en todas` };
  }
  return { kg: top, reps: minReps + 1, why: `Mismo peso, intenta una rep más (${minReps + 1})` };
}

function prRecord(exId, kg, reps, a, self) {
  let any = false, mk = 0, mkAt = 0, me = 0, meTxt = '', mr = 0;
  const consider = (x, at) => {
    any = true;
    if (x.kg > mk) { mk = x.kg; mkAt = at; }
    const e = e1rm(x.kg, x.reps); if (e > me) { me = e; meTxt = `${fmtKg(x.kg)} × ${x.reps}`; }
    if (!x.kg && x.reps > mr) mr = x.reps;
  };
  G().workouts.forEach((w) => w.exercises.forEach((e) => { if (e.exId === exId) e.sets.forEach((s) => consider(s, w.start)); }));
  if (!any) return null; // primera vez: no hay con qué comparar
  if (a) a.exercises.forEach((e) => { if (e.exId === exId) e.sets.forEach((x) => { if (x.done && x !== self) consider({ kg: num(x.kg) || 0, reps: num(x.reps) || 0 }, Date.now()); }); });
  if (kg > 0 && kg > mk) return { type: 'peso', old: mk, oldAt: mkAt };
  if (kg > 0 && e1rm(kg, reps) > me + 0.05) return { type: '1rm', oldTxt: meTxt };
  if (!kg && !mk && reps > mr) return { type: 'reps', old: mr };
  return null;
}
function prText(pr, kg, reps, ex) {
  if (pr === 'peso') return `récord de peso en ${short(ex).toLowerCase()}: ${fmtKg(kg)} kg`;
  if (pr === '1rm') return `máx. estimado en ${short(ex).toLowerCase()}: ${fmtKg(kg)} × ${reps}`;
  return `récord en ${short(ex).toLowerCase()}: ${reps} ${ex.seg ? 's' : 'reps'}`;
}

// Previsión: recta de mínimos cuadrados sobre el 1RM estimado de las últimas 10 semanas.
function forecast(exId) {
  const ex = exById(exId);
  if (ex.bw) return null;
  const ss = sessions(exId).filter((s) => s.e1 > 0 && s.start > Date.now() - 70 * 864e5);
  if (ss.length < 3) return null;
  const t0 = ss[0].start, xs = ss.map((s) => (s.start - t0) / 864e5), ys = ss.map((s) => s.e1);
  const n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
  const sxx = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  if (sxx < 1) return null;
  // kg por día; como mucho 2,5 kg por semana, para que un récord suelto no dispare la previsión
  const slope = Math.min(2.5 / 7, xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / sxx);
  const cur = Math.max(...ys.slice(-2));
  if (slope <= 0.01) return { flat: true, cur };
  let target = Math.ceil((cur + 0.5) / 5) * 5;
  if (target - cur < 2) target += 5;
  const days = (target - cur) / slope;
  if (days > 300) return { flat: true, cur };
  return { cur, target, date: Date.now() + days * 864e5, slope, perWeek: slope * 7 };
}
function mainForecast() {
  const counts = {};
  G().workouts.forEach((w) => w.exercises.forEach((e) => (counts[e.exId] = (counts[e.exId] || 0) + 1)));
  const ids = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || (exById(b).bar - exById(a).bar));
  for (const id of ids) { const f = forecast(id); if (f && !f.flat) return { id, f }; }
  return null;
}

/* ---------- Recuperación y rangos ---------- */

function loadOf(m, at = Date.now()) {
  let f = 0;
  const add = (exId, n, t) => {
    const ex = exById(exId), w = ex.prim.includes(m) ? 1 : ex.sec.includes(m) ? 0.5 : 0;
    const h = (at - t) / 36e5;
    if (w && h >= 0 && h < 72) f += n * w * (1 - h / 72);
  };
  G().workouts.forEach((w) => w.exercises.forEach((e) => add(e.exId, e.sets.length, w.end || w.start)));
  if (G().active) G().active.exercises.forEach((e) => add(e.exId, e.sets.filter((s) => s.done).length, Math.min(at, Date.now())));
  return f;
}
function recState(m) {
  const f = loadOf(m);
  const trained = G().workouts.some((w) => w.start > Date.now() - 14 * 864e5 && w.exercises.some((e) => { const ex = exById(e.exId); return ex.prim.includes(m) || ex.sec.includes(m); }));
  const st = f >= 4.5 ? 'cargado' : f >= 1.5 ? 'medias' : trained || f > 0 ? 'listo' : 'nada';
  let ready = null;
  if (f >= 1.5) for (let h = 3; h <= 72; h += 3) if (loadOf(m, Date.now() + h * 36e5) < 1.5) { ready = Date.now() + h * 36e5; break; }
  return { f, st, ready };
}
const ST = {
  listo: ['#e8ff6b', 'Listo'], medias: ['#e8c35a', 'A medias'], cargado: ['#e0524a', 'Cargado'], nada: ['#3a3d33', 'Sin entrenar'],
};
function rankOf(m) {
  const bw = bodyW();
  if (!bw || !STD[m]) return null;
  let best = null;
  STD[m].forEach(([id, t, isBw]) => {
    const sets = G().workouts.flatMap((w) => w.exercises.filter((e) => e.exId === id).flatMap((e) => e.sets));
    if (!sets.length) return;
    const e = Math.max(...sets.map((s) => e1rm((isBw ? bw : 0) + (s.kg || 0), s.reps)));
    if (!e) return;
    const lvl = t.filter((x) => e / bw >= x).length;
    const next = lvl < 3 ? Math.ceil((t[lvl] * bw - e) / 2.5) * 2.5 : 0;
    if (!best || lvl > best.lvl || (lvl === best.lvl && next < best.next)) best = { lvl, next, id, e };
  });
  return best;
}
const SHAPES = {
  front: {
    mirror: {
      delt_ant: 'M44,50 C34,50 27,57 27,68 C27,74 30,78 32,80 C34,70 38,62 47,58 Z',
      delt_lat: 'M37,52 C31,55 27,61 27,68 C27,74 30,78 32,80 C32.5,72 34,64 38.5,57.5 Z',
      pecho: 'M48,56 C54,53 59,54 59,56 L59,76 C53,79 44,78 38,74 C37,66 41,59 48,56 Z',
      biceps: 'M30,82 C27,90 27,100 29,108 C33,110 37,108 38,100 C38,92 36,85 33,80 Z',
      antebrazo: 'M28,112 C25,122 24,134 25,146 C28,148 31,148 33,146 C35,134 37,122 37,111 Z',
      oblicuos: 'M40,80 C39,92 41,108 46,122 L50,124 L50,80 Z',
      cuadriceps: 'M42,136 C38,150 37,170 40,190 C44,196 52,196 55,190 C57,172 57,152 56,140 C52,134 46,132 42,136 Z',
      aductores: 'M57,142 C58.5,152 59,162 59,176 L59,140 Z',
      gemelo: 'M42,204 C40,218 41,236 44,248 L52,248 C54,236 54,218 52,204 Z',
    },
    center: { abdomen: 'M51,80 L69,80 L68,124 C64,128 56,128 52,124 Z' },
  },
  back: {
    mirror: {
      trapecio: 'M60,40 L48,46 C44,50 42,54 44,58 L60,72 Z',
      delt_post: 'M44,50 C34,50 27,57 27,68 C27,74 30,78 32,80 C34,70 38,62 47,58 Z',
      delt_lat: 'M37,52 C31,55 27,61 27,68 C27,74 30,78 32,80 C32.5,72 34,64 38.5,57.5 Z',
      dorsal: 'M45,62 C40,74 40,90 46,104 L58,98 L58,76 Z',
      triceps: 'M30,82 C27,90 27,100 29,108 C33,110 37,108 38,100 C38,92 36,85 33,80 Z',
      antebrazo: 'M28,112 C25,122 24,134 25,146 C28,148 31,148 33,146 C35,134 37,122 37,111 Z',
      gluteo: 'M43,126 C40,140 46,150 58,148 L59,128 C54,124 47,122 43,126 Z',
      isquios: 'M42,154 C39,168 40,184 44,196 C48,198 54,198 56,194 C57,180 57,166 56,154 Z',
      gemelo: 'M41,202 C38,214 40,228 45,236 C49,238 53,236 54,230 C55,220 54,208 52,202 Z',
    },
    center: { lumbar: 'M52,100 L68,100 L68,122 L52,122 Z' },
  },
};
function muscleInfo() {
  const info = {};
  Object.keys(MUSCLES).forEach((m) => { const r = recState(m), k = rankOf(m); info[m] = { ...r, rank: k, fill: ST[r.st][0], stroke: null }; });
  return info;
}
function bodySVG(side, info, w = 120, h = 260, tap = true) {
  const S = SHAPES[side];
  const paint = (m, d) => {
    const i = info[m];
    return `<path d="${d}" fill="${i.fill}" fill-opacity="${i.st === 'nada' ? 1 : 0.86}"${i.stroke ? ` stroke="${i.stroke}" stroke-width="1.6"` : ''}${tap ? ` data-g="musc" data-m="${m}"` : ''}><title>${MUSCLES[m]}</title></path>`;
  };
  const half = Object.entries(S.mirror).map(([m, d]) => paint(m, d)).join('') + '<g fill="#2a2c25"><ellipse cx="26" cy="154" rx="4" ry="6"/><ellipse cx="47" cy="254" rx="7" ry="3.5"/></g>';
  const abs = side === 'front' ? '<g stroke="#121310" stroke-width="1.2" pointer-events="none"><line x1="52" y1="94" x2="68" y2="94"/><line x1="52" y1="108" x2="68" y2="108"/><line x1="60" y1="80" x2="60" y2="126"/></g>' : '';
  return `<svg class="body" viewBox="0 0 120 260" width="${w}" height="${h}" role="img" aria-label="Cuerpo ${side === 'front' ? 'de frente' : 'de espaldas'}">
    <g fill="#2a2c25"><ellipse cx="60" cy="22" rx="11" ry="13"/><path d="M54,34 L66,34 L67,44 L53,44 Z"/></g>
    ${half}<g transform="translate(120 0) scale(-1 1)">${half}</g>
    ${Object.entries(S.center).map(([m, d]) => paint(m, d)).join('')}${abs}</svg>`;
}

/* ---------- Entreno: crear y elegir serie ---------- */

function newExEntry(exId, opt = {}) {
  const e = { exId, rid: opt.rid || null, target: opt.reps || '', rest: Number(opt.rest) || 120, sets: [] };
  if (opt.note) e.note = String(opt.note);
  if (num(opt.inc)) e.inc = num(opt.inc);
  if (opt.plates) e.plates = true;
  if (opt.ss) e.ss = true;
  const startKg = num(opt.kg);
  const ss = sessions(exId, e.rid);
  const prev = ss.length ? ss[ss.length - 1].sets : [];
  let sug = suggest(e);
  // Peso de partida de la rutina: manda hasta la primera vez que se hace el ejercicio con ella desde que se puso
  const range0 = parseRange(e.target);
  if (startKg != null && e.rid && !ss.some((x) => x.w.routineId === e.rid && x.start > (opt.since || 0))) {
    const reps = range0 ? range0.hi : 8;
    sug = { kg: startKg, reps, why: `Peso de partida: ${fmtKg(startKg)} kg. Busca ${reps}; si te sobran, sube la próxima vez.` };
  }
  e.sug = sug;
  if (sug && sug.deload) e.deload = true;
  const n = Math.max(1, Number(opt.sets) || prev.length || 3);
  const range = parseRange(e.target);
  for (let j = 0; j < n; j++) {
    const p = prev[j] || prev[prev.length - 1];
    e.sets.push({ kg: '', reps: '', done: false,
      pkg: sug ? String(sug.kg) : p ? String(p.kg) : startKg != null ? String(startKg) : '',
      preps: sug ? String(sug.reps) : p ? String(p.reps) : range ? String(range.hi) : '' });
  }
  return e;
}
function startWorkout(r) {
  hideUndo();
  const g = G();
  if (g.active) { toast('Ya tienes un entreno en marcha'); show('gym'); return; }
  const a = { id: uid(), start: Date.now(), name: r ? r.name : 'Entreno libre', routineId: r ? r.id : null, exercises: [], restEnd: 0, view: 'focus', cur: null };
  if (r) r.items.forEach((it) => a.exercises.push(newExEntry(it.exId, { rid: r.id, sets: it.sets, reps: it.reps, rest: it.rest, kg: it.kg, note: it.note, inc: it.inc, plates: it.plates, ss: it.ss, since: it.kgSince ?? r.kgSince })));
  g.active = a; save();
  show('gym');
  if (!a.exercises.length) openPicker((id) => { a.exercises.push(newExEntry(id)); save(); renderGym(); });
}
function firstOpen(a, from = 0) {
  const n = a.exercises.length;
  for (let k = 0; k < n; k++) {
    const i = (from + k) % n, j = a.exercises[i].sets.findIndex((s) => !s.done);
    if (j >= 0) return { i, j };
  }
  return null;
}
// Superserie: de A se pasa a B sin descanso; tras B se vuelve a A con el descanso de B
function nextAfter(a, c) {
  const e = a.exercises[c.i], nx = a.exercises[c.i + 1], pv = a.exercises[c.i - 1];
  if (e.ss && nx) { const j = nx.sets.findIndex((s) => !s.done); if (j >= 0) return { next: { i: c.i + 1, j }, rest: 0 }; }
  if (pv && pv.ss) { const j = pv.sets.findIndex((s) => !s.done); if (j >= 0) return { next: { i: c.i - 1, j }, rest: e.rest }; }
  return { next: firstOpen(a, c.i), rest: e.rest };
}
const ssMate = (a, i) => (a.exercises[i].ss ? a.exercises[i + 1] : a.exercises[i - 1] && a.exercises[i - 1].ss ? a.exercises[i - 1] : null);
function curSet(a) {
  const c = a.cur, s = c && a.exercises[c.i] && a.exercises[c.i].sets[c.j];
  if (!s || s.done) a.cur = firstOpen(a, c ? c.i : 0);
  return a.cur;
}
const valKg = (s) => num(s.kg) ?? num(s.pkg) ?? 0;
const valReps = (s) => num(s.reps) ?? num(s.preps) ?? 0;

/* ---------- Modo serie (pantalla completa) ---------- */

function renderFocus() {
  const a = G().active, box = $('#focus');
  const on = !!a && a.view !== 'list' && !$('#view-gym').hidden;
  const had = box.contains(document.activeElement);
  box.hidden = !on;
  document.body.classList.toggle('focusing', on);
  setBehind(on);
  if (!on) return;
  const c = curSet(a);
  if (a.restEnd) box.innerHTML = restHTML(a);
  else if (!c) box.innerHTML = doneHTML(a);
  else box.innerHTML = setHTML(a, c);
  box.className = a.restEnd ? (a.restEnd <= Date.now() ? 'f-rest over' : 'f-rest') : c ? 'f-set' : 'f-done';
  document.body.classList.toggle('focus-set', !a.restEnd && !!c);
  tick();
  // Tras repintar, el foco del teclado vuelve al botón principal en vez de perderse
  if (had) (box.querySelector('.btn-hecha') || box).focus({ preventScroll: true });
}
// Mientras la serie ocupa la pantalla, lo de detrás no se alcanza con el teclado ni el lector
function setBehind(on) { document.querySelectorAll('main.view, .tabs').forEach((el) => { el.inert = on; }); }

function setHTML(a, c) {
  const e = a.exercises[c.i], s = e.sets[c.j], ex = exById(e.exId);
  const range = parseRange(e.target);
  const marks = e.sets.map((x, j) => `<i class="${x.done ? 'd' : j === c.j ? 'c' : ''}"></i>`).join('');
  const ss = sessions(e.exId, e.rid), last = ss[ss.length - 1];
  const kg = valKg(s);
  let delta = num(s.pkg) ? '' : 'Primera vez: elige un peso cómodo';
  if (last && !ex.bw) {
    const d = kg - last.kg;
    delta = d > 0 ? `+${fmtKg(d)} kg desde ${relDay(last.start)}` : d < 0 ? `${fmtKg(d)} kg desde ${relDay(last.start)}` : `Mismo peso que ${relDay(last.start)}`;
  } else if (last) delta = `Última vez: ${last.reps} ${ex.seg ? 's' : 'reps'}`;
  const unit = ex.seg ? 's' : 'reps';
  return `
    <header class="f-top">
      <div><h2>${esc(ex.name)}</h2><small>Serie ${c.j + 1} de ${e.sets.length}${range ? ` · objetivo ${range.lo}${range.hi !== range.lo ? '–' + range.hi : ''}` : ''}</small></div>
      <div class="marks" aria-hidden="true">${marks}</div>
    </header>
    ${e.sug ? `<p class="f-coach${e.sug.deload ? ' deload' : ''}">${esc(e.sug.why)}</p>` : ''}
    ${ssMate(a, c.i) ? `<p class="f-ss">${e.ss ? `Superserie → luego ${esc(exById(ssMate(a, c.i).exId).name.toLowerCase())}, sin descanso` : `Superserie → después descansas y vuelves a ${esc(exById(ssMate(a, c.i).exId).name.toLowerCase())}`}</p>` : ''}
    ${e.note ? `<p class="f-note">${esc(e.note)}</p>` : ''}
    ${ex.bw ? `
      <div class="f-weight"><button class="pm" data-g="r-" aria-label="Una menos">−</button>
        <div class="f-num" id="f-kg"><span class="n" id="f-repv">${valReps(s)}</span><span class="u">${unit}</span></div>
        <button class="pm" data-g="r+" aria-label="Una más">+</button></div>` : `
      <div class="f-weight"><button class="pm" data-g="kg-" aria-label="Quitar ${fmtKg(incOf(e))} kg">−</button>
        <div class="f-num" id="f-kg" title="Desliza arriba o abajo para cambiar el peso"><span class="n" id="f-kgv">${fmtKg(kg)}</span><span class="u">kg${ex.db ? ' cada una' : ''}</span></div>
        <button class="pm" data-g="kg+" aria-label="Añadir ${fmtKg(incOf(e))} kg">+</button></div>
      <div class="f-reps"><button class="pm sm" data-g="r-" aria-label="Una rep menos">−</button><span class="n" id="f-repv">× ${valReps(s)}</span><button class="pm sm" data-g="r+" aria-label="Una rep más">+</button></div>`}
    <p class="f-delta" id="f-delta">${esc(delta)}</p>
    <div id="f-extra">${extraHTML(e, kg)}</div>
    <footer class="f-foot">
      <div class="f-links"><span class="f-l2"><button class="link" data-g="list">Lista</button><button class="link" data-g="swap" data-i="${c.i}">Cambiar</button>${ex.tips && ex.tips.length ? `<button class="link" data-g="tips" data-ex="${e.exId}">Técnica</button>` : ''}</span></div>
      <button class="btn-hecha" data-g="done">Hecha</button>
    </footer>`;
}
// Calentamiento: solo en la primera serie del primer ejercicio que trabaja ese músculo hoy
function warmupFor(e, kg) {
  const a = G().active, ex = exById(e.exId);
  if (!a || ex.bw || !(kg >= 20) || e.sets.some((s) => s.done)) return null;
  const i = a.exercises.indexOf(e);
  if (a.exercises.slice(0, i).some((o) => o.sets.some((s) => s.done) && exById(o.exId).prim.some((m) => ex.prim.includes(m)))) return null;
  const inc = incOf(e), w1 = roundTo(kg * 0.5, inc), w2 = roundTo(kg * 0.75, inc);
  return [[w1, 10], [w2, 4]].filter(([w], k, arr) => w > 0 && w < kg && (k === 0 || w !== arr[0][0]));
}
// Las últimas veces que hiciste este ejercicio (primero las de esta rutina)
function historyHTML(e) {
  const ex = exById(e.exId), ss = sessions(e.exId, e.rid).slice(-3).reverse();
  if (!ss.length) return '';
  return `<div class="f-hist"><p>Las últimas veces</p>${ss.map((s) => `<div><span>${relDay(s.start)}</span><b>${ex.bw ? s.sets.map((x) => x.reps).join(' · ') : (() => { const kgs = [...new Set(s.sets.map((x) => x.kg))]; return kgs.length === 1 ? `${fmtKg(kgs[0])} × ${s.sets.map((x) => x.reps).join(' · ')}` : s.sets.map((x) => `${fmtKg(x.kg)}×${x.reps}`).join(' · '); })()}</b></div>`).join('')}</div>`;
}
function extraHTML(e, kg) {
  const ex = exById(e.exId);
  if (ex.bw) return historyHTML(e);
  let h = '';
  const wu = e.sets[0] && !e.sets[0].done && G().active && G().active.cur && G().active.exercises[G().active.cur.i] === e && G().active.cur.j === 0 ? warmupFor(e, kg) : null;
  if (wu && wu.length) h += `<p class="f-warm">Calienta antes: ${wu.map(([w, r]) => `<b>${fmtKg(w)} × ${r}</b>`).join(' · ')}</p>`;
  if (e.plates && kg > 0) { const pl = platesFor(kg, 0); h += `<div class="f-bar">${pl && pl.plates.length ? barSVG(pl.plates) : ''}<p>Discos por lado: ${pl && pl.plates.length ? pl.plates.map(fmtKg).join(' + ') : '—'}${pl && pl.rest ? ` · sobran ${fmtKg(pl.rest)} kg` : ''}</p></div>`; }
  else if (ex.bar) { const pl = platesFor(kg); h += `<div class="f-bar">${pl && pl.plates.length ? barSVG(pl.plates) : ''}<p>${plateText(pl)}</p></div>`; }
  else if (ex.db && kg) h += `<p class="f-plain">Dos mancuernas de ${fmtKg(kg)} kg</p>`;
  const best = bestE1(e.exId), fc = forecast(e.exId);
  if (best > 0 && kg > 0) {
    const pct = Math.round((kg / best) * 100);
    h += `<div class="rule"><div class="track"><div class="fill" style="width:${Math.min(100, pct)}%"></div>${fc && !fc.flat ? '<div class="goal"></div>' : ''}</div>
      <div class="lab"><span><b>${pct} %</b> de tu mejor marca estimada</span>${fc && !fc.flat ? `<span>${fmtKg(fc.target)} kg el <b>${dateShort(fc.date)}</b></span>` : ''}</div></div>`;
  }
  return h + historyHTML(e);
}
function updateLive(dir) {
  const a = G().active, c = a && a.cur; if (!c) return;
  const e = a.exercises[c.i], s = e.sets[c.j], ex = exById(e.exId);
  const kgEl = $('#f-kgv'), repEl = $('#f-repv');
  if (kgEl && kgEl.textContent !== fmtKg(valKg(s))) { kgEl.textContent = fmtKg(valKg(s)); roll(kgEl, dir); $('#f-extra').innerHTML = extraHTML(e, valKg(s)); }
  if (repEl) { const t = ex.bw ? String(valReps(s)) : `× ${valReps(s)}`; if (repEl.textContent !== t) { repEl.textContent = t; roll(repEl, dir); } }
}
function stepKg(n) {
  const a = G().active, c = a && a.cur; if (!c || !n) return;
  const e = a.exercises[c.i], s = e.sets[c.j], ex = exById(e.exId);
  s.kg = String(Math.max(0, r1(valKg(s) + n * incOf(e)))); save(); updateLive(n > 0 ? 1 : -1);
}
function stepReps(n) {
  const a = G().active, c = a && a.cur; if (!c) return;
  const s = a.exercises[c.i].sets[c.j];
  s.reps = String(Math.max(1, valReps(s) + n)); save(); updateLive(n > 0 ? 1 : -1);
}

function restHTML(a) {
  const left = (a.restEnd - Date.now()) / 1000, total = a.restTotal || 120;
  const l = a.lastDone && a.exercises[a.lastDone.i] && a.exercises[a.lastDone.i].sets[a.lastDone.j];
  const lex = l && exById(a.exercises[a.lastDone.i].exId);
  const c = curSet(a), ne = c && a.exercises[c.i], ns = c && ne.sets[c.j], nex = ne && exById(ne.exId);
  let chips = '';
  if (l) {
    const prop = num(l.preps) || num(l.reps), r = parseRange(a.exercises[a.lastDone.i].target);
    let lo = r ? r.lo - 1 : prop - 2, hi = r ? r.hi : prop + 2;
    lo = Math.max(1, Math.min(lo, num(l.reps) - 1)); hi = Math.max(hi, num(l.reps) + 1);
    if (hi - lo > 5) lo = hi - 5;
    const vals = []; for (let v = lo; v <= hi; v++) vals.push(v);
    chips = `<div class="did"><p>¿Cuántas ${lex.seg ? 's' : 'reps'}? ${prop ? `Tocaban ${prop}.` : ''}</p>
      <div class="chips">${vals.map((v) => `<button data-g="did" data-v="${v}" class="${String(v) === l.reps ? 'on' : ''}" aria-pressed="${String(v) === l.reps}">${v}</button>`).join('')}</div>
      <p class="did2">¿Cuántas más podías hacer? <span>Opcional</span></p>
      <div class="chips rir">${[[0, '0'], [1, '1'], [2, '2'], [3, '3+']].map(([v, t]) => `<button data-g="rir" data-v="${v}" class="${num(l.rir) === v ? 'on' : ''}" aria-pressed="${num(l.rir) === v}" aria-label="${v === 3 ? '3 o más' : v} en la recámara">${t}</button>`).join('')}</div></div>`;
  }
  const next = c ? `<div class="next"><span>${ne === a.exercises[a.lastDone?.i] ? `Siguiente · serie ${c.j + 1}` : `Siguiente · ${esc(nex.name)}`}</span><b>${nex.bw ? `${valReps(ns)} ${nex.seg ? 's' : 'reps'}` : `${fmtKg(valKg(ns))} kg × ${valReps(ns)}`}</b></div>` : '<div class="next"><span>Era la última serie</span><b>Entreno completo</b></div>';
  const elapsed = Math.max(0, total - Math.max(0, left));
  return `
    <div class="level" style="animation-duration:${total}s;animation-delay:-${elapsed.toFixed(2)}s"></div>
    <div class="r-c"><small id="f-rl">${left > 0 ? 'Descanso' : c ? `A por la serie ${c.j + 1}` : 'Descanso hecho'}</small><div class="n" id="f-rt" role="timer">${clock(Math.ceil(Math.max(0, left)))}</div><small id="f-over"></small></div>
    ${chips}${next}
    <div class="ctr">
      <button class="ghost" data-g="rest-15" aria-label="Quitar 15 segundos">−15 s</button>
      <button class="ghost" data-g="rest+15" aria-label="Añadir 15 segundos">+15 s</button>
      <button class="ghost go" data-g="go">${c ? 'Saltar' : 'Seguir'}</button>
    </div>`;
}
function doneHTML(a) {
  const sets = a.exercises.reduce((t, e) => t + e.sets.filter((s) => s.done).length, 0);
  const vol = a.exercises.reduce((t, e) => t + e.sets.filter((s) => s.done).reduce((x, s) => x + (num(s.kg) || 0) * (num(s.reps) || 0), 0), 0);
  const prs = a.exercises.reduce((t, e) => t + e.sets.filter((s) => s.pr).length, 0);
  return `
    <div class="d-c"><small>${esc(a.name)} · <span id="f-clock"></span></small><h2>Todo hecho</h2>
      <div class="d-stats"><div><b class="n">${sets}</b><small>series</small></div><div><b class="n">${fmtInt(vol)}</b><small>kg movidos</small></div><div><b class="n">${prs}</b><small>${prs === 1 ? 'récord' : 'récords'}</small></div></div></div>
    <footer class="f-foot">
      <div class="f-links"><button class="link" data-g="list">☰ Lista</button><button class="link" data-g="add-ex">+ Añadir ejercicio</button></div>
      <button class="btn-hecha" data-g="finish">Terminar entreno</button>
    </footer>`;
}

// Las series siguientes siguen el peso que acabas de levantar (si no has escrito otro); las reps propuestas se mantienen.
function carryOn(e, j, kg, reps) {
  e.sets.slice(j + 1).forEach((n) => {
    if (n.done) return;
    if (n.kg === '' || n.kg == null) n.pkg = String(kg);
    if (!n.preps) n.preps = String(reps);
  });
}
function doneSet() {
  const a = G().active, c = curSet(a); if (!c) return;
  const e = a.exercises[c.i], s = e.sets[c.j], ex = exById(e.exId);
  unlockAudio(); keepAwake(true);
  const kg = ex.bw ? 0 : valKg(s), reps = valReps(s);
  if (!(reps > 0)) { toast(ex.seg ? 'Pon los segundos con − y +' : 'Pon las reps con − y +'); return; }
  const btn = $('.btn-hecha');
  if (btn && btn.animate && !reduceMotion()) btn.animate([{ transform: 'scale(.97)' }, { transform: 'none' }], { duration: 160, easing: EASE });
  Object.assign(s, { kg: String(kg), reps: String(reps), done: true });
  carryOn(e, c.j, kg, reps);
  const rec = prRecord(e.exId, kg, reps, a, s);
  s.pr = rec ? rec.type : null;
  a.lastDone = { i: c.i, j: c.j };
  const { next, rest } = nextAfter(a, c);
  a.cur = next;
  a.restTotal = rest; a.restAlerted = false;
  a.restEnd = next && rest ? Date.now() + rest * 1000 : 0;
  save(); renderFocus(); showUndo();
  if (rec) showPR(e, kg, reps, rec);
}
function undoLast() {
  const a = G().active, l = a && a.lastDone; if (!l) return;
  const s = a.exercises[l.i] && a.exercises[l.i].sets[l.j]; if (!s) return;
  s.done = false; s.pr = null; a.cur = { ...l }; a.restEnd = 0; a.lastDone = null;
  save(); hidePR(); hideUndo(); renderGym();
}
let undoT;
function showUndo() { offerUndo('Serie guardada', undoLast); }
function hideUndo() { $('#undo').hidden = true; }

function moveEx(d) {
  const a = G().active, c = curSet(a); if (!a || !a.exercises.length) return;
  const n = a.exercises.length, i = ((c ? c.i : 0) + d + n) % n;
  const j = a.exercises[i].sets.findIndex((s) => !s.done);
  if (j < 0) { toast('Ese ejercicio ya está hecho'); return; }
  a.cur = { i, j }; save(); renderFocus();
  const box = $('#focus');
  if (box.animate && !reduceMotion()) box.animate([{ transform: `translateX(${d * 30}px)`, opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: EASE });
}
// Máquina ocupada: cambia las series que faltan por otro ejercicio del mismo músculo
function swapEx(i) {
  const a = G().active, e = a && a.exercises[i]; if (!e) return;
  const ex = exById(e.exId);
  openPicker((id) => {
    if (id === e.exId) return;
    const done = e.sets.filter((s) => s.done), left = e.sets.length - done.length;
    const ne = newExEntry(id, { rid: e.rid, sets: left || e.sets.length, reps: e.target, rest: e.rest });
    if (e.ss) ne.ss = true;
    if (!done.length) a.exercises.splice(i, 1, ne);
    else { e.sets = done; ne.ss = e.ss; e.ss = false; a.exercises.splice(i + 1, 0, ne); }
    a.cur = { i: done.length ? i + 1 : i, j: 0 };
    save(); renderGym();
    toast(`Cambiado a ${exById(id).name.toLowerCase()}`);
  }, ex.prim[0], 'Cambiar ejercicio');
}
function toList() { const a = G().active; a.view = 'list'; save(); renderGym(); }
function toFocus(i, j) { const a = G().active; a.view = 'focus'; if (i != null) a.cur = { i, j }; save(); renderGym(); }

// Gestos: deslizar a los lados cambia de ejercicio, hacia abajo abre la lista; arrastrar el número cambia el peso.
let sw = null;
$('#focus').addEventListener('pointerdown', (ev) => {
  if (!$('#focus').classList.contains('f-set') || ev.target.closest('button')) return;
  const num = ev.target.closest('#f-kg');
  sw = { x: ev.clientX, y: ev.clientY, num: !!num, acc: 0, moved: false };
  if (num) num.setPointerCapture(ev.pointerId);
});
$('#focus').addEventListener('pointermove', (ev) => {
  if (!sw || !sw.num) return;
  const steps = Math.trunc((sw.y - ev.clientY) / 24);
  if (steps !== sw.acc) {
    const a = G().active, ex = exById(a.exercises[a.cur.i].exId);
    if (ex.bw) stepReps(steps - sw.acc); else stepKg(steps - sw.acc);
    sw.acc = steps; sw.moved = true;
  }
});
$('#focus').addEventListener('pointerup', (ev) => {
  if (!sw) return;
  const dx = ev.clientX - sw.x, dy = ev.clientY - sw.y;
  if (!sw.num) {
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) moveEx(dx < 0 ? 1 : -1);
    else if (dy > 90 && dy > Math.abs(dx) * 1.5) toList();
  }
  sw = null;
});
$('#focus').addEventListener('pointercancel', () => (sw = null));

// Terminar o descartar: un toque y 5 s para deshacer
function discardWorkout() {
  const g = G(), was = g.active; if (!was) return;
  g.active = null; save(); keepAwake(false); hidePR(); renderGym();
  offerUndo('Entreno descartado', () => { G().active = was; save(); keepAwake(true); renderGym(); });
}

/* ---------- Récord ---------- */

let prData = null, prT = null;
function showPR(e, kg, reps, rec) {
  const ex = exById(e.exId), o = $('#prfx');
  const title = { peso: 'Récord de peso', '1rm': 'Máx. estimado', reps: 'Récord de reps' }[rec.type];
  const big = rec.type === 'reps' ? `${reps}<span> ${ex.seg ? 's' : 'reps'}</span>` : `${fmtKg(kg)}<span> kg</span>`;
  const old = rec.type === 'peso' ? `antes <s>${fmtKg(rec.old)} kg</s>` : rec.type === '1rm' ? `${fmtKg(kg)} × ${reps} · antes <s>${esc(rec.oldTxt)}</s>` : `antes <s>${rec.old}</s>`;
  const gain = rec.type === 'peso' && rec.oldAt ? ` · +${fmtKg(kg - rec.old)} kg desde ${relDay(rec.oldAt)}` : '';
  const pl = ex.bar ? platesFor(kg) : null;
  prData = { ex, kg, reps, title, big: rec.type === 'reps' ? String(reps) : fmtKg(kg), unit: rec.type === 'reps' ? (ex.seg ? 's' : 'reps') : 'kg' };
  o.innerHTML = `<canvas class="conf" aria-hidden="true"></canvas>
    <div class="pr-c"><small>${title}</small><div class="n">${big}</div><div class="old">${old}</div></div>
    ${pl && pl.plates.length ? `<div class="pr-bar">${barSVG(pl.plates, 300, 90, true)}</div>` : ''}
    <p class="who">${esc(ex.name)}${gain}</p>
    <div class="pr-foot"><button class="pr-share" data-g="pr-share">Compartir</button><button class="pr-cont" data-g="pr-close">Seguir entrenando</button></div>`;
  o.hidden = false;
  if (!reduceMotion() && o.animate) {
    o.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: EASE });
    $('.pr-c .n', o).animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: SPRING, delay: 80 });
    o.querySelectorAll('.pl').forEach((p, k) => p.animate([{ transform: 'translateY(-140px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: SPRING, delay: 250 + (k % 6) * 70, fill: 'backwards' }));
    confetti($('.conf', o));
  }
  clearTimeout(prT); if (!reduceMotion()) prT = setTimeout(hidePR, 8000);
  o.addEventListener('pointerdown', () => clearTimeout(prT), { once: true });
}
function hidePR() {
  const o = $('#prfx'); clearTimeout(prT);
  if (o.hidden) return;
  if (reduceMotion() || !o.animate) { o.hidden = true; return; }
  o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: EASE }).onfinish = () => { o.hidden = true; };
}
function confetti(cv) {
  if (!cv) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  const x = cv.getContext('2d'); x.scale(dpr, dpr);
  const cols = ['#1a1c0c', '#3f7fe0', '#d94a3a', '#f1efe7', '#3fae5a'];
  const ps = Array.from({ length: 80 }, (_, i) => ({ x: W / 2 + (Math.random() - 0.5) * 60, y: H * 0.3, vx: (Math.random() - 0.5) * 9, vy: -Math.random() * 11 - 3, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: cols[i % cols.length], w: 6 + Math.random() * 5 }));
  const t0 = performance.now();
  const frame = (t) => {
    const k = (t - t0) / 1300;
    x.clearRect(0, 0, W, H);
    if (k >= 1 || !cv.isConnected) return;
    ps.forEach((p) => { p.vy += 0.32; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.globalAlpha = 1 - k * k; x.fillStyle = p.c; x.fillRect(-p.w / 2, -2, p.w, 4); x.restore(); });
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/* ---------- Tarjeta para historias ---------- */

async function storyPNG(d) {
  try { await document.fonts.load('900 100px Archivo'); } catch (e) {}
  const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const font = (w, s, narrow) => { x.font = `${w} ${s}px Archivo, -apple-system, sans-serif`; if ('fontStretch' in x) x.fontStretch = narrow ? 'extra-condensed' : 'normal'; };
  const fit = (t, w, s, narrow, max) => { let z = s; font(w, z, narrow); while (x.measureText(t).width > max && z > 20) { z -= 6; font(w, z, narrow); } };
  x.fillStyle = '#121310'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#9a988e'; font(500, 44); x.fillText(d.date, 90, 170);
  x.fillStyle = '#f1efe7'; fit(d.name, 900, 210, true, 900); x.fillText(d.name, 84, 380);
  if (d.plates && d.plates.length) {
    const cy = 700, k = 3.2;
    x.fillStyle = '#8d8f86'; x.fillRect(80, cy - 7, 920, 14);
    const side = (x0, dir) => {
      let px = x0; x.fillRect(dir > 0 ? px - 14 : px, cy - 30, 14, 60); px += dir * 20;
      d.plates.forEach((p) => { const [, col, h0, w0] = PLATES.find((q) => q[0] === p); const h = h0 * k, w = w0 * k;
        x.fillStyle = col; x.beginPath(); (x.roundRect ? x.roundRect(dir > 0 ? px : px - w, cy - h / 2, w, h, 8) : x.rect(dir > 0 ? px : px - w, cy - h / 2, w, h)); x.fill(); px += dir * (w + 6); });
      x.fillStyle = '#8d8f86';
    };
    side(W * 0.3, -1); side(W * 0.7, 1);
  }
  x.fillStyle = '#9a988e'; font(500, 50); x.fillText(d.label, 90, 1230);
  x.fillStyle = '#e8ff6b'; fit(d.value, 900, 380, true, 720); x.fillText(d.value, 80, 1560);
  const vw = x.measureText(d.value).width;
  x.fillStyle = '#f1efe7'; font(800, 84); x.fillText(d.unit, 80 + vw + 24, 1560);
  x.fillStyle = '#2c2e28'; x.fillRect(90, 1640, 900, 3);
  d.stats.forEach(([v, l], k) => { const sx = 90 + k * 310; x.fillStyle = '#f1efe7'; fit(v, 900, 120, true, 280); x.fillText(v, sx, 1770); x.fillStyle = '#9a988e'; font(500, 38); x.fillText(l, sx, 1825); });
  x.fillStyle = '#9a988e'; font(500, 34); x.fillText(d.foot || '', 90, 1885);
  x.textAlign = 'right'; x.fillStyle = '#f1efe7'; font(700, 40); x.fillText('Macros', 990, 1885);
  return new Promise((r) => c.toBlob(r, 'image/png'));
}
async function shareBlob(blob, name) {
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  openGSheet('Tu tarjeta');
  $('#gsheet-body').innerHTML = `<img class="story-img" src="${url}" alt="Tarjeta del entreno"><p class="hint" style="text-align:center">Mantén pulsada la imagen para guardarla o compartirla.</p>`;
}
function liveStats(a) {
  const sets = a.exercises.flatMap((e) => e.sets.filter((s) => s.done));
  return [[String(Math.max(1, Math.round((Date.now() - a.start) / 60000))), 'minutos'], [String(sets.length), 'series'], [fmtInt(sets.reduce((t, s) => t + (num(s.kg) || 0) * (num(s.reps) || 0), 0)), 'kg movidos']];
}
function storyFromWorkout(w) {
  let hero = null;
  w.exercises.forEach((e) => e.sets.forEach((s) => {
    const sc = (s.pr ? 1e6 : 0) + (s.kg || 0) * 100 + (s.reps || 0);
    if (!hero || sc > hero.sc) hero = { sc, e, s };
  }));
  const ex = exById(hero.e.exId), prs = w.exercises.reduce((t, e) => t + e.sets.filter((s) => s.pr).length, 0);
  const bw = ex.bw || !hero.s.kg;
  return {
    date: new Date(w.start).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase()),
    name: w.name, plates: ex.bar && !bw ? (platesFor(hero.s.kg) || {}).plates : null,
    label: hero.s.pr ? `Récord en ${short(ex).toLowerCase()}` : `Mejor serie: ${short(ex).toLowerCase()}`,
    value: bw ? String(hero.s.reps) : fmtKg(hero.s.kg), unit: bw ? (ex.seg ? 's' : 'reps') : hero.s.pr ? 'kg' : `kg × ${hero.s.reps}`,
    stats: [[String(Math.max(1, Math.round((w.end - w.start) / 60000))), 'minutos'], [String(setCount(w)), 'series'], [fmtInt(volume(w)), 'kg movidos']],
    foot: prs ? `${prs} ${prs === 1 ? 'récord' : 'récords'} hoy` : '',
  };
}

/* ---------- Terminar ---------- */

function finishWorkout() {
  const g = G(), a = g.active;
  const exercises = a.exercises
    .map((e) => ({ exId: e.exId, deload: !!e.deload, sets: e.sets.filter((s) => s.done).map((s) => ({ kg: num(s.kg) || 0, reps: num(s.reps) || 0, pr: s.pr || null, ...(num(s.rir) != null ? { rir: num(s.rir) } : {}) })) }))
    .filter((e) => e.sets.length);
  if (!exercises.length) { toast('No has marcado ninguna serie. Márcalas o descarta el entreno.'); return; }
  const w = { id: a.id, date: dayKey(new Date(a.start)), start: a.start, end: Date.now(), name: a.name, routineId: a.routineId, exercises };
  const was = a;
  g.workouts.push(w); g.active = null; save(); keepAwake(false); hidePR(); tick();
  renderGym(); openSummary(w);
  offerUndo('Entreno terminado', () => {
    const gg = G(); gg.workouts = gg.workouts.filter((x) => x.id !== w.id); gg.active = was; save(); keepAwake(true);
    closeSheet($('#gsheet')); editing = null; renderGym();
  });
}
function countUp(root) {
  root.querySelectorAll('[data-count]').forEach((el) => {
    const to = Number(el.dataset.count), t0 = performance.now(), fmt = el.dataset.fmt === 'dur' ? (v) => fmtDur(v * 60000) : fmtInt;
    if (reduceMotion()) { el.textContent = fmt(to); return; }
    const f = (t) => { const k = Math.min(1, (t - t0) / 700), e = 1 - (1 - k) ** 3; el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
}
let lastStory = null;
async function openSummary(w) {
  openGSheet('Entreno guardado');
  const goal = db.settings.goals.p, prot = dayProtein(w.date), left = goal - prot;
  const prs = w.exercises.flatMap((e) => e.sets.filter((s) => s.pr).map((s) => prText(s.pr, s.kg, s.reps, exById(e.exId))));
  const mins = Math.max(1, Math.round((w.end - w.start) / 60000));
  $('#gsheet-body').innerHTML = `
    <div class="sum-top"><h2 class="sum-name">${esc(w.name)}</h2><p class="hint">${dateLong(w.start)}</p></div>
    <div class="recs">
      <div><b class="n" data-count="${mins}" data-fmt="dur">0</b><small>Duración</small></div>
      <div><b class="n" data-count="${setCount(w)}">0</b><small>Series</small></div>
      <div><b class="n" data-count="${Math.round(volume(w))}">0</b><small>kg movidos</small></div>
    </div>
    ${prs.length ? `<section class="card pr-list"><h2>Récords de hoy</h2>${prs.map((p) => `<p>${esc(cap(p))}</p>`).join('')}</section>` : ''}
    <section class="card sum-prot">
      <h2>Proteína de hoy</h2>
      <div class="kcal-big"><b>${r0(prot)}</b><span>/ ${goal} g</span></div>
      ${bar(prot, goal)}
      <p class="hint" style="margin-top:10px">${left > 0 ? `Te faltan ${r0(left)} g. Después de entrenar es buen momento para meterlos.` : 'Proteína cumplida. Así se recupera el músculo.'}</p>
    </section>
    <div class="story-prev"><p class="hint">Preparando la tarjeta…</p></div>
    <button class="btn-main" data-g="share-story">Compartir tarjeta</button>
    <button class="link center" data-g="close-sheet">Cerrar</button>`;
  countUp($('#gsheet-body'));
  lastStory = await storyPNG(storyFromWorkout(w));
  const box = $('.story-prev');
  if (box && lastStory) box.innerHTML = `<img class="story-img" src="${URL.createObjectURL(lastStory)}" alt="Tarjeta del entreno para historias">`;
}

/* ---------- Temporizador, sonido y pantalla encendida ---------- */

let audioCtx = null;
function unlockAudio() {
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) {}
}
function beep() {
  try {
    unlockAudio();
    const t0 = audioCtx.currentTime;
    [0, 0.22, 0.44].forEach((t, i) => {
      const o = audioCtx.createOscillator(), gn = audioCtx.createGain();
      o.frequency.value = i === 2 ? 1175 : 880;
      gn.gain.setValueAtTime(0.0001, t0 + t);
      gn.gain.exponentialRampToValueAtTime(0.4, t0 + t + 0.02);
      gn.gain.exponentialRampToValueAtTime(0.0001, t0 + t + 0.18);
      o.connect(gn).connect(audioCtx.destination);
      o.start(t0 + t); o.stop(t0 + t + 0.2);
    });
  } catch (e) {}
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
}
let wake = null;
async function keepAwake(on) {
  try {
    if (on && !wake && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      wake = await navigator.wakeLock.request('screen');
      wake.addEventListener('release', () => (wake = null));
    } else if (!on && wake) { await wake.release(); wake = null; }
  } catch (e) {}
}

function tick() {
  const a = db.gym && db.gym.active;
  const el = (id) => document.getElementById(id);
  const elapsed = a ? clock((Date.now() - a.start) / 1000) : '';
  ['f-clock', 'w-clock'].forEach((id) => { if (el(id)) el(id).textContent = elapsed; });
  const focus = $('#focus'), bar = $('#rest');
  // Pantalla de descanso
  if (a && a.restEnd && !focus.hidden) {
    const left = (a.restEnd - Date.now()) / 1000;
    if (left <= 0 && !focus.classList.contains('over')) {
      renderFocus();
      if (!a.restAlerted && left > -10) { a.restAlerted = true; save(); beep(); const n = $('#f-rt'); if (n && n.animate && !reduceMotion()) n.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 300, easing: EASE }); }
      else if (!a.restAlerted) { a.restAlerted = true; save(); }
      return;
    }
    if (el('f-rt')) el('f-rt').textContent = left > 0 ? clock(Math.ceil(left)) : clock(0);
    if (left <= 0 && el('f-over')) el('f-over').textContent = `+${clock(-left)} de más`;
  }
  // Barra pequeña en la vista de lista
  const showBar = a && a.restEnd && a.view === 'list' && !$('#view-gym').hidden;
  if (!showBar) { bar.hidden = true; document.body.classList.remove('resting'); return; }
  const left = (a.restEnd - Date.now()) / 1000;
  bar.hidden = false; document.body.classList.add('resting');
  if (left > 0) { bar.classList.remove('done'); $('#rest-t').textContent = clock(Math.ceil(left)); $('#rest-fill').style.transform = `scaleX(${Math.max(0, Math.min(1, left / (a.restTotal || 1)))})`; }
  else if (left > -8) { bar.classList.add('done'); $('#rest-t').textContent = '¡A por la siguiente!'; $('#rest-fill').style.transform = 'scaleX(0)'; if (!a.restAlerted) { a.restAlerted = true; save(); beep(); } }
  else { a.restEnd = 0; save(); bar.hidden = true; document.body.classList.remove('resting'); }
}
setInterval(tick, 500);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (G().active) { keepAwake(true); renderFocus(); }
});
$('#rest').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-r]'); const a = G().active;
  if (!b || !a) return;
  if (b.dataset.r === 'skip') a.restEnd = 0;
  else { a.restEnd = Math.max(Date.now() + 1000, a.restEnd + Number(b.dataset.r) * 1000); a.restTotal = Math.max(a.restTotal, (a.restEnd - Date.now()) / 1000); a.restAlerted = false; }
  save(); tick();
});

/* ---------- Pantalla Gym (inicio) ---------- */

function todayPlan() {
  const g = G(), wd = new Date().getDay();
  const doneToday = (r) => g.workouts.some((w) => w.routineId === r.id && w.date === dayKey());
  const withDays = g.routines.filter((r) => (r.days || []).length);
  if (withDays.length) {
    const r = withDays.find((x) => x.days.includes(wd));
    if (r) return { r, done: doneToday(r) };
    for (let k = 1; k <= 7; k++) { const nx = withDays.find((x) => x.days.includes((wd + k) % 7)); if (nx) return { rest: true, next: nx, inDays: k }; }
  }
  if (!g.routines.length) return null;
  const lastOf = (r) => Math.max(0, ...g.workouts.filter((w) => w.routineId === r.id).map((w) => w.start));
  const r = [...g.routines].sort((a, b) => lastOf(a) - lastOf(b))[0];
  return { r, rotation: true, done: doneToday(r) };
}
function renderGym() {
  const a = G().active;
  keepAwake(!!a);
  if (a && a.view !== 'list') { renderFocus(); renderGymHome(); return; }
  $('#focus').hidden = true; document.body.classList.remove('focusing'); setBehind(false);
  if (a) renderList(); else renderGymHome();
  tick();
}
function renderGymHome() {
  const g = G(), plan = todayPlan();
  const recent = sorted().reverse().slice(0, 4);
  const mf = mainForecast();
  const info = muscleInfo();
  const by = (st) => Object.keys(MUSCLES).filter((m) => info[m].st === st).map((m) => MUSCLES[m].toLowerCase());
  const loaded = by('cargado'), half = by('medias'), ready = by('listo');
  let today = '';
  if (!plan) today = `<section class="today"><small>Empieza aquí</small><h2 class="t-name">Tu primera rutina</h2>
      <p class="hint">Crea tus rutinas (Push, Pull, Pierna…) una vez. En el gym la abres y solo pulsas «Hecha»: yo te digo el peso, las reps y qué discos poner.</p>
      <button class="btn-main" data-g="new-routine">Crear rutina</button></section>`;
  else if (plan.rest) today = `<section class="today"><small>Hoy · ${new Date().toLocaleDateString('es-ES', { weekday: 'long' })}</small><h2 class="t-name">Descanso</h2>
      <p class="hint">El músculo crece descansando. ${plan.inDays === 1 ? 'Mañana' : `En ${plan.inDays} días`} toca ${esc(plan.next.name)}.</p>
      <button class="btn-ghost" data-g="start" data-id="${plan.next.id}">Entrenar ${esc(plan.next.name)} igualmente</button></section>`;
  else {
    const r = plan.r, it = r.items[0], e0 = it && newExEntry(it.exId, { rid: r.id, sets: it.sets, reps: it.reps });
    const first = e0 ? (exById(it.exId).bw ? `${valReps(e0.sets[0])} reps` : valKg(e0.sets[0]) > 0 ? `${fmtKg(valKg(e0.sets[0]))} × ${valReps(e0.sets[0]) || '?'}` : `${it.sets} × ${esc(String(it.reps))}`) : '';
    const last = sorted().reverse().find((w) => w.routineId === r.id);
    const mins = last ? Math.round((last.end - last.start) / 60000) : r.items.length * 9;
    today = `<section class="today"><small>Hoy, ${new Date().toLocaleDateString('es-ES', { weekday: 'long' })} · ${plan.rotation ? 'te toca' : 'toca'}</small>
      <h2 class="t-name">${esc(r.name)}</h2>
      <small>${r.items.length} ${r.items.length === 1 ? 'ejercicio' : 'ejercicios'} · unos ${mins} min${last ? ` · última vez ${relDay(last.start)}` : ''}</small>
      ${it ? `<div class="first"><span>Empiezas con ${esc(short(exById(it.exId)).toLowerCase())}</span><b class="n">${first}</b></div>` : ''}
      ${plan.done ? '<p class="hint" style="margin-top:12px">Hecho hoy. Buen trabajo.</p>' : `<button class="btn-main" data-g="start" data-id="${r.id}">Empezar ${esc(r.name.toLowerCase())}</button>`}</section>`;
  }
  const fcHTML = mf ? `<button class="fc-card" data-g="progress" data-ex="${mf.id}">
      <svg width="64" height="34" viewBox="0 0 64 34" aria-hidden="true"><polyline points="2,28 14,24 24,25 36,18 46,14" fill="none" stroke="#f1efe7" stroke-width="2" stroke-linejoin="round"/><line x1="46" y1="14" x2="62" y2="5" stroke="#9a988e" stroke-width="2" stroke-dasharray="3 3"/><circle cx="62" cy="5" r="3" fill="#9a988e"/></svg>
      <span><small>Si sigues así · máx. estimado</small><b>${esc(short(exById(mf.id)))} ${fmtKg(mf.f.target)} kg el ${dateLong(mf.f.date)}</b></span></button>` : '';
  const advice = loaded.length ? `${cap(loaded.join(', '))} ${loaded.length === 1 ? 'sigue cargado' : 'siguen cargados'}` : g.workouts.length ? 'Todo recuperado' : 'Aquí verás qué músculos están listos';
  $('#gym-body').innerHTML = `
    <header class="top"><h1>Gym</h1></header>
    ${today}
    ${fcHTML}
    <button class="rec-card" data-g="recovery">
      ${bodySVG('front', info, 62, 134, false)}
      <ul>
        <li><i class="dot" style="background:${ST.listo[0]}"></i>Listos: ${ready.length ? ready.slice(0, 3).join(', ') : 'ninguno'}</li>
        <li><i class="dot" style="background:${ST.medias[0]}"></i>A medias: ${half.length ? half.slice(0, 3).join(', ') : 'ninguno'}</li>
        <li><i class="dot" style="background:${ST.cargado[0]}"></i>Cargados: ${loaded.length ? loaded.slice(0, 3).join(', ') : 'ninguno'}</li>
        <li class="mut">${advice} · Ver recuperación</li>
      </ul>
    </button>
    ${weekCard()}
    <h2 class="sec">Rutinas</h2>
    ${g.routines.map(routineCard).join('')}
    <div class="row"><button class="btn-ghost" data-g="new-routine">+ Nueva rutina</button><button class="btn-ghost" data-g="free">Entreno libre</button></div>
    <button class="btn-ghost" data-g="exercises" style="margin-top:8px">Progreso y récords por ejercicio</button>
    ${recent.length ? `<h2 class="sec">Últimos entrenos</h2>${recent.map(workoutCard).join('')}` : ''}`;
}
function weekCard() {
  const g = G(); if (!g.routines.length && !g.workouts.length) return '';
  const d = weekData(), pr = g.priority.filter((m) => MUSCLES[m]);
  const short2 = (m) => MUSCLES[m].replace('Hombro ', 'Hombro ').toLowerCase();
  const low = Object.keys(MUSCLES).filter((m) => d.hasPlan && d.plan[m] > 0 && d.plan[m] < weekMin(m));
  return `<button class="rec-card wk-card" data-g="week">
    <span class="wk-h"><span>Series esta semana</span><b>Ver todos ›</b></span>
    ${pr.map((m) => `<span class="wk-r"><span>${cap(short2(m))}</span><b>${fmtSets(d.done[m])}<small> / ${fmtSets(Math.max(weekMin(m), d.plan[m]))}</small></b></span>`).join('')}
    <span class="mut">${low.length ? `Se queda corto: ${low.slice(0, 2).map(short2).join(', ')}` : 'Tu plan cubre todos los músculos'}</span>
  </button>`;
}
function routineCard(r) {
  const last = sorted().reverse().find((w) => w.routineId === r.id);
  const DN = { 1: 'Lunes', 2: 'Martes', 3: 'Miércoles', 4: 'Jueves', 5: 'Viernes', 6: 'Sábado', 0: 'Domingo' };
  const days = (r.days || []).length ? DAYS.filter(([d]) => r.days.includes(d)).map(([d]) => DN[d]).join(', ') + ' · ' : '';
  return `<div class="routine">
    <button class="routine-info" data-g="edit" data-id="${r.id}">
      <h3>${esc(r.name)}</h3>
      <small>${esc(r.items.map((it) => exById(it.exId).name).join(' · ')) || 'Sin ejercicios'}</small>
      <small class="mut">${days}${last ? 'última vez ' + relDay(last.start) : 'sin hacer todavía'}</small>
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
    ${w.exercises.map((e) => { const ex = exById(e.exId); return `<div class="wex"><span>${esc(ex.name)}${e.deload ? ' <small class="mut">(descarga)</small>' : ''}</span><small>${e.sets.map((s) => setTxt(s, ex)).join(' · ')}</small></div>`; }).join('')}
    <p class="hint">Proteína ese día: ${r0(prot)} / ${goal} g</p>
    <div class="ri-actions"><button class="link" data-g="w-story" data-id="${w.id}">Compartir</button><button class="link" data-g="to-routine" data-id="${w.id}">Guardar como rutina</button><button class="link danger" data-g="del-w" data-id="${w.id}">Borrar</button></div>
  </div>`;
}

/* ---------- Vista de lista del entreno ---------- */

function renderList() {
  const a = G().active;
  $('#gym-body').innerHTML = `
    <header class="top w-top">
      <div><h1>${esc(a.name)}</h1><span class="hint num" id="w-clock"></span></div>
    </header>
    ${a.exercises.map(exCard).join('') || '<p class="empty">Añade el primer ejercicio.</p>'}
    <button class="btn-ghost" data-g="add-ex">+ Añadir ejercicio</button>
    <div class="row" style="margin-top:14px">
      <button class="btn-ghost danger-ghost" data-g="discard">Descartar</button>
      <button class="btn-ghost" data-g="finish">Terminar entreno</button>
    </div>
    <div class="back-bar"><button class="btn-main" data-g="to-focus">Volver a la serie</button></div>`;
}
function exCard(e, i) {
  const ex = exById(e.exId), ss = sessions(e.exId, e.rid), prev = ss.length ? ss[ss.length - 1].sets : [];
  const unit = ex.seg ? 'seg' : 'reps';
  const rows = e.sets.map((s, j) => {
    const p = prev[j], prevTxt = p ? (p.kg ? `${fmtKg(p.kg)}×${p.reps}` : `${p.reps}`) : '—';
    return `<div class="set${s.done ? ' done' : ''}" data-i="${i}" data-j="${j}">
      <button class="set-n" data-g="goto" aria-label="Ir a la serie ${j + 1}">${j + 1}${s.pr ? '<b class="pr" aria-label="Récord">★</b>' : ''}</button>
      <span class="set-prev">${prevTxt}</span>
      ${ex.bw ? '<span class="set-bw">—</span>' : `<input class="set-in" data-k="kg" inputmode="decimal" value="${esc(String(s.kg ?? '').replace('.', ','))}" placeholder="${esc(String(s.pkg ?? '').replace('.', ','))}" aria-label="Kilos serie ${j + 1}">`}
      <input class="set-in" data-k="reps" inputmode="numeric" value="${esc(s.reps)}" placeholder="${esc(s.preps)}" aria-label="${unit} serie ${j + 1}">
      <button class="set-ok" data-g="check" aria-label="${s.done ? 'Desmarcar' : 'Marcar'} serie ${j + 1}">✓</button>
    </div>`;
  }).join('');
  return `<section class="ex-card">
    <div class="ex-head">
      <button class="ex-name" data-g="progress" data-ex="${e.exId}">${esc(ex.name)}</button>
      <select class="rest-sel" data-g-rest="${i}" aria-label="Descanso">${RESTS.map((s) => `<option value="${s}"${e.rest === s ? ' selected' : ''}>Descanso ${clock(s)}</option>`).join('')}</select>
    </div>
    ${e.sug ? `<p class="coach${e.sug.deload ? ' deload' : ''}">${esc(e.sug.why)}</p>` : ''}
    <div class="set set-h"><span>Serie</span><span>Anterior</span><span>${ex.bw ? '' : 'kg'}</span><span>${unit}</span><span></span></div>
    ${rows}
    <div class="ex-foot">
      <button class="link" data-g="add-set" data-i="${i}">+ Serie</button>
      <button class="link" data-g="rm-set" data-i="${i}">− Serie</button>
      <button class="link" data-g="swap" data-i="${i}">Cambiar</button>
      <button class="link danger" data-g="rm-ex" data-i="${i}">Quitar ejercicio</button>
    </div>
  </section>`;
}
function checkSet(i, j) {
  const a = G().active, e = a.exercises[i], s = e.sets[j], ex = exById(e.exId);
  unlockAudio();
  if (s.done) { s.done = false; s.pr = null; save(); renderList(); return; }
  const kg = ex.bw ? 0 : valKg(s), reps = valReps(s);
  if (!(reps > 0)) { toast(ex.seg ? 'Pon los segundos' : 'Pon las repeticiones'); return; }
  Object.assign(s, { kg: String(kg), reps: String(reps), done: true });
  carryOn(e, j, kg, reps);
  const rec = prRecord(e.exId, kg, reps, a, s);
  s.pr = rec ? rec.type : null;
  a.lastDone = { i, j }; a.cur = firstOpen(a, i);
  a.restEnd = Date.now() + e.rest * 1000; a.restTotal = e.rest; a.restAlerted = false;
  save(); renderList(); tick();
  if (rec) showPR(e, kg, reps, rec);
}

/* ---------- Hoja (rutinas, progreso, recuperación, resumen) ---------- */

function openGSheet(title) { if (document.body.classList.contains('focusing')) $('#undo').hidden = true; $('#gsheet-title').textContent = title; openSheet($('#gsheet')); $('#gsheet').scrollTop = 0; }
function closeGSheet() {
  closeSheet($('#gsheet')); editing = null;
  if (!$('#view-gym').hidden) renderGym();
  if (!$('#view-hoy').hidden) renderHoy();
}
$('#gsheet-close').addEventListener('click', closeGSheet);

/* Editor de rutinas */
let editing = null;
function openRoutineEditor(id) {
  const r = G().routines.find((x) => x.id === id);
  editing = r ? JSON.parse(JSON.stringify(r)) : { id: null, name: '', items: [], days: [] };
  editing.days = editing.days || [];
  openGSheet(r ? 'Editar rutina' : 'Nueva rutina');
  renderEditor();
}
function renderEditor() {
  $('#gsheet-body').innerHTML = `
    <input id="r-name" placeholder="Nombre (Push, Pull, Pierna, Torso…)" value="${esc(editing.name)}" aria-label="Nombre de la rutina">
    <p class="hint">¿Qué días toca? Así sé qué ponerte cada día.</p>
    <div class="days">${DAYS.map(([d, l]) => `<button class="day-b${editing.days.includes(d) ? ' on' : ''}" data-g="r-day" data-d="${d}" aria-pressed="${editing.days.includes(d)}">${l}</button>`).join('')}</div>
    <p class="hint">Cuando hagas las reps máximas en todas las series, te subo el peso.</p>
    ${editing.items.map((it, k) => `<div class="ri${it.ss || (k > 0 && editing.items[k - 1].ss) ? ' ri-ss' : ''}">
      <div class="ri-top"><strong>${esc(exById(it.exId).name)}</strong>
        <span class="ord"><button class="link" data-g="r-up" data-k="${k}" aria-label="Subir">↑</button><button class="link" data-g="r-down" data-k="${k}" aria-label="Bajar">↓</button><button class="link danger" data-g="r-rm" data-k="${k}">Quitar</button></span></div>
      <div class="grid3 ri-grid">
        <label>Series<input data-rf="sets" data-k="${k}" inputmode="numeric" value="${esc(it.sets)}"></label>
        <label>Reps mín.<input data-rf="rmin" data-k="${k}" inputmode="numeric" value="${esc(String(it.reps).split('-')[0] || '')}" placeholder="8"></label>
        <label>Reps máx.<input data-rf="rmax" data-k="${k}" inputmode="numeric" value="${esc(String(it.reps).split('-')[1] || '')}" placeholder="12"></label>
        <label>Descanso<select data-rf="rest" data-k="${k}">${RESTS.map((s) => `<option value="${s}"${Number(it.rest) === s ? ' selected' : ''}>${clock(s)}</option>`).join('')}</select></label>
        <label>Peso inicial<input data-rf="kg" data-k="${k}" inputmode="decimal" value="${esc(it.kg != null && it.kg !== '' ? String(it.kg).replace('.', ',') : '')}" placeholder="kg"></label>
        <label>Subir (kg)<input data-rf="inc" data-k="${k}" inputmode="decimal" value="${esc(it.inc != null && it.inc !== '' ? String(it.inc).replace('.', ',') : '')}" placeholder="${fmtKg(exById(it.exId).inc)}"></label>
      </div>
      <div class="ri-flags">
        <button class="flag${it.plates ? ' on' : ''}" data-g="r-flag" data-f="plates" data-k="${k}" aria-pressed="${!!it.plates}">Ver discos por lado</button>
        ${k < editing.items.length - 1 ? `<button class="flag${it.ss ? ' on' : ''}" data-g="r-flag" data-f="ss" data-k="${k}" aria-pressed="${!!it.ss}">Superserie con el siguiente</button>` : ''}
      </div>
      <label class="ri-note">Nota de técnica<input data-rf="note" data-k="${k}" value="${esc(it.note ?? '')}" placeholder="Opcional: sale en el modo serie"></label></div>`).join('')}
    <button class="btn-ghost" data-g="r-add">+ Añadir ejercicio</button>
    <button class="btn-main" data-g="r-save" style="margin-top:12px">Guardar rutina</button>
    ${editing.id ? '<button class="link danger center" data-g="r-del">Borrar rutina</button>' : ''}`;
}

/* Selector de ejercicios */
let pickCb = null, pickMuscle = null;
function openPicker(cb, muscle = null, title = 'Añadir ejercicio') {
  pickCb = cb; pickMuscle = muscle; $('#picker-title').textContent = title;
  $('#picker-q').value = '';
  openSheet($('#picker'));
  renderPicker();
}
$('#picker-close').addEventListener('click', () => { closeSheet($('#picker')); pickCb = null; });
$('#picker-q').addEventListener('input', renderPicker);
function renderPicker() {
  const raw = $('#picker-q').value.trim(), q = norm(raw);
  const uses = {};
  G().workouts.forEach((w) => w.exercises.forEach((e) => (uses[e.exId] = (uses[e.exId] || 0) + 1)));
  const list = [...Object.values(CATALOG), ...Object.values(G().custom)]
    .filter((e) => (!q || norm(e.name).includes(q)) && (!pickMuscle || e.prim.includes(pickMuscle) || e.sec.includes(pickMuscle)))
    .sort((a, b) => (uses[b.id] || 0) - (uses[a.id] || 0) || (pickMuscle ? b.prim.includes(pickMuscle) - a.prim.includes(pickMuscle) : 0));
  const exact = list.some((e) => norm(e.name) === q);
  $('#picker-chips').innerHTML = Object.entries(MUSCLES).map(([m, n]) => `<button class="chip-m${pickMuscle === m ? ' on' : ''}" data-g="pm" data-m="${m}" aria-pressed="${pickMuscle === m}">${n}</button>`).join('');
  $('#picker-list').innerHTML = list.map((e) => `<button class="pick" data-g="pick" data-ex="${e.id}">${esc(e.name)}<small>${e.prim.map((m) => MUSCLES[m]).join(', ')}${uses[e.id] ? ` · hecho ${uses[e.id]} ${uses[e.id] === 1 ? 'vez' : 'veces'}` : ''}</small></button>`).join('')
    + (raw && !exact ? `<div class="card new-ex"><p>¿No está? Crea «${esc(raw)}»</p>
      <label class="small">Músculo principal<select id="new-ex-m">${Object.entries(MUSCLES).map(([m, n]) => `<option value="${m}"${pickMuscle === m ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="check"><input type="checkbox" id="new-ex-bw"> Sin peso (solo cuentan las reps)</label>
      <button class="btn-ghost" data-g="create-ex">Crear y añadir</button></div>`
      : !list.length ? '<p class="empty">Nada con ese nombre.</p>' : '');
}

/* Progreso de un ejercicio */
let progEx = null, progMetric = 'e1';
const drawn = new Set();
function openProgressList() {
  openGSheet('Progreso');
  const ids = [...new Set(sorted().reverse().flatMap((w) => w.exercises.map((e) => e.exId)))];
  $('#gsheet-body').innerHTML = ids.length
    ? `<p class="hint">Toca un ejercicio para ver su gráfica, sus récords y hacia dónde vas.</p>` + ids.map((id) => {
      const ex = exById(id), ss = sessions(id), fc = forecast(id);
      const best = ex.bw ? `${Math.max(...ss.map((s) => s.reps))} ${ex.seg ? 's' : 'reps'}` : `${fmtKg(Math.max(...ss.map((s) => s.kg)))} kg máx.`;
      return `<button class="pick" data-g="progress" data-ex="${id}">${esc(ex.name)}<small>${best} · ${ss.length} ${ss.length === 1 ? 'sesión' : 'sesiones'}${fc && !fc.flat ? ` · ${fmtKg(fc.target)} kg hacia el ${dateShort(fc.date)}` : ''}</small></button>`;
    }).join('')
    : '<p class="empty">Cuando termines tu primer entreno, aquí verás cómo sube cada ejercicio.</p>';
}
function openProgress(exId) { progEx = exId; openGSheet(exById(exId).name); renderProgress(); }
function renderProgress() {
  const ex = exById(progEx), ss = sessions(progEx);
  const muscles = `<p class="hint">${ex.prim.map((m, i) => (i ? MUSCLES[m].toLowerCase() : MUSCLES[m])).join(', ')}${ex.sec.length ? ` · también ${ex.sec.map((m) => MUSCLES[m]).join(', ').toLowerCase()}` : ''}${ex.tips && ex.tips.length ? ` · <button class="link-mut" data-g="tips" data-ex="${ex.id}">Cómo se hace</button>` : ''}</p>`;
  if (!ss.length) { $('#gsheet-body').innerHTML = muscles + '<p class="empty">Aún no has hecho este ejercicio.</p>'; return; }
  const bw = ex.bw || ss.every((s) => s.kg === 0);
  const metrics = bw ? [['reps', ex.seg ? 'Segundos' : 'Reps máx.']] : [['e1', 'Máx. estimado'], ['kg', 'Peso máx.'], ['vol', 'Volumen']];
  if (!metrics.some((m) => m[0] === progMetric)) progMetric = metrics[0][0];
  const fc = !bw ? forecast(progEx) : null;
  const lastV = ss[ss.length - 1][progMetric], first = ss[0][progMetric];
  let head;
  if (fc && !fc.flat) head = `<small class="hint">${ex.bw ? '' : 'Máximo estimado'} · subes ${fmtKg(r1(fc.perWeek))} kg por semana</small><h2 class="p-head">${esc(short(ex))} <span class="n">${fmtKg(fc.target)}</span> kg hacia el ${dateLong(fc.date)}</h2>`;
  else if (fc && fc.flat) head = `<small class="hint">Máximo estimado: ${fmtKg(r1(fc.cur))} kg</small><h2 class="p-head">${phase() === 'deficit' ? 'Estable. En déficit, mantener ya es ganar' : 'Estancado: toca descarga o cambiar el rango'}</h2>`;
  else head = `<small class="hint">${ss.length} ${ss.length === 1 ? 'sesión' : 'sesiones'}</small><h2 class="p-head">${ss.length < 3 ? 'Con 3 sesiones te digo hacia dónde vas' : 'Sigue apuntando para ver la previsión'}</h2>`;
  const allSets = ss.flatMap((s) => s.sets.map((x) => ({ ...x, start: s.start })));
  let tiles;
  if (bw) { const b = allSets.reduce((a, x) => (x.reps > a.reps ? x : a)); tiles = [[`${b.reps}`, `Mejor serie · ${relDay(b.start)}`]]; }
  else {
    const mk = allSets.reduce((a, x) => (x.kg > a.kg || (x.kg === a.kg && x.reps > a.reps) ? x : a));
    tiles = [[fmtKg(mk.kg), `Peso máx. · ${relDay(mk.start)}`], [fmtKg(r1(Math.max(...ss.map((s) => s.e1)))), 'Máx. estimado'],
      [first > 0 && ss.length > 1 ? `${lastV >= first ? '+' : ''}${r0(((lastV - first) / first) * 100)} %` : '—', `Desde el ${dateShort(ss[0].start)}`]];
  }
  $('#gsheet-body').innerHTML = `${muscles}${head}
    ${metrics.length > 1 ? `<div class="seg" role="radiogroup" aria-label="Qué medir">${metrics.map(([k, n]) => `<button role="radio" data-g="metric" data-m="${k}" aria-checked="${k === progMetric}">${n}</button>`).join('')}</div>` : ''}
    ${chart(ss.map((s) => ({ y: s[progMetric], t: s.start })), progMetric === 'e1' && fc && !fc.flat ? fc : null)}
    <div class="tiles">${tiles.map(([v, l]) => `<div><b class="n">${v}</b><small>${l}</small></div>`).join('')}</div>
    ${progMetric === 'e1' ? '<p class="hint">Máximo estimado: lo que podrías levantar a una sola repetición, calculado con tus series. Sirve para comparar días con pesos y reps distintos.</p>' : ''}
    <h2 class="sec">Sesiones</h2>
    ${ss.slice().reverse().map((s) => `<div class="wex"><span>${new Date(s.start).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })} · ${esc(s.w.name)}${s.deload ? ' <small class="mut">(descarga)</small>' : ''}</span><small>${s.sets.map((x) => setTxt(x, ex)).join(' · ')}</small></div>`).join('')}`;
  const path = $('#gsheet-body .ch-line');
  const key = progEx + progMetric;
  if (path && !drawn.has(key) && !reduceMotion() && path.getTotalLength) {
    drawn.add(key);
    const L = path.getTotalLength();
    path.style.strokeDasharray = L; path.style.strokeDashoffset = L;
    path.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 600, easing: EASE, fill: 'forwards' });
    const fl = $('#gsheet-body .ch-fc');
    if (fl) fl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 550, fill: 'backwards' });
  }
}
function chart(pts, fc) {
  if (pts.length < 2) return '<p class="hint chart-empty">Haz este ejercicio en otro entreno y aquí verás la evolución.</p>';
  const W = 320, H = 170, L = 36, R = 14, T = 22, B = 24;
  const t0 = pts[0].t, t1 = fc ? fc.date : pts[pts.length - 1].t;
  const ys = pts.map((p) => p.y).concat(fc ? [fc.target] : []);
  let lo = Math.min(...ys), hi = Math.max(...ys); if (hi === lo) { hi += 1; lo -= 1; }
  const pad = (hi - lo) * 0.1; const lo2 = lo - pad, hi2 = hi + pad;
  const X = (t) => L + ((t - t0) / Math.max(1, t1 - t0)) * (W - L - R);
  const Y = (v) => T + (H - T - B) * (1 - (v - lo2) / (hi2 - lo2));
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
  const lp = pts[pts.length - 1];
  const f = (v) => fmtKg(Math.round(v));
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución${fc ? ' y previsión' : ''}">
    <line x1="${L}" x2="${W - R}" y1="${Y(hi)}" y2="${Y(hi)}" stroke="#2c2e28"/><line x1="${L}" x2="${W - R}" y1="${Y(lo)}" y2="${Y(lo)}" stroke="#2c2e28"/>
    <text x="${L - 6}" y="${Y(hi) + 4}" text-anchor="end" fill="#9a988e" font-size="11">${f(hi)}</text>
    <text x="${L - 6}" y="${Y(lo) + 4}" text-anchor="end" fill="#9a988e" font-size="11">${f(lo)}</text>
    <path class="ch-line" d="${d}" fill="none" stroke="#f1efe7" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.map((p, i) => `<circle cx="${X(p.t).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${i === pts.length - 1 ? 5 : 3}" fill="${i === pts.length - 1 ? '#f1efe7' : '#1c1d19'}" stroke="#f1efe7" stroke-width="1.5"/>`).join('')}
    ${fc ? `<g class="ch-fc"><line x1="${X(lp.t)}" y1="${Y(lp.y)}" x2="${X(fc.date)}" y2="${Y(fc.target)}" stroke="#9a988e" stroke-width="2.5" stroke-dasharray="5 5" stroke-linecap="round"/>
      <circle cx="${X(fc.date)}" cy="${Y(fc.target)}" r="5" fill="#f1efe7"/>
      <text x="${W - R}" y="${Y(fc.target) - 10}" fill="#f1efe7" font-size="12" font-weight="700" text-anchor="end">${f(fc.target)} · ${dateShort(fc.date)}</text></g>` : ''}
    <text x="${L}" y="${H - 6}" fill="#9a988e" font-size="11">${dateShort(t0)}</text>
    <text x="${W - R}" y="${H - 6}" fill="#9a988e" font-size="11" text-anchor="end">${dateShort(t1)}</text>
  </svg>`;
}

/* Técnica de un ejercicio */
function openTips(exId) {
  const ex = exById(exId), a = G().active, e = a && a.exercises.find((x) => x.exId === exId);
  openGSheet(ex.name);
  $('#gsheet-body').innerHTML = `
    <p class="hint">${ex.prim.map((m, i) => (i ? MUSCLES[m].toLowerCase() : MUSCLES[m])).join(', ')}${ex.sec.length ? ` · también ${ex.sec.map((m) => MUSCLES[m]).join(', ').toLowerCase()}` : ''}</p>
    <div class="m3d" id="m3d" aria-label="Cómo se mueve"></div>
    <ol class="tips">${ex.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
    ${e && e.note ? `<p class="tip-note"><b>Tu nota</b>${esc(e.note)}</p>` : ''}`;
  // El muñeco 3D se carga solo aquí, la primera vez que hace falta
  import('./anim3d.js?v=14.1').then((m) => { const box = $('#m3d'); if (box && !m.mount(box, ex.name, ex.prim, ex.sec)) box.remove(); })
    .catch(() => { const box = $('#m3d'); if (box) box.remove(); });
}

/* Series por semana y músculo */
// Mínimo orientativo de series semanales (una serie cuenta entera en el músculo principal y media en el secundario)
const WEEK_MIN = { antebrazo: 4, oblicuos: 4, lumbar: 4, trapecio: 4, aductores: 4, abdomen: 6, gemelo: 6, delt_post: 8, delt_ant: 6 };
const weekMin = (m) => (G().priority.includes(m) ? 12 : WEEK_MIN[m] ?? 10);
function weekStart() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
function setsByMuscle(list) {
  const out = {}; Object.keys(MUSCLES).forEach((m) => (out[m] = 0));
  list.forEach(([exId, n]) => { const ex = exById(exId); ex.prim.forEach((m) => out[m] != null && (out[m] += n)); ex.sec.forEach((m) => out[m] != null && (out[m] += n / 2)); });
  return out;
}
function weekData() {
  const g = G(), from = weekStart();
  const done = [];
  g.workouts.filter((w) => w.start >= from).forEach((w) => w.exercises.forEach((e) => done.push([e.exId, e.sets.length])));
  if (g.active) g.active.exercises.forEach((e) => done.push([e.exId, e.sets.filter((s) => s.done).length]));
  const plan = [];
  g.routines.forEach((r) => (r.days || []).forEach(() => r.items.forEach((it) => plan.push([it.exId, Number(it.sets) || 0]))));
  return { done: setsByMuscle(done), plan: setsByMuscle(plan), hasPlan: plan.length > 0 };
}
const fmtSets = (n) => fmtKg(Math.round(n * 2) / 2);
function weekStatus(m, n) { const lo = weekMin(m); return n < lo ? ['corto', 'Corto'] : n > 22 ? ['mucho', 'Demasiado'] : ['bien', 'Bien']; }
function openWeek() {
  const g = G(), d = weekData(), pr = g.priority;
  const ms = Object.keys(MUSCLES).sort((a, b) => pr.includes(b) - pr.includes(a) || d.plan[b] - d.plan[a]);
  openGSheet('Series por semana');
  $('#gsheet-body').innerHTML = `
    <p class="hint">${d.hasPlan ? 'La barra gris es lo que suman tus rutinas en una semana; la blanca, lo que llevas desde el lunes. La raya marca el mínimo.' : 'Pon días a tus rutinas y te digo cuántas series suma cada músculo a la semana.'} La estrella marca tus prioridades: les pido al menos 12.</p>
    <div class="wk-list">${ms.map((m) => {
      const n = d.hasPlan ? d.plan[m] : d.done[m], [cls, txt] = weekStatus(m, n), lo = weekMin(m), on = pr.includes(m);
      const S = Math.max(22, ...Object.keys(MUSCLES).map((x) => d.plan[x])), w = (x) => Math.min(100, (x / S) * 100).toFixed(1);
      return `<div class="wk ${cls}">
        <button class="star${on ? ' on' : ''}" data-g="prio" data-m="${m}" aria-pressed="${on}" aria-label="${on ? 'Quitar' : 'Marcar'} ${MUSCLES[m].toLowerCase()} como prioridad">${on ? '★' : '☆'}</button>
        <div class="wk-b"><div class="wk-t"><span>${MUSCLES[m]}</span><span class="wk-n"><b>${fmtSets(n)}</b> ${d.hasPlan ? 'en el plan' : 'esta semana'}${cls !== 'bien' ? ` · <i>${txt}</i>` : ''}</span></div>
          <div class="wk-bar" role="img" aria-label="Plan ${fmtSets(d.plan[m])}, llevas ${fmtSets(d.done[m])}, mínimo ${lo}"><s style="width:${w(d.plan[m])}%"></s><i style="width:${w(d.done[m])}%"></i><em style="left:${w(lo)}%"></em></div>
          <small>Llevas ${fmtSets(d.done[m])} esta semana · mínimo ${lo}</small></div></div>`;
    }).join('')}</div>
    <p class="hint">Entre 10 y 20 series por semana es lo que mejor funciona para la mayoría. Más de 20 rara vez suma y cuesta recuperarse.</p>`;
}

/* Recuperación */
function openRecovery() {
  openGSheet('Recuperación');
  const info = muscleInfo(), bw = bodyW();
  const order = { cargado: 0, medias: 1, listo: 2, nada: 3 };
  const rows = Object.keys(MUSCLES).sort((a, b) => order[info[a].st] - order[info[b].st] || (info[b].rank ? info[b].rank.lvl : -1) - (info[a].rank ? info[a].rank.lvl : -1));
  $('#gsheet-body').innerHTML = `
    <div class="bodies">${bodySVG('front', info, 140, 300)}${bodySVG('back', info, 140, 300)}</div>
    <div class="legend">${['listo', 'medias', 'cargado'].map((k) => `<span><i class="dot" style="background:${ST[k][0]}"></i>${ST[k][1]}</span>`).join('')}</div>
    ${bw ? '' : '<p class="hint" style="text-align:center">Apunta tu peso en Hoy para ver tus rangos (Bronce, Plata, Oro, Élite).</p>'}
    <div class="mrow">${rows.map((m) => muscleRow(m, info[m])).join('')}</div>
    <p class="hint">El color dice si el músculo está listo para otra sesión fuerte; el borde, su rango según lo que mueves respecto a tu peso. Los rangos son orientativos.</p>`;
}
function muscleRow(m, i) {
  const rk = i.rank;
  const sub = i.st === 'cargado' || i.st === 'medias' ? `${ST[i.st][1]}${i.ready ? `<br>listo ${whenFuture(i.ready)}` : ''}` : i.st === 'listo' ? `Listo${rk && rk.lvl < 3 ? `<br>te faltan ${fmtKg(rk.next)} kg para ${RANKS[rk.lvl + 1]}` : ''}` : 'Sin entrenar estos días';
  return `<button data-g="musc" data-m="${m}"><span class="dot" style="background:${i.fill}"></span><span>${MUSCLES[m]}</span>${rk ? `<span class="rk">${RANKS[rk.lvl]}</span>` : ''}<span class="w">${sub}</span></button>`;
}
function openMuscle(m) {
  const info = muscleInfo(), i = info[m], rk = i.rank, bw = bodyW();
  openGSheet(MUSCLES[m]);
  const exs = [...Object.values(CATALOG), ...Object.values(G().custom)].filter((e) => e.prim.includes(m));
  let rank = '<p class="hint">Este músculo no tiene rango: se mide con ejercicios de aislamiento.</p>';
  if (STD[m] && !bw) rank = '<p class="hint">Apunta tu peso en Hoy para ver su rango.</p>';
  else if (STD[m] && !rk) rank = `<p class="hint">Haz ${STD[m].map(([id]) => exById(id).name.toLowerCase()).slice(0, 2).join(' o ')} para ver su rango.</p>`;
  else if (rk) rank = `<div class="rank-big" style="border-color:${RANK_COL[rk.lvl]}"><b style="color:${RANK_COL[rk.lvl]}">${RANKS[rk.lvl]}</b>
      <span>Con ${esc(exById(rk.id).name.toLowerCase())}: máximo estimado ${fmtKg(r1(rk.e))} kg (${fmtKg(r1(rk.e / bw))} veces tu peso)</span>
      ${rk.lvl < 3 ? `<span class="mut">Te faltan ${fmtKg(rk.next)} kg de máximo para ${RANKS[rk.lvl + 1]}</span>` : '<span class="mut">El rango más alto</span>'}</div>`;
  $('#gsheet-body').innerHTML = `
    <div class="m-state"><i class="dot" style="background:${i.fill}"></i><b>${ST[i.st][1]}</b>${i.ready ? `<span class="mut"> · listo ${whenFuture(i.ready)}</span>` : ''}</div>
    ${rank}
    <h2 class="sec">Ejercicios para ${MUSCLES[m].toLowerCase()}</h2>
    ${exs.slice(0, 12).map((e) => `<button class="pick" data-g="progress" data-ex="${e.id}">${esc(e.name)}<small>${sessions(e.id).length ? `${sessions(e.id).length} sesiones` : 'Sin hacer todavía'}</small></button>`).join('')}`;
}

/* ---------- Tarjeta en «Hoy» e historial ---------- */

function gymTodayCard() {
  const g = db.gym; if (!g) return '';
  const row = (title, sub, go) => `<button class="gym-row" data-g="go-gym"><svg class="plate" width="30" height="20" viewBox="0 0 30 20" aria-hidden="true"><rect x="0" y="9" width="30" height="2" rx="1" fill="#9a988e"/><rect x="6" y="2" width="4" height="16" rx="1.5" fill="#f1efe7"/><rect x="20" y="2" width="4" height="16" rx="1.5" fill="#f1efe7"/></svg><span><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span><span class="go">${go}</span></button>`;
  if (g.active) return row(esc(g.active.name), 'Entreno en marcha', 'Volver ›');
  const ws = (g.workouts || []).filter((w) => w.date === dayKey());
  if (ws.length) {
    const sets = ws.reduce((t, w) => t + setCount(w), 0), vol = ws.reduce((t, w) => t + volume(w), 0);
    return row(`${esc(ws.map((w) => w.name).join(' + '))} hecho`, `${sets} series · ${fmtInt(vol)} kg`, '›');
  }
  const plan = todayPlan();
  if (!plan || plan.rest) return '';
  const r = plan.r, it = r.items[0];
  let sub = `${r.items.length} ${r.items.length === 1 ? 'ejercicio' : 'ejercicios'}`;
  if (it) {
    const ex = exById(it.exId), e0 = newExEntry(it.exId, { rid: r.id, sets: it.sets, reps: it.reps });
    const kg = valKg(e0.sets[0]);
    const first = ex.bw ? `${valReps(e0.sets[0])} reps` : kg > 0 ? `${fmtKg(kg)} × ${valReps(e0.sets[0]) || '?'}` : `${it.sets} series de ${esc(String(it.reps))}`;
    sub = `Empiezas con ${esc(short(ex).toLowerCase())}: ${first}`;
  }
  return row(`Hoy toca ${esc(r.name)}`, sub, '›');
}
function gymDayHtml(date) { return (db.gym?.workouts || []).filter((w) => w.date === date).map(workoutCard).join(''); }
const gymDayTag = (date) => ((db.gym?.workouts || []).some((w) => w.date === date) ? ' <span class="tag gym">Gym</span>' : '');

/* ---------- Clics y escritura ---------- */

document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-g]'); if (!b) return;
  const g = G(), a = g.active, act = b.dataset.g;
  const row = b.closest('[data-i]');
  const i = Number(b.dataset.i ?? (row && row.dataset.i)), j = Number(b.closest('[data-j]')?.dataset.j);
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
    case 'recovery': return openRecovery();
    case 'musc': return openMuscle(b.dataset.m);
    case 'close-sheet': return closeGSheet();
    case 'finish': return finishWorkout();
    case 'discard': return discardWorkout();
    case 'del-w':
      if (!sure(b)) return;
      g.workouts = g.workouts.filter((w) => w.id !== b.dataset.id); save();
      if (!$('#view-gym').hidden) renderGym(); if (!$('#view-historial').hidden) renderHistorial();
      return;
    case 'to-routine': {
      const w = g.workouts.find((x) => x.id === b.dataset.id);
      g.routines.push({ id: uid(), name: w.name === 'Entreno libre' ? 'Rutina nueva' : w.name + ' (copia)', days: [], items: w.exercises.map((e) => ({ exId: e.exId, sets: e.sets.length, reps: '', rest: 120 })) });
      save(); toast('Rutina creada. Tócala en Gym para editarla.'); return show('gym');
    }
    case 'w-story': { const w = g.workouts.find((x) => x.id === b.dataset.id); const blob = await storyPNG(storyFromWorkout(w)); return shareBlob(blob, `entreno-${w.date}.png`); }
    case 'share-story': if (lastStory) return shareBlob(lastStory, `entreno-${dayKey()}.png`); return;
    // Modo serie
    case 'done': return doneSet();
    case 'kg-': return stepKg(-1);
    case 'kg+': return stepKg(1);
    case 'r-': return stepReps(-1);
    case 'r+': return stepReps(1);
    case 'list': return toList();
    case 'to-focus': return toFocus();
    case 'goto': return toFocus(i, j);
    case 'go': a.restEnd = 0; save(); return renderFocus();
    case 'rest-15': case 'rest+15': {
      const d = act === 'rest-15' ? -15 : 15;
      a.restEnd = Math.max(Date.now() + 1000, a.restEnd + d * 1000); a.restTotal = Math.max(5, a.restTotal + d); a.restAlerted = false; save(); return renderFocus();
    }
    case 'did': {
      const l = a.lastDone, s = a.exercises[l.i].sets[l.j];
      s.reps = b.dataset.v;
      const rec = prRecord(a.exercises[l.i].exId, num(s.kg) || 0, num(s.reps), a, s); s.pr = rec ? rec.type : null;
      save(); b.parentNode.querySelectorAll('button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); return;
    }
    case 'rir': {
      const l = a.lastDone, s = a.exercises[l.i].sets[l.j];
      s.rir = num(s.rir) === Number(b.dataset.v) ? null : Number(b.dataset.v);
      save(); b.parentNode.querySelectorAll('button').forEach((x) => { const on = s.rir != null && x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }); return;
    }
    case 'swap': return swapEx(i);
    case 'tips': return openTips(b.dataset.ex);
    case 'week': return openWeek();
    case 'prio': { const m = b.dataset.m; g.priority = g.priority.includes(m) ? g.priority.filter((x) => x !== m) : [...g.priority, m]; save(); return openWeek(); }
    case 'pr-close': return hidePR();
    case 'pr-share': {
      const d = prData; if (!d) return;
      const blob = await storyPNG({ date: new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase()), name: a ? a.name : 'Récord',
        plates: d.ex.bar && d.unit === 'kg' ? (platesFor(d.kg) || {}).plates : null, label: `${d.title} en ${short(d.ex).toLowerCase()}`, value: d.big, unit: d.unit, stats: a ? liveStats(a) : [], foot: '' });
      return shareBlob(blob, `record-${dayKey()}.png`);
    }
    // Vista de lista
    case 'check': return checkSet(i, j);
    case 'add-set': {
      const e = a.exercises[i], last = e.sets[e.sets.length - 1];
      e.sets.push({ kg: '', reps: '', done: false, pkg: last ? last.kg || last.pkg : '', preps: last ? last.reps || last.preps : '' });
      save(); return renderList();
    }
    case 'rm-set': {
      const e = a.exercises[i], last = e.sets[e.sets.length - 1];
      if (e.sets.length <= 1) { toast('Para quitarlo entero, toca «Quitar ejercicio»'); return; }
      if (last.done) { toast('La última serie ya está hecha: desmárcala primero'); return; }
      e.sets.pop(); save(); return renderList();
    }
    case 'rm-ex': if (!sure(b)) return; a.exercises.splice(i, 1); a.cur = null; save(); return renderList();
    case 'add-ex': return openPicker((id) => { a.exercises.push(newExEntry(id, { rid: a.routineId })); a.cur = { i: a.exercises.length - 1, j: 0 }; save(); renderGym(); });
    // Editor de rutinas
    case 'r-day': { const d = Number(b.dataset.d); editing.days = editing.days.includes(d) ? editing.days.filter((x) => x !== d) : [...editing.days, d]; return renderEditor(); }
    case 'r-add': return openPicker((id) => { const prev = editing.items[editing.items.length - 1]; editing.items.push({ exId: id, sets: 3, reps: prev ? prev.reps : '8-12', rest: 120 }); renderEditor(); });
    case 'r-up': case 'r-down': {
      const to = act === 'r-up' ? k - 1 : k + 1;
      if (to < 0 || to >= editing.items.length) return;
      [editing.items[k], editing.items[to]] = [editing.items[to], editing.items[k]]; return renderEditor();
    }
    case 'r-rm': editing.items.splice(k, 1); if (editing.items.length) editing.items[editing.items.length - 1].ss = false; return renderEditor();
    case 'r-flag': { const it = editing.items[k], f = b.dataset.f; it[f] = !it[f]; return renderEditor(); }
    case 'r-save': {
      editing.name = $('#r-name').value.trim();
      if (!editing.name) { toast('Ponle nombre a la rutina'); $('#r-name').focus(); return; }
      if (!editing.items.length) { toast('Añade al menos un ejercicio'); return; }
      editing.items.forEach((it) => { it.sets = Math.min(10, Math.max(1, Number(it.sets) || 3)); });
      // Un día solo puede tener una rutina
      g.routines.forEach((r) => { if (r.id !== editing.id && r.days) r.days = r.days.filter((d) => !editing.days.includes(d)); });
      if (editing.id) g.routines[g.routines.findIndex((r) => r.id === editing.id)] = editing;
      else { editing.id = uid(); g.routines.push(editing); }
      save(); toast('Rutina guardada'); return closeGSheet();
    }
    case 'r-del': if (!sure(b)) return; g.routines = g.routines.filter((r) => r.id !== editing.id); save(); return closeGSheet();
    // Selector
    case 'pm': pickMuscle = pickMuscle === b.dataset.m ? null : b.dataset.m; return renderPicker();
    case 'pick': { const cb = pickCb; closeSheet($('#picker')); pickCb = null; return cb && cb(b.dataset.ex); }
    case 'create-ex': {
      const name = $('#picker-q').value.trim(); if (!name) return;
      const id = 'c-' + uid();
      g.custom[id] = { id, name: cap(name), prim: [$('#new-ex-m').value], sec: [], bw: $('#new-ex-bw').checked, inc: 2.5 };
      save();
      const cb = pickCb; closeSheet($('#picker')); pickCb = null; return cb && cb(id);
    }
  }
});
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (t.classList.contains('set-in')) {
    const r = t.closest('.set'), a = G().active; if (!a) return;
    a.exercises[Number(r.dataset.i)].sets[Number(r.dataset.j)][t.dataset.k] = t.value; save();
  } else if (t.dataset.rf && editing) {
    const it = editing.items[Number(t.dataset.k)], rf = t.dataset.rf;
    if (rf === 'rmin' || rf === 'rmax') {
      const [lo = '', hi = ''] = String(it.reps ?? '').split('-'), v = t.value.replace(/\D/g, '');
      const nlo = rf === 'rmin' ? v : lo, nhi = rf === 'rmax' ? v : hi;
      it.reps = nlo && nhi && nhi !== nlo ? `${nlo}-${nhi}` : nlo || nhi;
    } else it[rf] = rf === 'rest' ? Number(t.value) : rf === 'inc' ? num(t.value) : t.value;
    if (rf === 'kg') it.kgSince = Date.now();
  }
  else if (t.id === 'r-name' && editing) editing.name = t.value;
});
document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (t.tagName === 'SELECT' && t.dataset.rf === 'rest' && editing) editing.items[Number(t.dataset.k)].rest = Number(t.value);
  if (t.dataset.gRest != null && G().active) { G().active.exercises[Number(t.dataset.gRest)].rest = Number(t.value); save(); }
});

/* ---------- Importar rutinas desde un archivo ---------- */
// Archivo {rutinas: [{nombre, dias: [1..6,0], ejercicios: [{ejercicio, series, reps, descanso, kg, nota}]}]}.
// Una rutina con el mismo nombre se sustituye conservando su id, así su historial sigue comparándose con ella.
function importRoutines(d) {
  const list = d.rutinas || d.routines;
  if (!Array.isArray(list) || !list.length) throw new Error('formato');
  const g = G(), unknown = [];
  const byName = (n) => CATALOG[slug(n)] || Object.values(g.custom).find((c) => slug(c.name) === slug(n));
  const parsed = list.map((r) => {
    const items = (r.ejercicios || r.items || []).map((it) => {
      const ex = it.exId ? exById(it.exId) : byName(it.ejercicio || '');
      if (!ex || ex.name === 'Ejercicio borrado') { unknown.push(it.ejercicio || it.exId); return null; }
      const o = { exId: ex.id, sets: Math.min(10, Math.max(1, Number(it.series ?? it.sets) || 3)), reps: String(it.reps ?? ''), rest: Number(it.descanso ?? it.rest) || 120 };
      if (num(it.kg) != null) o.kg = num(it.kg);
      if (it.nota || it.note) o.note = String(it.nota || it.note);
      if (num(it.salto ?? it.inc)) o.inc = num(it.salto ?? it.inc);
      if (it.discos || it.plates) o.plates = true;
      if (it.superserie || it.ss) o.ss = true;
      return o;
    }).filter(Boolean);
    return { name: String(r.nombre || r.name || '').trim(), days: (r.dias || r.days || []).map(Number).filter((x) => x >= 0 && x <= 6), items };
  });
  if (unknown.length) throw new Error('Ejercicios que no conozco: ' + unknown.join(', '));
  if (parsed.some((r) => !r.name || !r.items.length)) throw new Error('formato');
  parsed.forEach((r) => {
    const old = g.routines.find((x) => norm(x.name) === norm(r.name));
    g.routines.forEach((x) => { if (x !== old && x.days) x.days = x.days.filter((dd) => !r.days.includes(dd)); });
    // El peso de partida solo vuelve a mandar en los ejercicios cuyo peso ha cambiado en el archivo
    r.items.forEach((it) => {
      const was = old && old.items.find((x) => x.exId === it.exId);
      it.kgSince = was && num(was.kg) === num(it.kg) ? (was.kgSince ?? old.kgSince ?? 0) : Date.now();
    });
    if (old) { Object.assign(old, { name: r.name, days: r.days, items: r.items }); delete old.kgSince; }
    else g.routines.push({ id: uid(), ...r });
  });
  save();
  if (!$('#view-gym').hidden) renderGym();
  return parsed.length;
}

/* ---------- Arranque ---------- */

G();
renderHoy();
if (G().active) show('gym');
tick();
