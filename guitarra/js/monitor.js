// Monitoreo en vivo (experimental): escuchar la guitarra a través del teléfono, y medición de latencia.
import { ac, click } from './audio.js';

let workletLoaded = false;
const AUDIO = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
const constraints = deviceId => ({ audio: deviceId ? { ...AUDIO, deviceId: { exact: deviceId } } : AUDIO });

export const monitor = {
  on: false,
  gain: 0.8,
  async start(deviceId = '') {
    this.stop();
    const c = ac();
    this.stream = await navigator.mediaDevices.getUserMedia(constraints(deviceId));
    this.src = c.createMediaStreamSource(this.stream);
    this.g = c.createGain();
    this.g.gain.value = this.gain;
    this.src.connect(this.g).connect(c.destination);
    this.on = true;
  },
  setGain(v) { this.gain = v; if (this.g) this.g.gain.value = v; },
  stop() {
    try { this.src?.disconnect(); this.g?.disconnect(); } catch { /* ignore */ }
    this.stream?.getTracks().forEach(t => t.stop());
    this.stream = null; this.on = false;
  },
};

// Latencias que informa el navegador (en ms; null si no las informa).
export function reportedLatency() {
  const c = ac();
  const ms = v => (typeof v === 'number' && isFinite(v) ? Math.round(v * 1000) : null);
  return { base: ms(c.baseLatency), output: ms(c.outputLatency), sampleRate: c.sampleRate };
}

// Procesador en el hilo de audio: informa el primer cuadro que supera el umbral tras cada marca.
const WORKLET = `
class Onset extends AudioWorkletProcessor {
  constructor() { super(); this.arm = -1; this.thr = 0.05; this.port.onmessage = e => { this.arm = e.data.arm; this.thr = e.data.thr; }; }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch && this.arm >= 0) {
      for (let i = 0; i < ch.length; i++) {
        const fr = currentFrame + i;
        if (fr >= this.arm && Math.abs(ch[i]) > this.thr) { this.port.postMessage({ onset: fr, arm: this.arm }); this.arm = -1; break; }
      }
    }
    return true;
  }
}
registerProcessor('onset-detector', Onset);`;

/**
 * Mide la latencia de ida y vuelta: suena un clic y se detecta en la entrada.
 * Requiere conectar la salida a la entrada (cable o equipo USB con retorno) o acercar el parlante al micrófono.
 * Devuelve { ms: [..], median } o lanza un error.
 */
export async function loopbackTest(deviceId = '', { clicks = 4, thr = 0.05 } = {}) {
  const c = ac();
  if (!c.audioWorklet) throw new Error('Este navegador no permite la medición (falta AudioWorklet).');
  if (!workletLoaded) {
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
    await c.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    workletLoaded = true;
  }
  const stream = await navigator.mediaDevices.getUserMedia(constraints(deviceId));
  const src = c.createMediaStreamSource(stream);
  const node = new AudioWorkletNode(c, 'onset-detector');
  const sink = c.createGain(); sink.gain.value = 0;
  src.connect(node).connect(sink).connect(c.destination);
  const results = [];
  try {
    await new Promise(r => setTimeout(r, 400));
    for (let k = 0; k < clicks; k++) {
      const when = c.currentTime + 0.3;
      const clickFrame = Math.round(when * c.sampleRate);
      const got = new Promise(res => {
        const to = setTimeout(() => res(null), 1200);
        node.port.onmessage = e => { if (e.data.arm === clickFrame) { clearTimeout(to); res(e.data.onset); } };
      });
      node.port.postMessage({ arm: clickFrame, thr });
      click(when, 3);
      const onset = await got;
      if (onset != null) results.push(((onset - clickFrame) / c.sampleRate) * 1000);
      await new Promise(r => setTimeout(r, 250));
    }
  } finally {
    try { src.disconnect(); node.disconnect(); sink.disconnect(); } catch { /* ignore */ }
    stream.getTracks().forEach(t => t.stop());
  }
  if (!results.length) throw new Error('No se detectó el clic en la entrada. Sube el volumen o revisa la conexión.');
  const sorted = [...results].sort((a, b) => a - b);
  return { ms: results.map(Math.round), median: Math.round(sorted[Math.floor(sorted.length / 2)]) };
}
