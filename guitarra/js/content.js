// Contenido de la ruta de aprendizaje: niveles 0 a 8.
// En las preguntas, la primera opción es la correcta (se mezclan al mostrar).
// {mastil} y {rasgueo} se reemplazan según el modo diestro/zurdo.

import { LEVELS_BAJO } from './content_bajo.js';

export const LEVELS = [
  {
    id: 0,
    title: 'Fundamentos',
    goal: 'Tener la guitarra afinada y saber leer diagramas.',
    lessons: [
      {
        id: '0-1', title: 'Partes de la guitarra',
        body: `<p>Conocer las partes te ayuda a entender las instrucciones de cada lección.</p>
<ul>
<li><b>Cabeza y clavijas:</b> las clavijas tensan o aflojan cada cuerda para afinarla.</li>
<li><b>Cejuela:</b> pieza donde se apoyan las cuerdas al comienzo del mástil.</li>
<li><b>Mástil y diapasón:</b> el diapasón es la cara del mástil donde se pisan las notas.</li>
<li><b>Trastes:</b> barras metálicas que dividen el diapasón. Cada espacio entre trastes es una nota.</li>
<li><b>Cuerpo y puente:</b> el puente sujeta las cuerdas en el cuerpo.</li>
<li><b>Boca o pastillas:</b> la boca proyecta el sonido en la acústica; las pastillas lo captan en la eléctrica.</li>
</ul>`,
        quiz: [
          { q: '¿Para qué sirven las clavijas?', options: ['Para afinar las cuerdas', 'Para subir el volumen', 'Para sujetar la correa'] },
          { q: '¿Qué son los trastes?', options: ['Barras metálicas que dividen el diapasón en notas', 'Las cuerdas más gruesas', 'Los botones de la guitarra eléctrica'] },
          { q: '¿Cómo se llama la pieza donde se apoyan las cuerdas al comienzo del mástil?', options: ['Cejuela', 'Puente', 'Boca'] },
        ],
      },
      {
        id: '0-2', title: 'Postura y manos',
        body: `<p>Siéntate derecho, con la guitarra apoyada en la pierna y el mástil levemente hacia arriba.</p>
<ul>
<li><b>Mano del mástil ({mastil}):</b> pisa las cuerdas. Los dedos se numeran: <b>1</b> índice, <b>2</b> medio, <b>3</b> anular, <b>4</b> meñique. El pulgar va detrás del mástil.</li>
<li><b>Mano de rasgueo ({rasgueo}):</b> toca las cuerdas con los dedos o una uñeta, sobre la boca o las pastillas.</li>
<li>Pisa con la <b>punta del dedo</b>, justo <b>detrás del traste</b>, sin apagar las cuerdas vecinas.</li>
</ul>
<p>Puedes cambiar entre modo diestro y zurdo en Ajustes.</p>`,
        quiz: [
          { q: '¿Qué dedo es el número 3?', options: ['Anular', 'Medio', 'Meñique'] },
          { q: '¿Dónde conviene pisar una nota?', options: ['Justo detrás del traste', 'Encima de la barra del traste', 'Lo más lejos posible del traste'] },
          { q: '¿Con qué parte del dedo se pisa?', options: ['Con la punta', 'Con el dedo estirado y plano', 'Con la uña'] },
        ],
      },
      {
        id: '0-3', title: 'Las seis cuerdas',
        body: `<p>Las cuerdas se numeran de la más delgada (1ª) a la más gruesa (6ª). Al aire, en afinación estándar, suenan así:</p>
<ul>
<li><b>6ª:</b> Mi (E) grave</li><li><b>5ª:</b> La (A)</li><li><b>4ª:</b> Re (D)</li>
<li><b>3ª:</b> Sol (G)</li><li><b>2ª:</b> Si (B)</li><li><b>1ª:</b> Mi (E) aguda</li>
</ul>
<p>Toca cada cuerda en el diapasón de abajo para escucharla. La 1ª está arriba y la 6ª abajo, como en una tablatura.</p>`,
        demo: [{ type: 'strings' }],
        quiz: [
          { q: '¿Qué nota es la 6ª cuerda al aire?', options: ['Mi (E)', 'La (A)', 'Sol (G)'] },
          { q: '¿Qué nota es la 3ª cuerda al aire?', options: ['Sol (G)', 'Re (D)', 'Si (B)'] },
          { q: '¿Cuál es la 1ª cuerda?', options: ['La más delgada y aguda', 'La más gruesa y grave', 'La del medio'] },
          { q: '¿Qué nota es la 2ª cuerda al aire?', options: ['Si (B)', 'Do (C)', 'La (A)'] },
        ],
      },
      {
        id: '0-4', title: 'Diagramas y tablatura',
        body: `<p><b>Diagrama de acorde:</b> las líneas verticales son las cuerdas (6ª a la izquierda en modo diestro) y las horizontales, los trastes. Los puntos indican dónde pisar y el número, con qué dedo. <b>○</b> = cuerda al aire. <b>✕</b> = no se toca.</p>
<p><b>Tablatura:</b> seis líneas, una por cuerda. La línea de <b>arriba es la 1ª</b> y la de <b>abajo, la 6ª</b>. Cada número es el traste que se pisa; <b>0</b> es cuerda al aire. Se lee de izquierda a derecha.</p>`,
        demo: [{ type: 'chords', ids: ['Em'] }, { type: 'tab', steps: [{ s: 4, f: 0 }, { s: 4, f: 1 }, { s: 4, f: 3 }, { s: 5, f: 0 }] }],
        quiz: [
          { q: 'En un diagrama, ¿qué significa ✕ sobre una cuerda?', options: ['Que esa cuerda no se toca', 'Que se toca al aire', 'Que se pisa con el dedo 1'] },
          { q: 'En una tablatura, ¿qué indica un número?', options: ['El traste que se pisa', 'El dedo que se usa', 'Cuántas veces se toca'] },
          { q: 'En una tablatura, ¿qué línea es la 6ª cuerda?', options: ['La de abajo', 'La de arriba', 'La del medio'] },
          { q: 'Un 0 en la tablatura significa…', options: ['Cuerda al aire', 'No tocar', 'Traste 10'] },
        ],
      },
      {
        id: '0-5', title: 'Afinar la guitarra',
        body: `<p>La afinación estándar, de la 6ª a la 1ª, es <b>Mi La Re Sol Si Mi</b>. Frecuencias: 6ª 82,4 Hz · 5ª 110 Hz · 4ª 146,8 Hz · 3ª 196 Hz · 2ª 246,9 Hz · 1ª 329,6 Hz.</p>
<p>Usa el <b>Afinador</b> de la app. Escucha por el micrófono o, si conectas una pedalera o interfaz por USB OTG, por esa entrada.</p>
<ul><li>Si la aguja marca que la nota está <b>baja</b>, tensa la cuerda.</li>
<li>Si está <b>alta</b>, aflójala un poco más de la cuenta y vuelve a subir hasta la nota: así la cuerda se mantiene afinada.</li></ul>`,
        demo: [{ type: 'link', href: '#/afinador', text: 'Abrir el afinador' }],
        quiz: [
          { q: 'Si el afinador marca que la nota está baja, ¿qué haces?', options: ['Tensar la cuerda', 'Aflojar la cuerda', 'Cambiar de cuerda'] },
          { q: '¿Cuál es la afinación estándar desde la 6ª cuerda?', options: ['Mi La Re Sol Si Mi', 'Mi Sol Re La Si Mi', 'Mi La Re Sol Do Mi'] },
          { q: '¿Qué frecuencia tiene la 5ª cuerda al aire?', options: ['110 Hz', '82,4 Hz', '196 Hz'] },
        ],
      },
    ],
    exercises: [
      { id: '0-e1', title: 'Nombra las cuerdas', desc: 'La app te pide una cuerda por su nota; tócala al aire. La app verifica lo que suena.', type: 'listen', gen: 'openStrings', detect: true, hideTargets: true },
      { id: '0-e2', title: 'Afina las 6 cuerdas', desc: 'Afina cada cuerda con el afinador. Se marca cuando la mantienes afinada un segundo.', type: 'tune', detect: true },
      { id: '0-e3', title: 'Lee diagramas', desc: '5 diagramas: indica en qué cuerda y traste va un dedo.', type: 'diagramQuiz' },
      { id: '0-e4', title: 'Primera tablatura', desc: 'Lee la tablatura y tócala nota por nota. Activa el metrónomo a 60 BPM cuando te salga.', type: 'listen', gen: 'firstTab', detect: true, showTab: true, bpm: 60 },
    ],
  },
  {
    id: 1,
    title: 'Acordes abiertos y ritmo',
    goal: 'Cambiar entre acordes básicos a tempo.',
    lessons: [
      {
        id: '1-1', title: 'Mim (Em) y Lam (Am)',
        body: `<p>Dos acordes menores fáciles para empezar.</p>
<ul><li><b>Mim (Em):</b> dedos 2 y 3 en el traste 2 de la 5ª y 4ª cuerda. Suenan las 6 cuerdas.</li>
<li><b>Lam (Am):</b> dedo 1 en el traste 1 de la 2ª; dedos 2 y 3 en el traste 2 de la 4ª y 3ª. La 6ª no se toca.</li></ul>
<p>Toca cada cuerda por separado: si alguna suena apagada, ajusta la punta del dedo.</p>`,
        demo: [{ type: 'chords', ids: ['Em', 'Am'] }],
        quiz: [
          { q: '¿Cuántas cuerdas suenan en Mim (Em)?', options: ['6', '5', '4'] },
          { q: '¿Qué cuerda no se toca en Lam (Am)?', options: ['La 6ª', 'La 5ª', 'La 1ª'] },
          { q: '¿Qué dedos usa Mim (Em) en la digitación de la app?', options: ['2 y 3', '1 y 2', '1, 2 y 3'] },
        ],
      },
      {
        id: '1-2', title: 'Mi (E) y La (A)',
        body: `<ul><li><b>Mi (E):</b> es Mim con el dedo 1 agregado en el traste 1 de la 3ª cuerda (Sol♯).</li>
<li><b>La (A):</b> dedos 1, 2 y 3 en el traste 2 de la 4ª, 3ª y 2ª cuerda. La 6ª no se toca.</li></ul>`,
        demo: [{ type: 'chords', ids: ['E', 'A'] }],
        quiz: [
          { q: '¿Qué agrega Mi (E) respecto de Mim (Em)?', options: ['El dedo 1 en el traste 1 de la 3ª cuerda', 'El dedo 4 en el traste 3 de la 1ª', 'Nada, son iguales'] },
          { q: 'En La (A), ¿en qué traste van los tres dedos?', options: ['En el traste 2', 'En el traste 1', 'En el traste 3'] },
          { q: '¿Qué cuerda no se toca en La (A)?', options: ['La 6ª', 'La 1ª', 'La 4ª'] },
        ],
      },
      {
        id: '1-3', title: 'Re (D), Sol (G) y Do (C)',
        body: `<ul><li><b>Re (D):</b> se toca desde la 4ª cuerda. Dedo 1 en el traste 2 de la 3ª, dedo 3 en el traste 3 de la 2ª, dedo 2 en el traste 2 de la 1ª.</li>
<li><b>Sol (G):</b> dedo 2 en el traste 3 de la 6ª, dedo 1 en el traste 2 de la 5ª, dedo 3 en el traste 3 de la 1ª.</li>
<li><b>Do (C):</b> dedo 3 en el traste 3 de la 5ª, dedo 2 en el traste 2 de la 4ª, dedo 1 en el traste 1 de la 2ª. La 6ª no se toca.</li></ul>`,
        demo: [{ type: 'chords', ids: ['D', 'G', 'C'] }],
        quiz: [
          { q: '¿Desde qué cuerda se toca Re (D)?', options: ['Desde la 4ª', 'Desde la 6ª', 'Desde la 5ª'] },
          { q: '¿Qué cuerda no se toca en Do (C)?', options: ['La 6ª', 'La 1ª', 'La 3ª'] },
          { q: 'En la digitación de la app, ¿qué dedo pisa la 1ª cuerda en Sol (G)?', options: ['El 3', 'El 1', 'El 2'] },
        ],
      },
      {
        id: '1-4', title: 'Pulso y rasgueo',
        body: `<p>El <b>pulso</b> es el golpe regular que marca el metrónomo. En 4/4 hay 4 pulsos por compás.</p>
<ul><li><b>Negras:</b> un rasgueo ↓ por pulso.</li>
<li><b>Corcheas:</b> dos por pulso: ↓ en el pulso y ↑ entre pulsos (en el "y").</li>
<li><b>Patrón ↓ ↓↑ ↑↓↑:</b> en corcheas, saltando dos golpes.</li></ul>
<p>La mano de rasgueo se mueve siempre abajo-arriba como un péndulo, aunque en algunos golpes no toque las cuerdas.</p>`,
        demo: [{ type: 'pattern', pattern: 'folk', chord: 'Em', bpm: 70 }],
        quiz: [
          { q: 'En 4/4 con corcheas, ¿cuántos rasgueos hay por compás?', options: ['8', '4', '6'] },
          { q: 'En corcheas, ¿cuándo va el rasgueo ↑?', options: ['Entre los pulsos (en el "y")', 'En cada pulso', 'Solo al final del compás'] },
          { q: '¿Qué hace la mano en los golpes del patrón que no se tocan?', options: ['Sigue moviéndose sin tocar las cuerdas', 'Se detiene', 'Apaga las cuerdas'] },
        ],
      },
      {
        id: '1-5', title: 'Cambiar de acorde',
        body: `<ul><li>Mira la forma del siguiente acorde antes de cambiar y mueve todos los dedos juntos.</li>
<li><b>Dedos que se quedan:</b> de Lam (Am) a Do (C), los dedos 1 y 2 no se mueven; solo el dedo 3 pasa al traste 3 de la 5ª cuerda.</li>
<li><b>Formas que se repiten:</b> Mi (E) y Lam (Am) tienen la misma forma, desplazada una cuerda.</li>
<li>Practica lento con metrónomo y sube el tempo de a poco.</li></ul>`,
        demo: [{ type: 'chords', ids: ['Am', 'C', 'E'] }],
        quiz: [
          { q: 'Al pasar de Lam (Am) a Do (C), ¿qué dedos no se mueven?', options: ['1 y 2', '2 y 3', 'Ninguno'] },
          { q: '¿Qué tienen en común Mi (E) y Lam (Am)?', options: ['La misma forma, desplazada una cuerda', 'Las mismas notas', 'Nada'] },
          { q: '¿A qué velocidad conviene practicar los cambios al principio?', options: ['Lento, subiendo el metrónomo de a poco', 'Lo más rápido posible', 'Sin metrónomo'] },
        ],
      },
    ],
    exercises: [
      { id: '1-e1', title: 'Acordes cuerda por cuerda', desc: 'Forma cada acorde y toca sus cuerdas una a una, de grave a aguda. La app verifica que ninguna suene apagada.', type: 'listen', gen: 'chordStrings', detect: true },
      { id: '1-e2', title: 'Cambios de un minuto', desc: 'Cambia entre dos acordes durante un minuto y anota cuántos cambios completos hiciste.', type: 'changes', pairs: [['Em', 'Am'], ['G', 'C'], ['D', 'A']] },
      { id: '1-e3', title: 'Rasgueo en negras y corcheas', desc: 'Sobre Mim (Em): ↓ en negras a 60 BPM y luego ↓↑ en corcheas.', type: 'strum', chords: ['Em'], patterns: ['negras', 'corcheas'], bpms: [60] },
      { id: '1-e4', title: 'Patrón ↓ ↓↑ ↑↓↑ con Sol–Do–Re', desc: 'Toca el patrón sobre G–C–D, un compás por acorde. Sube de 60 a 90 BPM.', type: 'strum', chords: ['G', 'C', 'D'], patterns: ['folk'], bpms: [60, 70, 80, 90] },
      { id: '1-e5', title: 'Progresión con acompañamiento', desc: 'Progresión Em–C–G–D completa, con la pista de acompañamiento sonando.', type: 'strum', chords: ['Em', 'C', 'G', 'D'], patterns: ['folk', 'corcheas'], bpms: [70, 80, 90], backing: true },
    ],
  },
  {
    id: 2,
    title: 'El mapa del diapasón',
    goal: 'Ubicar cualquier nota en la 6ª y 5ª cuerda.',
    lessons: [
      {
        id: '2-1', title: 'Tono y semitono',
        body: `<p>Cada traste sube un <b>semitono</b>. Dos trastes son un <b>tono</b>.</p>
<p>Hay 12 notas antes de repetirse: Do, Do♯, Re, Re♯, Mi, Fa, Fa♯, Sol, Sol♯, La, La♯, Si.</p>
<p>Entre <b>Mi–Fa</b> y <b>Si–Do</b> hay solo un semitono: no hay nota intermedia.</p>`,
        quiz: [
          { q: '¿Cuántos trastes son un tono?', options: ['2', '1', '3'] },
          { q: '¿Qué distancia hay entre Mi y Fa?', options: ['Un semitono', 'Un tono', 'Dos tonos'] },
          { q: '¿Cuántas notas distintas hay antes de que se repitan?', options: ['12', '7', '10'] },
        ],
      },
      {
        id: '2-2', title: 'Notas de la 6ª cuerda',
        body: `<p>Notas naturales en la 6ª cuerda: Mi 0 · Fa 1 · Sol 3 · La 5 · Si 7 · Do 8 · Re 10 · Mi 12.</p>
<p>En el traste 12 la cuerda vuelve a Mi, una octava más aguda. Desde ahí todo se repite.</p>`,
        demo: [{ type: 'naturals', s: 0 }],
        quiz: [
          { q: '¿Qué nota está en el traste 5 de la 6ª cuerda?', options: ['La (A)', 'Sol (G)', 'Si (B)'] },
          { q: '¿Qué nota está en el traste 8 de la 6ª cuerda?', options: ['Do (C)', 'Si (B)', 'Re (D)'] },
          { q: '¿Qué nota está en el traste 3 de la 6ª cuerda?', options: ['Sol (G)', 'Fa (F)', 'La (A)'] },
          { q: '¿Qué pasa en el traste 12?', options: ['Vuelve la nota al aire, una octava más aguda', 'No hay nota', 'Suena un semitono más grave'] },
        ],
      },
      {
        id: '2-3', title: 'Notas de la 5ª cuerda',
        body: `<p>Notas naturales en la 5ª cuerda: La 0 · Si 2 · Do 3 · Re 5 · Mi 7 · Fa 8 · Sol 10 · La 12.</p>`,
        demo: [{ type: 'naturals', s: 1 }],
        quiz: [
          { q: '¿En qué traste de la 5ª cuerda está Do (C)?', options: ['3', '2', '5'] },
          { q: '¿Qué nota está en el traste 7 de la 5ª cuerda?', options: ['Mi (E)', 'Re (D)', 'Fa (F)'] },
          { q: '¿En qué traste de la 5ª cuerda está Re (D)?', options: ['5', '4', '7'] },
        ],
      },
      {
        id: '2-4', title: 'Sostenidos y bemoles',
        body: `<p><b>♯ (sostenido)</b> sube un semitono: un traste más. <b>♭ (bemol)</b> baja un semitono: un traste menos.</p>
<p>Una misma nota puede tener dos nombres: Do♯ = Re♭, Fa♯ = Sol♭. Se llaman <b>enarmónicos</b>.</p>`,
        quiz: [
          { q: '¿En qué traste de la 6ª cuerda está Fa♯ (F♯)?', options: ['2', '1', '3'] },
          { q: '¿En qué traste de la 5ª cuerda está Si♭ (B♭)?', options: ['1', '2', '3'] },
          { q: '¿Qué otro nombre tiene Do♯ (C♯)?', options: ['Re♭ (D♭)', 'Si♯ (B♯)', 'Re♯ (D♯)'] },
        ],
      },
      {
        id: '2-5', title: 'Octavas',
        body: `<p>La misma nota más aguda se encuentra con una forma fija:</p>
<ul><li>Desde la <b>6ª o 5ª cuerda</b>: dos cuerdas más abajo (hacia las agudas) y <b>2 trastes</b> más arriba.</li>
<li>Desde la <b>4ª o 3ª cuerda</b>: dos cuerdas más abajo y <b>3 trastes</b> más arriba, porque la 2ª cuerda está afinada distinto.</li></ul>
<p>Ejemplo: La en la 6ª traste 5 → La en la 4ª traste 7.</p>`,
        demo: [{ type: 'octaves' }],
        quiz: [
          { q: '¿Dónde está la octava de La en la 6ª cuerda traste 5?', options: ['4ª cuerda, traste 7', '5ª cuerda, traste 7', '4ª cuerda, traste 5'] },
          { q: '¿Dónde está la octava de Do en la 5ª cuerda traste 3?', options: ['3ª cuerda, traste 5', '4ª cuerda, traste 5', '3ª cuerda, traste 3'] },
          { q: 'Desde la 4ª cuerda hacia la 2ª, ¿cuántos trastes subes para la octava?', options: ['3', '2', '4'] },
        ],
      },
    ],
    exercises: [
      { id: '2-e1', title: 'Encuentra la nota: 6ª cuerda', desc: 'La app dice una nota; tócala en la pantalla sobre la 6ª cuerda. Tienes 60 segundos.', type: 'findNote', strings: [0] },
      { id: '2-e2', title: 'Encuentra la nota: 5ª cuerda', desc: 'El mismo juego en la 5ª cuerda.', type: 'findNote', strings: [1] },
      { id: '2-e3', title: 'Tonos y semitonos en la 6ª', desc: 'Sube por la 6ª cuerda nota natural por nota natural e indica si cada paso es tono o semitono.', type: 'stepQuiz' },
      { id: '2-e4', title: 'Todas las Do (C)', desc: 'Toca todas las Do (C) del diapasón hasta el traste 12, usando octavas.', type: 'listen', gen: 'allC', detect: true },
    ],
  },
  {
    id: 3,
    title: 'Pentatónica: un patrón, todas las tonalidades',
    goal: 'Tocar la pentatónica menor en cualquier tonalidad.',
    lessons: [
      {
        id: '3-1', title: '¿Qué es la pentatónica?',
        body: `<p>Una escala de <b>5 notas</b>. La menor pentatónica tiene: <b>La, Do, Re, Mi, Sol</b>.</p>
<p>Sus grados son 1, ♭3, 4, 5, ♭7. Es la escala más usada para improvisar en rock, blues y pop.</p>`,
        demo: [{ type: 'scale', sel: { by: 'nota', tonicPc: 9, scaleId: 'pent_menor' }, form: null }],
        quiz: [
          { q: '¿Cuántas notas tiene una escala pentatónica?', options: ['5', '7', '6'] },
          { q: '¿Cuáles son las notas de La menor pentatónica?', options: ['La, Do, Re, Mi, Sol', 'La, Si, Do, Re, Mi', 'La, Do, Mi, Fa, Sol'] },
          { q: '¿Qué grados tiene la pentatónica menor?', options: ['1, ♭3, 4, 5, ♭7', '1, 2, 3, 5, 6', '1, 3, 5, 7, 9'] },
        ],
      },
      {
        id: '3-2', title: 'La forma 1',
        body: `<p>La <b>forma 1</b> de La menor pentatónica va del traste 5 al 8, con <b>dos notas por cuerda</b>.</p>
<p>La raíz (La) está en el traste 5 de la <b>6ª cuerda</b>; también en la 4ª (traste 7) y en la 1ª (traste 5). La nota de la 6ª cuerda es la que usarás para ubicar la forma.</p>`,
        demo: [{ type: 'scale', sel: { by: 'nota', tonicPc: 9, scaleId: 'pent_menor' }, form: 0 }],
        quiz: [
          { q: '¿En qué traste empieza la forma 1 de La menor pentatónica?', options: ['5', '3', '7'] },
          { q: '¿Cuántas notas por cuerda tiene la forma 1?', options: ['2', '3', '1'] },
          { q: '¿En qué cuerda está la raíz que usas para ubicar la forma 1?', options: ['En la 6ª', 'En la 3ª', 'En la 2ª'] },
        ],
      },
      {
        id: '3-3', title: 'Mover la forma: todas las tonalidades',
        body: `<p>La forma 1 no cambia: solo cambia el traste donde la pones. La nota de la 6ª cuerda en el primer dedo te dice la tonalidad.</p>
<ul><li>Traste 3 → Sol menor</li><li>Traste 5 → La menor</li><li>Traste 8 → Do menor</li><li>Traste 10 → Re menor</li><li>Traste 0 o 12 → Mi menor</li></ul>
<p>Por eso es clave el Nivel 2: si sabes las notas de la 6ª cuerda, sabes tocar en cualquier tonalidad.</p>`,
        demo: [{ type: 'scale', sel: { by: 'nota', tonicPc: 7, scaleId: 'pent_menor' }, form: 0, movable: true }],
        quiz: [
          { q: 'Si pones la forma 1 en el traste 3, ¿en qué tonalidad estás?', options: ['Sol menor', 'Fa menor', 'La menor'] },
          { q: 'Si pones la forma 1 en el traste 8, ¿en qué tonalidad estás?', options: ['Do menor', 'Si menor', 'Re menor'] },
          { q: 'Si pones la forma 1 en el traste 7, ¿en qué tonalidad estás?', options: ['Si menor', 'La menor', 'Do menor'] },
          { q: '¿En qué traste pones la forma 1 para Re menor?', options: ['10', '5', '12'] },
        ],
      },
      {
        id: '3-4', title: 'La relativa mayor',
        body: `<p>La menor pentatónica y <b>Do mayor pentatónica</b> tienen exactamente las mismas notas: La, Do, Re, Mi, Sol. Son <b>relativas</b>.</p>
<p>Lo que cambia es la nota de reposo. La relativa mayor está <b>3 semitonos arriba</b> de la menor: en la forma 1 de La menor, el Do está en el traste 8 de la 6ª cuerda.</p>`,
        demo: [{ type: 'compare', a: { by: 'nota', tonicPc: 9, scaleId: 'pent_menor' }, b: { by: 'nota', tonicPc: 0, scaleId: 'pent_mayor' } }],
        quiz: [
          { q: '¿Qué escala tiene las mismas notas que La menor pentatónica?', options: ['Do mayor pentatónica', 'La mayor pentatónica', 'Sol mayor pentatónica'] },
          { q: '¿Qué escala tiene las mismas notas que Mi menor pentatónica?', options: ['Sol mayor pentatónica', 'Mi mayor pentatónica', 'Do mayor pentatónica'] },
          { q: '¿A qué distancia de la menor está su relativa mayor?', options: ['3 semitonos arriba', '3 semitonos abajo', '5 semitonos arriba'] },
        ],
      },
      {
        id: '3-5', title: 'Las 5 formas',
        body: `<p>La pentatónica tiene <b>5 formas</b> que cubren todo el diapasón. Cada forma empieza donde termina la anterior: las formas vecinas comparten las notas del borde.</p>
<p>Después del traste 12 las formas se repiten una octava más arriba. Elige cada forma abajo para verla en el mástil.</p>`,
        demo: [{ type: 'scale', sel: { by: 'nota', tonicPc: 9, scaleId: 'pent_menor' }, form: 'pick' }],
        quiz: [
          { q: '¿Cuántas formas tiene la pentatónica?', options: ['5', '3', '7'] },
          { q: '¿Qué pasa con las formas después del traste 12?', options: ['Se repiten una octava más arriba', 'Desaparecen', 'Cambian de tonalidad'] },
          { q: '¿Las formas vecinas comparten notas?', options: ['Sí, las notas del borde', 'No, nunca', 'Solo la raíz'] },
        ],
      },
    ],
    exercises: [
      { id: '3-e1', title: 'Forma 1 de La menor', desc: 'Sube y baja la forma 1 nota por nota. Cuando te salga, actívala con metrónomo a 60 BPM.', type: 'listen', gen: 'box1Am', detect: true, bpm: 60 },
      { id: '3-e2', title: '¿Dónde va la forma 1?', desc: 'La app dice una tonalidad menor; toca en la 6ª cuerda el traste donde empieza la forma 1.', type: 'placeForm' },
      { id: '3-e3', title: 'Tres tonalidades seguidas', desc: 'Forma 1 en La, Sol y Do menor, una tras otra.', type: 'listen', gen: 'threeKeys', detect: true },
      { id: '3-e4', title: 'Conectar formas 1 y 2', desc: 'Sube la forma 1 y baja por la forma 2, avanzando por el mástil.', type: 'listen', gen: 'connect12', detect: true },
      { id: '3-e5', title: 'Las 5 formas de punta a punta', desc: 'Sube cada una de las 5 formas de La menor pentatónica, del traste 5 al 17.', type: 'listen', gen: 'allBoxes', detect: true },
    ],
  },
  {
    id: 4,
    title: 'Sistema CAGED',
    goal: 'Tocar un mismo acorde y su escala en cinco posiciones a lo largo del diapasón.',
    lessons: [
      {
        id: '4-1', title: 'Cinco formas, un acorde',
        body: `<p>Un mismo acorde se puede tocar en 5 lugares del mástil. Cada lugar usa la forma de un acorde abierto: <b>Do (C), La (A), Sol (G), Mi (E) y Re (D)</b>. De ahí viene el nombre CAGED.</p>
<p>Subiendo por el mástil, las formas aparecen en ese orden: C → A → G → E → D, y luego el ciclo se repite. Abajo ves Do mayor en sus cinco formas, cada una con su color.</p>`,
        demo: [{ type: 'caged', root: 0, quality: 'mayor' }],
        quiz: [
          { q: '¿Qué representan las letras C, A, G, E y D?', options: ['Las formas de los acordes abiertos Do, La, Sol, Mi y Re', 'Las notas de la escala de Do mayor', 'Cinco tonalidades distintas'] },
          { q: 'Subiendo por el mástil, ¿qué forma viene después de la forma A?', options: ['G', 'E', 'D'] },
          { q: '¿Cuántas formas tiene el sistema CAGED?', options: ['5', '7', '12'] },
        ],
      },
      {
        id: '4-2', title: 'Formas E y A: las cejillas',
        body: `<ul><li><b>Forma E:</b> la raíz está en la <b>6ª cuerda</b>. Es el acorde de Mi con el dedo 1 haciendo de cejuela. En el traste 1 es Fa; en el traste 3, Sol.</li>
<li><b>Forma A:</b> la raíz está en la <b>5ª cuerda</b>. En el traste 3 es Do; en el traste 5, Re.</li></ul>
<p>Con el Nivel 2 ya sabes las notas de la 6ª y 5ª cuerda: eso te da cualquier acorde mayor o menor con estas dos formas.</p>`,
        demo: [{ type: 'specs', chords: [{ pc: 5, type: 'mayor', prefer: 'E' }, { pc: 7, type: 'mayor', prefer: 'E' }, { pc: 0, type: 'mayor', prefer: 'A' }, { pc: 2, type: 'mayor', prefer: 'A' }] }],
        quiz: [
          { q: '¿En qué cuerda está la raíz de la forma E?', options: ['En la 6ª', 'En la 5ª', 'En la 4ª'] },
          { q: 'Forma A con cejilla en el traste 5: ¿qué acorde es?', options: ['Re (D)', 'Mi (E)', 'Do (C)'] },
          { q: 'Forma E con cejilla en el traste 3: ¿qué acorde es?', options: ['Sol (G)', 'Fa (F)', 'La (A)'] },
        ],
      },
      {
        id: '4-3', title: 'Formas C, G y D',
        body: `<ul><li><b>Forma C:</b> raíz en la 5ª y en la 2ª cuerda.</li>
<li><b>Forma G:</b> raíz en la 6ª, 3ª y 1ª cuerda.</li>
<li><b>Forma D:</b> raíz en la 4ª y 2ª cuerda.</li></ul>
<p>Completas son difíciles de pisar; en la práctica se usan partes de ellas. Lo importante es saber dónde está la raíz para ubicarse.</p>`,
        demo: [{ type: 'caged', root: 0, quality: 'mayor', pick: true }],
        quiz: [
          { q: '¿En qué cuerdas está la raíz de la forma D?', options: ['4ª y 2ª', '6ª y 1ª', '5ª y 3ª'] },
          { q: '¿En qué cuerdas está la raíz de la forma G?', options: ['6ª, 3ª y 1ª', '5ª y 2ª', '4ª y 2ª'] },
          { q: '¿En qué cuerdas está la raíz de la forma C?', options: ['5ª y 2ª', '6ª y 4ª', '4ª y 1ª'] },
        ],
      },
      {
        id: '4-4', title: 'CAGED y la pentatónica',
        body: `<p>Cada forma CAGED coincide con una forma de la pentatónica (numeradas desde la forma 1 de la menor relativa). En Do mayor / La menor:</p>
<table class="tbl"><tr><th>Pentatónica</th><th>Trastes</th><th>CAGED de Do</th><th>CAGED de Lam</th></tr>
<tr><td>1</td><td>5 a 8</td><td>G</td><td>Em</td></tr><tr><td>2</td><td>7 a 10</td><td>E</td><td>Dm</td></tr>
<tr><td>3</td><td>9 a 13</td><td>D</td><td>Cm</td></tr><tr><td>4</td><td>12 a 15</td><td>C</td><td>Am</td></tr>
<tr><td>5</td><td>15 a 17 (o 3 a 5)</td><td>A</td><td>Gm</td></tr></table>
<p>Las notas del acorde quedan siempre dentro de la escala. Para pasar a la escala completa se agregan Fa y Si.</p>`,
        demo: [{ type: 'caged', root: 0, quality: 'mayor', pick: true, withBox: true }],
        quiz: [
          { q: 'En Do mayor, la forma E coincide con la forma … de la pentatónica', options: ['2', '1', '4'] },
          { q: 'En Do mayor, la forma G coincide con la forma … de la pentatónica', options: ['1', '3', '5'] },
          { q: '¿Qué notas se agregan a la pentatónica para tener la escala de Do mayor completa?', options: ['Fa y Si', 'Re y La', 'Mi♭ y Si♭'] },
        ],
      },
      {
        id: '4-5', title: 'CAGED en menor',
        body: `<p>Los acordes menores también tienen cinco formas: <b>Cm, Am, Gm, Em y Dm</b>. Funcionan igual: cada una se mueve por el mástil.</p>
<p>Ejemplo: La menor con cejilla en el traste 5 usa la forma Em, y coincide con la forma 1 de la pentatónica.</p>
<p><b>Ojo:</b> "forma Em" es el nombre de la <b>figura</b> de la mano (la del Mi menor abierto). El acorde que suena es La menor; en el diapasón la franja dice "Forma E".</p>`,
        demo: [{ type: 'caged', root: 9, quality: 'menor', pick: true, withBox: true }],
        quiz: [
          { q: 'La menor con cejilla en el traste 5 usa la forma…', options: ['Em (Mim)', 'Am (Lam)', 'Dm (Rem)'] },
          { q: 'La forma Am de La menor está en…', options: ['La posición abierta', 'El traste 5', 'El traste 12 solamente'] },
          { q: 'La forma Em de La menor coincide con la forma … de la pentatónica', options: ['1', '2', '5'] },
        ],
      },
    ],
    exercises: [
      { id: '4-e1', title: 'Reconoce las formas', desc: 'Mira el diagrama e identifica la forma CAGED o la cuerda de su raíz.', type: 'quizGen', gen: 'cagedId', n: 6 },
      { id: '4-e2', title: 'Do mayor en las cinco formas', desc: 'Toca Do mayor en cada forma, cuerda por cuerda, de la posición abierta hacia arriba.', type: 'listen', gen: 'cagedC', detect: true },
      { id: '4-e3', title: 'Sol mayor en las cinco formas', desc: 'El mismo ejercicio en Sol mayor.', type: 'listen', gen: 'cagedG', detect: true },
      { id: '4-e4', title: 'Acorde y su pentatónica', desc: 'Toca cada forma de Do mayor y luego la forma de pentatónica que le corresponde. Puedes saltar a cada forma.', type: 'listen', gen: 'cagedBox', detect: true },
      { id: '4-e5', title: 'Arpegios de Do mayor', desc: 'Arpegia Do mayor (Do, Mi, Sol) nota por nota dentro de cada forma.', type: 'listen', gen: 'cagedArp', detect: true },
    ],
  },
  {
    id: 5,
    title: 'Escala mayor, menor y relativas',
    goal: 'Entender por qué La menor y Do mayor son "la misma escala".',
    lessons: [
      {
        id: '5-1', title: 'La fórmula de la escala mayor',
        body: `<p>La escala mayor sigue siempre la fórmula <b>T T S T T T S</b> (tono, tono, semitono…).</p>
<p>Do mayor: Do Re Mi Fa Sol La Si Do. No tiene sostenidos ni bemoles. Los semitonos están entre los grados 3–4 (Mi–Fa) y 7–8 (Si–Do).</p>`,
        quiz: [
          { q: '¿Cuál es la fórmula de la escala mayor?', options: ['T T S T T T S', 'T S T T S T T', 'T T T S T T S'] },
          { q: '¿Entre qué grados hay semitonos en la escala mayor?', options: ['3–4 y 7–8', '2–3 y 5–6', '1–2 y 4–5'] },
          { q: '¿Cuántas notas distintas tiene la escala mayor?', options: ['7', '5', '8'] },
        ],
      },
      {
        id: '5-2', title: 'Escala mayor en una posición',
        body: `<p>Con la raíz en la 6ª cuerda, la escala mayor cabe en una posición de cuatro trastes y cubre dos octavas. Do mayor empieza en el traste 8.</p>
<p>Como siempre, la forma se mueve: en el traste 3 es Sol mayor; en el traste 5, La mayor.</p>`,
        demo: [{ type: 'scalepos', tonicPc: 0, scaleId: 'mayor', start: 8 }],
        quiz: [
          { q: '¿Cuántas octavas cubre esta posición?', options: ['2', '1', '3'] },
          { q: '¿En qué traste de la 6ª cuerda empieza Sol mayor con esta forma?', options: ['3', '5', '7'] },
          { q: '¿En qué traste de la 6ª cuerda empieza La mayor con esta forma?', options: ['5', '7', '2'] },
        ],
      },
      {
        id: '5-3', title: 'La escala menor natural',
        body: `<p>La menor natural sigue la fórmula <b>T S T T S T T</b>. La menor: La Si Do Re Mi Fa Sol.</p>
<p>Sus grados son 1, 2, ♭3, 4, 5, ♭6, ♭7: comparada con la mayor de la misma raíz, bajan el 3º, el 6º y el 7º.</p>`,
        demo: [{ type: 'scalepos', tonicPc: 9, scaleId: 'menor', start: 5 }],
        quiz: [
          { q: '¿Cuál es la fórmula de la escala menor natural?', options: ['T S T T S T T', 'T T S T T T S', 'S T T S T T T'] },
          { q: 'Respecto de la mayor de la misma raíz, ¿qué grados baja la menor natural?', options: ['3º, 6º y 7º', '2º, 4º y 5º', 'Solo el 3º'] },
          { q: '¿Qué notas tiene La menor natural?', options: ['La Si Do Re Mi Fa Sol', 'La Si Do♯ Re Mi Fa♯ Sol♯', 'La Do Re Mi Sol'] },
        ],
      },
      {
        id: '5-4', title: 'Escalas relativas',
        body: `<p>La menor y Do mayor tienen las mismas 7 notas: son <b>relativas</b>. Cambia la nota de reposo.</p>
<p>La relativa menor está <b>3 semitonos abajo</b> de la mayor: Do → La, Sol → Mi, Re → Si, Fa → Re.</p>`,
        demo: [{ type: 'compare', a: { by: 'nota', tonicPc: 0, scaleId: 'mayor' }, b: { by: 'nota', tonicPc: 9, scaleId: 'menor' } }],
        quiz: [
          { q: '¿Cuál es la relativa menor de Sol mayor?', options: ['Mi menor', 'Sol menor', 'Si menor'] },
          { q: '¿Cuál es la relativa menor de Re mayor?', options: ['Si menor', 'Re menor', 'Fa♯ menor'] },
          { q: '¿Cuál es la relativa mayor de Re menor?', options: ['Fa mayor', 'Re mayor', 'Si♭ mayor'] },
        ],
      },
      {
        id: '5-5', title: 'De la pentatónica a la escala completa',
        body: `<p>La menor pentatónica (La Do Re Mi Sol) + <b>Si y Fa</b> = La menor natural. En grados de la menor se agregan el 2 y el ♭6.</p>
<p>Do mayor pentatónica (Do Re Mi Sol La) + <b>Fa y Si</b> = Do mayor. En grados de la mayor se agregan el 4 y el 7.</p>`,
        demo: [{ type: 'compare', a: { by: 'nota', tonicPc: 9, scaleId: 'pent_menor' }, b: { by: 'nota', tonicPc: 9, scaleId: 'menor' } }],
        quiz: [
          { q: '¿Qué notas se agregan a La menor pentatónica para obtener La menor natural?', options: ['Si y Fa', 'Do y Mi', 'Fa♯ y Do♯'] },
          { q: 'En grados de la escala menor, ¿cuáles se agregan?', options: ['2 y ♭6', '4 y 7', '♭3 y 5'] },
          { q: 'En grados de la escala mayor, ¿cuáles se agregan a la pentatónica mayor?', options: ['4 y 7', '2 y 6', '3 y 5'] },
        ],
      },
    ],
    exercises: [
      { id: '5-e1', title: 'Do mayor en una posición', desc: 'Sube la escala de Do mayor desde el traste 8 de la 6ª cuerda. Luego actívala con metrónomo a 60 BPM.', type: 'listen', gen: 'majorPos', detect: true, bpm: 60 },
      { id: '5-e2', title: 'Completa la forma 1', desc: 'Toca La menor natural en la posición de la forma 1: la pentatónica más Si y Fa.', type: 'listen', gen: 'pentToFull', detect: true },
      { id: '5-e3', title: 'Encuentra la relativa', desc: 'Dada una tonalidad, elige su relativa.', type: 'quizGen', gen: 'relativeMinor', n: 6 },
      { id: '5-e4', title: 'Misma escala, otra nota de reposo', desc: 'Toca las notas de Do mayor sobre una pista en Do y luego sobre una pista en La menor. Termina las frases en la nota resaltada y escucha cómo cambia el reposo.', type: 'backing', options: [
        { label: 'Pista en Do mayor', sel: { by: 'nota', tonicPc: 0, scaleId: 'mayor' }, chord: { pc: 0, type: 'mayor' } },
        { label: 'Pista en La menor', sel: { by: 'nota', tonicPc: 9, scaleId: 'menor' }, chord: { pc: 9, type: 'menor' } }] },
    ],
  },
  {
    id: 6,
    title: 'Modos',
    goal: 'Usar los 7 modos sin memorizar 7 escalas nuevas.',
    lessons: [
      {
        id: '6-1', title: '¿Qué es un modo?',
        body: `<p>Un modo es la misma escala mayor tocada desde otra nota de partida. Con las notas de Do mayor:</p>
<ul><li>Desde Do: <b>jónico</b> (la escala mayor)</li><li>Desde Re: <b>dórico</b></li><li>Desde Mi: <b>frigio</b></li><li>Desde Fa: <b>lidio</b></li><li>Desde Sol: <b>mixolidio</b></li><li>Desde La: <b>eólico</b> (la menor natural)</li><li>Desde Si: <b>locrio</b></li></ul>
<p>Re dórico, La menor y Do mayor tienen las mismas notas. Lo que cambia es la nota de reposo y el acorde de fondo.</p>`,
        demo: [{ type: 'compare', a: { by: 'modo', tonicPc: 2, modeIdx: 1 }, b: { by: 'modo', tonicPc: 9, modeIdx: 5 } }],
        quiz: [
          { q: '¿Qué notas tiene Re dórico?', options: ['Las mismas que Do mayor', 'Las mismas que Re mayor', 'Las mismas que Re menor natural'] },
          { q: '¿Qué cambia entre La eólico y Re dórico?', options: ['La nota de reposo', 'Las notas', 'La cantidad de notas'] },
          { q: '¿Qué modo obtienes al tocar las notas de Do mayor desde Sol?', options: ['Mixolidio', 'Lidio', 'Dórico'] },
        ],
      },
      {
        id: '6-2', title: 'Modos de sonido mayor',
        body: `<p>Jónico, lidio y mixolidio tienen 3ª mayor. Se distinguen por una nota:</p>
<ul><li><b>Jónico:</b> 1 2 3 4 5 6 7 (la escala mayor).</li><li><b>Lidio:</b> igual, pero con <b>♯4</b>.</li><li><b>Mixolidio:</b> igual, pero con <b>♭7</b>.</li></ul>`,
        demo: [{ type: 'compare', a: { by: 'modo', tonicPc: 7, modeIdx: 4 }, b: { by: 'modo', tonicPc: 7, modeIdx: 0 } }],
        quiz: [
          { q: '¿Cuál es la nota característica del lidio?', options: ['♯4', '♭7', '♭2'] },
          { q: '¿Cuál es la nota característica del mixolidio?', options: ['♭7', '♯4', '♭3'] },
          { q: '¿Las notas de qué escala mayor usa Sol mixolidio?', options: ['Do mayor', 'Sol mayor', 'Re mayor'] },
        ],
      },
      {
        id: '6-3', title: 'Modos de sonido menor',
        body: `<p>Dórico, frigio, eólico y locrio tienen 3ª menor:</p>
<ul><li><b>Eólico:</b> 1 2 ♭3 4 5 ♭6 ♭7 (la menor natural).</li><li><b>Dórico:</b> como el eólico, pero con <b>6 natural</b>.</li>
<li><b>Frigio:</b> como el eólico, pero con <b>♭2</b>.</li><li><b>Locrio:</b> ♭2 y además <b>♭5</b>.</li></ul>`,
        demo: [{ type: 'compare', a: { by: 'modo', tonicPc: 9, modeIdx: 1 }, b: { by: 'modo', tonicPc: 9, modeIdx: 5 } }],
        quiz: [
          { q: '¿Qué diferencia al dórico del eólico?', options: ['El dórico tiene 6 natural', 'El dórico tiene ♭2', 'El dórico tiene 3ª mayor'] },
          { q: '¿Cuál es la nota característica del frigio?', options: ['♭2', '♯4', '6 natural'] },
          { q: '¿Qué modo tiene ♭5?', options: ['Locrio', 'Dórico', 'Mixolidio'] },
        ],
      },
      {
        id: '6-4', title: 'Mover un modo',
        body: `<p>Un modo también es un patrón móvil. Re dórico con raíz en la 6ª cuerda está en el traste 10; si lo bajas 5 trastes es La dórico, y si lo subes 2 trastes es Mi dórico.</p>
<p>Mi dórico usa las notas de Re mayor, igual que Re dórico usa las de Do mayor.</p>`,
        demo: [{ type: 'scale', sel: { by: 'modo', tonicPc: 2, modeIdx: 1 }, form: null, movable: true }],
        quiz: [
          { q: 'Para pasar de Re dórico a Mi dórico, ¿cuántos trastes subes?', options: ['2', '1', '3'] },
          { q: '¿Las notas de qué escala mayor usa Mi dórico?', options: ['Re mayor', 'Mi mayor', 'Do mayor'] },
          { q: 'De Re dórico a La dórico, ¿cuántos trastes subes?', options: ['7', '5', '2'] },
        ],
      },
      {
        id: '6-5', title: 'Encontrar la escala madre',
        body: `<p>Para tocar un modo, busca la escala mayor de la que sale (la escala madre):</p>
<ul><li><b>Dórico:</b> la mayor un tono abajo (Re dórico → Do).</li><li><b>Frigio:</b> dos tonos abajo (Mi frigio → Do).</li>
<li><b>Lidio:</b> dos tonos y medio abajo (Fa lidio → Do).</li><li><b>Mixolidio:</b> dos tonos y medio arriba (Sol mixolidio → Do).</li>
<li><b>Eólico:</b> un tono y medio arriba (La eólico → Do).</li><li><b>Locrio:</b> un semitono arriba (Si locrio → Do).</li></ul>
<p>En el Diapasón, elige "Por modo y nota" y la app te muestra la escala madre.</p>`,
        quiz: [
          { q: '¿Cuál es la escala madre de La dórico?', options: ['Sol mayor', 'La mayor', 'Do mayor'] },
          { q: '¿Cuál es la escala madre de Mi frigio?', options: ['Do mayor', 'Mi mayor', 'La mayor'] },
          { q: '¿Cuál es la escala madre de Si mixolidio?', options: ['Mi mayor', 'Si mayor', 'Fa♯ mayor'] },
        ],
      },
    ],
    exercises: [
      { id: '6-e1', title: 'Nombra el modo', desc: 'Con las notas de una escala mayor, ¿qué modo sale desde cada nota?', type: 'quizGen', gen: 'modeNames', n: 7 },
      { id: '6-e2', title: 'La eólico y Re dórico', desc: 'Toca las mismas notas sobre una pista en Lam y luego en Rem. Escucha el carácter de cada modo.', type: 'backing', options: [
        { label: 'La eólico (pista Lam)', sel: { by: 'modo', tonicPc: 9, modeIdx: 5 }, chord: { pc: 9, type: 'menor' } },
        { label: 'Re dórico (pista Rem)', sel: { by: 'modo', tonicPc: 2, modeIdx: 1 }, chord: { pc: 2, type: 'menor' } }] },
      { id: '6-e3', title: 'Mueve el dórico', desc: 'Re dórico, luego Mi dórico (2 trastes más arriba), La dórico y Sol dórico. Una octava cada uno.', type: 'listen', gen: 'dorianMove', detect: true },
      { id: '6-e4', title: '¿Qué modo suena?', desc: 'Escucha la escala sobre su pista y elige si es dórica, mixolidia o eólica.', type: 'quizGen', gen: 'earModes', n: 6 },
    ],
  },
  {
    id: 7,
    title: 'Tonalidades y armonía',
    goal: 'Saber qué acordes pertenecen a una tonalidad.',
    lessons: [
      {
        id: '7-1', title: 'Los acordes de la escala mayor',
        body: `<p>Si sobre cada nota de la escala apilas terceras (una nota sí, una no), obtienes sus acordes. En Do mayor:</p>
<p><b>I</b> Do · <b>ii</b> Rem · <b>iii</b> Mim · <b>IV</b> Fa · <b>V</b> Sol · <b>vi</b> Lam · <b>vii°</b> Si°</p>
<p>El patrón se repite en todas las tonalidades mayores: mayor, menor, menor, mayor, mayor, menor, disminuido.</p>`,
        demo: [{ type: 'progression', key: 0, degrees: [0, 1, 2, 3, 4, 5, 6] }],
        quiz: [
          { q: 'En Do mayor, ¿qué acorde es el grado vi?', options: ['La menor', 'La mayor', 'Si disminuido'] },
          { q: 'En Do mayor, ¿qué acorde es el grado IV?', options: ['Fa mayor', 'Fa menor', 'Sol mayor'] },
          { q: '¿Qué tipo de acorde es el grado ii en una tonalidad mayor?', options: ['Menor', 'Mayor', 'Disminuido'] },
          { q: '¿Qué tipo de acorde es el grado vii°?', options: ['Disminuido', 'Mayor', 'Menor'] },
        ],
      },
      {
        id: '7-2', title: 'Progresiones comunes',
        body: `<ul><li><b>I–IV–V:</b> en Do, Do–Fa–Sol. Base del rock y el blues.</li>
<li><b>vi–IV–I–V:</b> en Do, Lam–Fa–Do–Sol. Muy usada en pop.</li>
<li><b>ii–V–I:</b> en Do, Rem–Sol–Do. Muy usada en jazz.</li></ul>
<p>Los números permiten tocar la misma progresión en cualquier tonalidad.</p>`,
        demo: [{ type: 'progression', key: 0, degrees: [0, 3, 4, 0] }, { type: 'progression', key: 0, degrees: [5, 3, 0, 4] }, { type: 'progression', key: 0, degrees: [1, 4, 0] }],
        quiz: [
          { q: 'I–IV–V en Sol mayor es…', options: ['Sol – Do – Re', 'Sol – Re – Mi', 'Sol – Do – Mi'] },
          { q: 'vi–IV–I–V en Do mayor es…', options: ['Lam – Fa – Do – Sol', 'Lam – Sol – Do – Fa', 'Mim – Fa – Do – Sol'] },
          { q: '¿Cuál es el grado V de La mayor?', options: ['Mi mayor', 'Re mayor', 'Fa♯ menor'] },
        ],
      },
      {
        id: '7-3', title: 'Cejillas para cualquier tonalidad',
        body: `<p>Con las formas E y A (Nivel 4) tocas I–IV–V sin mover mucho la mano:</p>
<ul><li>I con forma E en el traste n de la 6ª cuerda.</li><li>IV con forma A en el <b>mismo traste</b> n de la 5ª cuerda.</li><li>V con forma A en el traste <b>n + 2</b>.</li></ul>
<p>Ejemplo en Sol: Sol (forma E, traste 3), Do (forma A, traste 3), Re (forma A, traste 5).</p>`,
        demo: [{ type: 'specs', chords: [{ pc: 7, type: 'mayor', prefer: 'E' }, { pc: 0, type: 'mayor', prefer: 'A' }, { pc: 2, type: 'mayor', prefer: 'A' }] }],
        quiz: [
          { q: 'Si el I está con forma E en el traste 5, ¿dónde va el IV con forma A?', options: ['Traste 5', 'Traste 7', 'Traste 3'] },
          { q: 'Si el I está con forma E en el traste 5, ¿dónde va el V con forma A?', options: ['Traste 7', 'Traste 5', 'Traste 10'] },
          { q: 'Forma E en el traste 5: ¿qué acorde es?', options: ['La (A)', 'Sol (G)', 'Si (B)'] },
        ],
      },
      {
        id: '7-4', title: 'El campo armónico en otras tonalidades',
        body: `<p>El mismo patrón de acordes vale en cualquier tonalidad mayor:</p>
<ul><li><b>Sol mayor:</b> Sol · Lam · Sim · Do · Re · Mim · Fa♯°</li><li><b>Re mayor:</b> Re · Mim · Fa♯m · Sol · La · Sim · Do♯°</li></ul>`,
        demo: [{ type: 'progression', key: 7, degrees: [0, 1, 2, 3, 4, 5, 6] }],
        quiz: [
          { q: 'En Sol mayor, ¿qué acorde es el grado ii?', options: ['La menor', 'La mayor', 'Si menor'] },
          { q: 'En Re mayor, ¿qué acorde es el grado vi?', options: ['Si menor', 'Si mayor', 'Sol mayor'] },
          { q: 'En Re mayor, ¿qué acorde es el grado IV?', options: ['Sol mayor', 'Sol menor', 'La mayor'] },
        ],
      },
    ],
    exercises: [
      { id: '7-e1', title: 'Arma el campo armónico', desc: 'Elige el acorde de cada grado en distintas tonalidades.', type: 'quizGen', gen: 'diatonicChords', n: 7 },
      { id: '7-e2', title: 'I–IV–V con cejillas', desc: 'Toca I–IV–V en Do, Sol y La moviendo las cejillas, cuerda por cuerda.', type: 'listen', gen: 'barreIVV', detect: true },
      { id: '7-e3', title: 'vi–IV–I–V en tres tonalidades', desc: 'La progresión pop en Do, Sol y Re, con pista de acompañamiento.', type: 'strum', patterns: ['folk', 'corcheas'], bpms: [70, 80, 90], backing: true, sets: [
        { label: 'Do', chords: [{ pc: 9, type: 'menor' }, { pc: 5, type: 'mayor', prefer: 'E' }, { pc: 0, type: 'mayor' }, { pc: 7, type: 'mayor' }] },
        { label: 'Sol', chords: [{ pc: 4, type: 'menor' }, { pc: 0, type: 'mayor' }, { pc: 7, type: 'mayor' }, { pc: 2, type: 'mayor' }] },
        { label: 'Re', chords: [{ pc: 11, type: 'menor', prefer: 'A' }, { pc: 7, type: 'mayor' }, { pc: 2, type: 'mayor' }, { pc: 9, type: 'mayor' }] }] },
      { id: '7-e4', title: '¿Qué progresión suena?', desc: 'Escucha una progresión en Do mayor e identifica sus grados.', type: 'quizGen', gen: 'earProgression', n: 5 },
    ],
  },
  {
    id: 8,
    title: 'Improvisación',
    goal: 'Improvisar frases con sentido.',
    lessons: [
      {
        id: '8-1', title: 'El blues de 12 compases',
        body: `<p>El blues usa los acordes I7, IV7 y V7 en 12 compases:</p>
<p><b>I7 I7 I7 I7 · IV7 IV7 I7 I7 · V7 IV7 I7 V7</b></p>
<p>En La: La7 (A7), Re7 (D7) y Mi7 (E7). El último compás (V7) prepara la vuelta al comienzo.</p>`,
        demo: [{ type: 'specs', chords: [{ pc: 9, type: 'dom7' }, { pc: 2, type: 'dom7' }, { pc: 4, type: 'dom7' }] }],
        quiz: [
          { q: '¿Cuántos compases tiene el blues básico?', options: ['12', '8', '16'] },
          { q: '¿Qué acorde suena en el compás 5?', options: ['IV7', 'V7', 'I7'] },
          { q: 'En el blues en La, ¿qué acorde suena en el compás 9?', options: ['Mi7 (E7)', 'Re7 (D7)', 'La7 (A7)'] },
        ],
      },
      {
        id: '8-2', title: 'Pentatónica sobre el blues',
        body: `<p>La menor pentatónica funciona sobre todo el blues en La. Empieza con la forma 1 en el traste 5.</p>
<p>La <b>escala de blues</b> agrega una nota de paso: la ♭5 (Mi♭ en La). Úsala de paso, no para terminar frases.</p>`,
        demo: [{ type: 'scale', sel: { by: 'nota', tonicPc: 9, scaleId: 'blues' }, form: null }],
        quiz: [
          { q: '¿Qué escala funciona sobre todo el blues en La?', options: ['La menor pentatónica', 'La mayor', 'Re dórico'] },
          { q: '¿Qué nota agrega la escala de blues en La?', options: ['Mi♭ (♭5)', 'Si (2)', 'Fa (♭6)'] },
          { q: '¿Cómo conviene usar la nota de blues?', options: ['De paso, sin terminar frases en ella', 'Como nota final de cada frase', 'Nunca'] },
        ],
      },
      {
        id: '8-3', title: 'Apuntar a las notas del acorde',
        body: `<p>Las frases suenan más firmes cuando terminan en una nota del acorde que está sonando:</p>
<ul><li><b>La7 (A7):</b> La, Do♯, Mi, Sol</li><li><b>Re7 (D7):</b> Re, Fa♯, La, Do</li><li><b>Mi7 (E7):</b> Mi, Sol♯, Si, Re</li></ul>
<p>En el ejercicio, el diapasón resalta las notas del acorde de cada compás.</p>`,
        quiz: [
          { q: '¿Qué notas tiene Re7 (D7)?', options: ['Re, Fa♯, La, Do', 'Re, Fa, La, Do', 'Re, Fa♯, La, Do♯'] },
          { q: '¿Cuál es la tercera de Mi7 (E7)?', options: ['Sol♯', 'Sol', 'Si'] },
          { q: '¿Qué notas tiene La7 (A7)?', options: ['La, Do♯, Mi, Sol', 'La, Do, Mi, Sol', 'La, Do♯, Mi, Sol♯'] },
        ],
      },
      {
        id: '8-4', title: 'Pregunta y respuesta',
        body: `<p>Improvisar es conversar: una frase pregunta y otra responde.</p>
<ul><li>Toca una frase corta y deja un silencio.</li><li>Responde repitiendo parte de la frase y cambiando el final.</li><li>Los silencios ayudan a que cada frase se entienda.</li></ul>`,
        quiz: [
          { q: '¿Qué es "pregunta y respuesta"?', options: ['Una frase seguida de otra que le contesta', 'Tocar sin parar', 'Tocar la escala de ida y vuelta'] },
          { q: '¿Para qué sirven los silencios al improvisar?', options: ['Para que las frases se entiendan', 'Para afinar', 'No sirven'] },
          { q: 'Una buena respuesta suele…', options: ['Repetir parte de la frase y cambiar el final', 'Usar notas fuera de la escala', 'Ser mucho más larga'] },
        ],
      },
      {
        id: '8-5', title: 'Improvisar en otra tonalidad',
        body: `<p>Para tocar un blues en otra tonalidad, mueve la forma 1 a la raíz en la 6ª cuerda:</p>
<ul><li>Blues en Mi → traste 0 o 12</li><li>Blues en Sol → traste 3</li><li>Blues en Do → traste 8</li><li>Blues en Re → traste 10</li></ul>`,
        quiz: [
          { q: 'Blues en Sol: ¿en qué traste va la forma 1?', options: ['3', '5', '7'] },
          { q: 'Blues en Re: ¿en qué traste va la forma 1?', options: ['10', '5', '2'] },
          { q: 'Blues en Mi: ¿en qué traste va la forma 1?', options: ['0 o 12', '4', '7'] },
        ],
      },
    ],
    exercises: [
      { id: '8-e1', title: 'Acordes del blues en La', desc: 'Toca los 12 compases con La7, Re7 y Mi7 junto al metrónomo.', type: 'strum', patterns: ['corcheas', 'negras'], bpms: [70, 80, 90], backing: true, sets: [
        { label: 'Blues en La', chords: [9, 9, 9, 9, 2, 2, 9, 9, 4, 2, 9, 4].map(pc => ({ pc, type: 'dom7' })) }] },
      { id: '8-e2', title: 'Improvisa con la forma 1', desc: 'Improvisa con la forma 1 de La menor pentatónica sobre la pista de blues en La.', type: 'improv', keys: [9] },
      { id: '8-e3', title: 'Pregunta y respuesta', desc: 'La app toca una frase corta; responde con otra frase en La menor pentatónica.', type: 'callResponse', detect: true },
      { id: '8-e4', title: 'Termina en notas del acorde', desc: 'Sobre el blues, al empezar cada compás toca una nota del acorde nuevo (resaltada). La app cuenta los aciertos.', type: 'improv', keys: [9], chordTones: true, detect: true },
      { id: '8-e5', title: 'Blues en otra tonalidad', desc: 'Repite la improvisación moviendo la forma 1 a otra tonalidad.', type: 'improv', keys: [4, 7, 0, 2] },
    ],
  },
];

const ALL = () => [...LEVELS, ...LEVELS_BAJO];
export const findLesson = id => { for (const l of ALL()) for (const x of l.lessons || []) if (x.id === id) return { level: l, lesson: x }; return null; };
export const findExercise = id => { for (const l of ALL()) for (const x of l.exercises || []) if (x.id === id) return { level: l, exercise: x }; return null; };
