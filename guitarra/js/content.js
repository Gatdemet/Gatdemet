// Contenido de la ruta de aprendizaje. Primera entrega: niveles 0 a 3.
// En las preguntas, la primera opción es la correcta (se mezclan al mostrar).
// {mastil} y {rasgueo} se reemplazan según el modo diestro/zurdo.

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
  { id: 4, title: 'Sistema CAGED', soon: true },
  { id: 5, title: 'Escala mayor, menor y relativas', soon: true },
  { id: 6, title: 'Modos', soon: true },
  { id: 7, title: 'Tonalidades y armonía', soon: true },
  { id: 8, title: 'Improvisación', soon: true },
];

export const findLesson = id => { for (const l of LEVELS) for (const x of l.lessons || []) if (x.id === id) return { level: l, lesson: x }; return null; };
export const findExercise = id => { for (const l of LEVELS) for (const x of l.exercises || []) if (x.id === id) return { level: l, exercise: x }; return null; };
