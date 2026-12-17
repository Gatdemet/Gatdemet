# Guitarra: un patrón, todas las tonalidades — Segunda entrega

App web instalable (PWA) para aprender guitarra. Funciona sin conexión una vez instalada.

## Incluye
- Diapasón completo (21 a 24 trastes), modo diestro y zurdo, escalas por nota o por modo y nota,
  notas o grados, formas 1 a 5 de la pentatónica, mover el patrón, comparar escalas, sonido y pista de acompañamiento.
- Afinador por micrófono o por entrada USB (OTG), con selección de entrada.
- Metrónomo (40 a 220 BPM, 2/4, 3/4, 4/4, 6/8) con patrones de rasgueo.
- Diccionario de acordes: 12 raíces × mayor, menor, 7, m7 y maj7, con digitación abierta y cejillas (formas E y A).
- Formas CAGED en el diapasón (todas o una), con su forma de pentatónica correspondiente.
- Acordes en la forma: con una forma CAGED elegida, lista los acordes de la tonalidad que caben en esa zona
  (completos con forma CAGED, tríadas de 3 cuerdas y acordes con 7ª de 4 cuerdas). Al tocar uno se marca en el
  diapasón con su función (R, 3, 5, 7); al tocar una nota del diapasón se filtran los acordes que la contienen;
  progresiones I–IV–V–I, vi–IV–I–V, ii–V–I e I–vi–IV–V tocadas dentro de la zona.
- Niveles 0 a 8: 44 lecciones con mini prueba y 40 ejercicios: detección de notas, entrenamiento auditivo
  (modos y progresiones), pistas de acompañamiento, blues de 12 compases e improvisación con notas del acorde.
- Solos en 3D: mástil en perspectiva con las notas que avanzan hacia su traste. 4 solos originales (blues en La,
  formas 1 y 2, Re dórico, Do mayor) y editor para pegar tablaturas propias. Velocidad, bucle por compases, sonido,
  pista, clic, etiqueta (traste, nota o grado), forma de pentatónica y detección (puntuar o esperar la nota).
- Modo bajo (4 y 5 cuerdas), se elige al inicio, en Aprender o en Ajustes. Ruta propia de 8 niveles (0 a 7):
  33 lecciones y 30 ejercicios (notas, pulso, raíz-quinta-octava, arpegios, escala mayor, blues y walking bass).
  En modo bajo, Acordes pasa a ser un diccionario de arpegios y el diapasón muestra los arpegios de la tonalidad
  en vez de las formas CAGED. Afinador, diapasón y detección se ajustan al instrumento. 2 líneas de bajo en 3D.
- Plan "Improvisa sobre un blues en 4 semanas" (guitarra): 20 sesiones de unos 15 minutos (5 por semana) con
  lecciones, ejercicios y solos existentes, avance según calendario y un desafío final con detección: 2 vueltas del
  blues en La; se cumple con al menos 30 notas, 80 % dentro de la escala o del acorde y la mitad de los compases
  empezando en nota del acorde. Al cumplirlo queda un logro que se puede compartir.
- Pedal de control: MIDI por USB (Web MIDI) o pasapáginas Bluetooth (teclas), con asignación por aprendizaje.
- Monitoreo en vivo (experimental) y medición de latencia de ida y vuelta.
- Progreso, minutos de práctica y racha guardados en el teléfono, con respaldo: Ajustes → "Descargar respaldo"
  (archivo .json con progreso, ajustes y tablaturas) y "Restaurar respaldo". Recordatorio en Aprender cada 30 días.
- "¿Ya tocas?": al inicio y en Aprender, elige un punto de partida (guitarra: niveles 0, 2, 4 o 7; bajo: 0, 3, 4 o 6)
  y salta con la prueba de ubicación.
- Improvisar sobre pistas (`#/pistas`, gratis, solo guitarra): 8 progresiones (blues, blues menor, pop, balada, rock en menor, cadencia andaluza, vamp dórico, ii–V–I) en cualquier tonalidad; el diapasón marca la escala y enciende en naranja las notas del acorde que suena; con "Escuchar y medir" cuenta notas, % dentro de la escala o del acorde y compases que empiezan en nota del acorde, y guarda el mejor resultado por progresión.
- Mis improvisaciones (`#/impros`): con "Guardar grabación", cada toma sobre una pista guarda el audio (pista + guitarra) y las notas detectadas, solo en el teléfono (IndexedDB; no entra en el respaldo). Con el desbloqueo, una toma se convierte en tablatura (semicorcheas, digitación que prefiere la forma usada) en "Mis tablaturas", alineada con los acordes de la pista.
- Compartir video (gratis): desde "Mis improvisaciones" se genera en el teléfono un video vertical 720×1280 a 30 cuadros/s con el diapasón (escala, notas del acorde y la nota tocada) sobre el audio grabado, máximo 90 s. Formato: MP4 H.264 + AAC si el navegador lo graba (Chrome 126+), si no H.264 + Opus o WebM. Se comparte con la hoja nativa de Android (Web Share con archivos) o se descarga.
- Acordes (gratis, guitarra), tres modos:
  - Diccionario: mayor, menor, 7, m7, maj7, add9, sus2, sus4, 5 y disminuido en las 12 tónicas, con inversiones (otra nota del acorde en el bajo, p. ej. C/G). Las formas abiertas y cejillas conocidas vienen fijas; el resto de digitaciones las calcula la app (`genVoicings` en theory.js: 3 a 6 cuerdas vecinas, solo notas del acorde, bajo pedido en la nota más grave, máx. 4 dedos y 4 trastes).
  - De la tonalidad: los 7 acordes básicos o "con color" (I y IV add9 o sus2, ii-iii-vi m7, V sus4, vii°), con digitaciones, inversiones y 5 progresiones para escuchar.
  - Tríadas por cuerdas: las 7 tríadas de la tonalidad con raíz en la 5ª o 4ª cuerda, abiertas (R-5-3 saltando una cuerda) o cerradas, sobre el diapasón y para recorrer.
- Desbloqueo completo (pago único con Google Play, solo en la app Android): pantalla `#/desbloquear` con precio,
  compra y "Restaurar compra". Gratis: niveles, herramientas, diapasón por nota con formas de la pentatónica,
  la forma CAGED E, la semana 1 del plan y un solo 3D de muestra. De pago: modos, las demás formas CAGED, acordes
  en la forma, comparar escalas, el resto de los solos 3D y tablaturas propias, arpegios en el diapasón del bajo y
  las semanas 2 a 4 del plan con el desafío. Detalle en `android/GUIA_GOOGLE_PLAY.md` y `android/servidor/LEEME.md`.

## Cómo probarla en el computador
    python3 -m http.server 8765
y abrir http://localhost:8765

## Cómo instalarla en Android
Debe publicarse en un sitio con HTTPS (por ejemplo GitHub Pages). Luego, en Chrome para Android:
menú ⋮ → "Instalar app" o "Agregar a la pantalla principal".

## Pendiente de verificar con equipo real
Detección con guitarra y bajo reales, entrada y salida por USB OTG, pedal MIDI y latencia del monitoreo:
se probaron solo con audio simulado en el navegador del computador.
