# Guitarra: un patrón, todas las tonalidades — Primera entrega

App web instalable (PWA) para aprender guitarra. Funciona sin conexión una vez instalada.

## Incluye
- Diapasón completo (21 a 24 trastes), modo diestro y zurdo, escalas por nota o por modo y nota,
  notas o grados, formas 1 a 5 de la pentatónica, mover el patrón, comparar escalas, sonido y pista de acompañamiento.
- Afinador por micrófono o por entrada USB (OTG), con selección de entrada.
- Metrónomo (40 a 220 BPM, 2/4, 3/4, 4/4, 6/8) con patrones de rasgueo.
- Acordes abiertos del Nivel 1 con sonido.
- Niveles 0 a 3: 20 lecciones con mini prueba y 18 ejercicios (varios con detección de notas).
- Progreso, minutos de práctica y racha guardados en el teléfono.

## Cómo probarla en el computador
    python3 -m http.server 8765
y abrir http://localhost:8765

## Cómo instalarla en Android
Debe publicarse en un sitio con HTTPS (por ejemplo GitHub Pages). Luego, en Chrome para Android:
menú ⋮ → "Instalar app" o "Agregar a la pantalla principal".

## Pendiente (segunda entrega)
Niveles 4 a 8, formas CAGED en el diapasón, diccionario de acordes completo,
pedal MIDI de control y monitoreo en vivo (requiere medir latencia con un equipo USB real).
