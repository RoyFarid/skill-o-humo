import fs from 'node:fs';
import path from 'node:path';
import {escribirWav} from './voz.mjs';

const HZ = 44100;
const TAU = Math.PI * 2;
// Ruido con semilla fija: el mismo video suena igual cada vez.
const ruido = () => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 1073741823.5) - 1; };
const hacer = (seg, f) => { const m = new Float32Array(Math.round(seg * HZ)); for (let i = 0; i < m.length; i++) m[i] = f(i / HZ, i); return m; };

/** Efectos propios, sintetizados: sin licencias de terceros. */
export function escribirSonidos(dir) {
  fs.mkdirSync(dir, {recursive: true});
  let n = ruido();
  let a = 0;
  const paso = hacer(0.42, (t) => {
    const k = Math.sin(Math.PI * Math.min(1, t / 0.42)) ** 2;
    a += (n() - a) * (0.03 + 0.22 * k);
    return a * k * 0.9;
  });
  n = ruido();
  const clic = hacer(0.07, (t) => (n() * 0.5 * Math.exp(-t * 260) + Math.sin(TAU * 1700 * t) * 0.35 * Math.exp(-t * 110)));
  n = ruido();
  const tecla = hacer(0.04, (t) => n() * 0.28 * Math.exp(-t * 190) + Math.sin(TAU * 320 * t) * 0.16 * Math.exp(-t * 130));
  n = ruido();
  let b = 0;
  const golpe = hacer(0.7, (t) => {
    b += (n() - b) * 0.12;
    return Math.sin(TAU * (48 * t + 5.5 * (1 - Math.exp(-t * 22)))) * 0.85 * Math.exp(-t * 7) + b * 0.8 * Math.exp(-t * 24);
  });
  const listo = hacer(0.3, (t) => (Math.sin(TAU * 740 * t) * Math.exp(-t * 16) + (t > 0.08 ? Math.sin(TAU * 1110 * (t - 0.08)) * Math.exp(-(t - 0.08) * 15) : 0)) * 0.24);
  for (const [k, m] of Object.entries({paso, clic, tecla, golpe, listo})) fs.writeFileSync(path.join(dir, `${k}.wav`), escribirWav({hz: HZ, muestras: m}));
}
