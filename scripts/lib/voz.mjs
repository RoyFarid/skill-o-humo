import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {config, log, Alto} from './util.mjs';

const v = config.voz;
const url = () => (process.env.VOICESTUDIO_URL || v.url).replace(/\/$/, '');
const cabeceras = () => (process.env.VOICESTUDIO_API_KEY ? {Authorization: `Bearer ${process.env.VOICESTUDIO_API_KEY}`} : {});

export const viva = () => fetch(`${url()}/health`, {signal: AbortSignal.timeout(4000)}).then((r) => r.ok, () => false);

export async function asegurarVoz() {
  if (await viva()) return;
  if (v.comandoInicio) {
    log('   abriendo VoiceStudio...');
    // Comando escrito por el dueño del repo en config.json.
    spawn(v.comandoInicio, {shell: true, detached: true, stdio: 'ignore'}).unref();
    for (let i = 0; i < 60; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      if (await viva()) return;
    }
  }
  throw new Alto(`VoiceStudio no responde en ${url()}. Ábrelo y repite el comando: retoma desde aquí.`);
}

export function pronunciar(texto, mapa = config.pronunciacion) {
  const claves = Object.keys(mapa).sort((a, b) => b.length - a.length);
  if (!claves.length) return texto;
  const re = new RegExp(`(?<![\\p{L}\\d])(${claves.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\d])`, 'giu');
  const min = Object.fromEntries(claves.map((k) => [k.toLowerCase(), mapa[k]]));
  return texto.replace(re, (m) => min[m.toLowerCase()]);
}

export function leerWav(b) {
  if (b.length < 44 || b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') throw new Error('la respuesta no es un WAV');
  let i = 12;
  let f = null;
  while (i + 8 <= b.length) {
    const id = b.toString('ascii', i, i + 4);
    // Un WAV transmitido puede declarar un tamaño falso: nunca leer más allá del archivo.
    const n = Math.min(b.readUInt32LE(i + 4), b.length - i - 8);
    if (id === 'fmt ') {
      let tipo = b.readUInt16LE(i + 8);
      if (tipo === 0xfffe) tipo = b.readUInt16LE(i + 32);
      f = {tipo, canales: b.readUInt16LE(i + 10), hz: b.readUInt32LE(i + 12), bits: b.readUInt16LE(i + 22)};
    }
    if (id === 'data' && f) {
      const paso = (f.bits / 8) * f.canales;
      const m = new Float32Array(Math.floor(n / paso));
      for (let k = 0; k < m.length; k++) {
        const o = i + 8 + k * paso;
        if (f.tipo === 1 && f.bits === 16) m[k] = b.readInt16LE(o) / 32768;
        else if (f.tipo === 1 && f.bits === 24) m[k] = b.readIntLE(o, 3) / 8388608;
        else if (f.tipo === 3 && f.bits === 32) m[k] = b.readFloatLE(o);
        else throw new Error(`WAV de ${f.bits} bits no soportado`);
      }
      return {hz: f.hz, muestras: m};
    }
    i += 8 + n + (n % 2);
  }
  throw new Error('WAV sin audio');
}

/** Recorta silencios de los bordes e iguala el volumen entre escenas. */
export function preparar({hz, muestras: m}) {
  const u = 0.01;
  let a = 0;
  let z = m.length - 1;
  while (a < z && Math.abs(m[a]) < u) a++;
  // Las últimas sílabas bajan mucho de volumen: el final se corta con más cuidado.
  while (z > a && Math.abs(m[z]) < 0.004) z--;
  a = Math.max(0, a - Math.round(hz * 0.04));
  z = Math.min(m.length, z + Math.round(hz * 0.1));
  const r = m.slice(a, z);
  let pico = 0;
  let suma = 0;
  for (const x of r) { pico = Math.max(pico, Math.abs(x)); suma += x * x; }
  const rms = Math.sqrt(suma / Math.max(1, r.length));
  if (rms < 0.001) throw new Error('el audio salió en silencio');
  const g = Math.min(0.13 / rms, 0.97 / pico);
  return {hz, muestras: r.map((x) => x * g)};
}

export function escribirWav({hz, muestras: m}) {
  const b = Buffer.alloc(44 + m.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + m.length * 2, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(hz, 24); b.writeUInt32LE(hz * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(m.length * 2, 40);
  m.forEach((x, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x)) * 32767), 44 + i * 2));
  return b;
}

/** Una frase por toma: cada una lleva su propia entonación y la pausa la ponemos nosotros. */
export function partirFrases(texto) {
  const r = [];
  for (const f of texto.trim().split(/(?<=[.?!…])\s+/)) {
    // Una palabra suelta suena cortada: va junto con la siguiente.
    if (r.length && r.at(-1).split(/\s+/).length < 2 && !/(\.\.\.|…)$/.test(r.at(-1))) r[r.length - 1] += ` ${f}`;
    else r.push(f);
  }
  return r;
}

/** Cómo se dice cada emoción: ritmo, pausas y la indicación para motores que aceptan dirección. */
export const EMOCIONES = {
  sorpresa: {vel: 1.06, pausa: 1.15, guia: 'Astonished and energetic, wide pitch swings, like seeing something unbelievable'},
  frustracion: {vel: 0.98, pausa: 1.35, guia: 'Exasperated and ironic, dragging some words, half laughing at the mess'},
  intriga: {vel: 0.93, pausa: 1.6, guia: 'Low, suspenseful, slowing down before the reveal'},
  alegria: {vel: 1.08, pausa: 1, guia: 'Thrilled and smiling, bright voice, contagious enthusiasm'},
  complicidad: {vel: 1.0, pausa: 1.25, guia: 'Warm and playful, telling a secret to a close friend'},
  calma: {vel: 1.0, pausa: 1.1, guia: 'Relaxed and conversational, natural breathing pauses'},
};
const emocionDe = (n) => EMOCIONES[n] ?? EMOCIONES.calma;

const PAUSAS = {'.': 0.3, '!': 0.32, '?': 0.42, '…': 0.55};
export const pausaTras = (frase, emocion) => emocionDe(emocion).pausa * (frase.endsWith('...') ? PAUSAS['…'] : (PAUSAS[frase.at(-1)] ?? 0.2)) * (v.pausas ?? 1);

const llano = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');

/** 1 = se entendió igual que lo escrito; 0 = nada que ver. */
export function parecido(a, b) {
  const [x, y] = [llano(a), llano(b)];
  if (!x || !y) return 0;
  let fila = Array.from({length: y.length + 1}, (_, i) => i);
  for (let i = 1; i <= x.length; i++) {
    const n = [i];
    for (let j = 1; j <= y.length; j++) n[j] = Math.min(fila[j] + 1, n[j - 1] + 1, fila[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    fila = n;
  }
  return 1 - fila[y.length] / Math.max(x.length, y.length);
}

let oido = v.verificar !== false;
/** Transcribe la toma con VoiceStudio para saber si se entiende. null = no hay transcriptor. */
async function escuchar(wav) {
  if (!oido) return null;
  try {
    const f = new FormData();
    f.append('file', new Blob([wav], {type: 'audio/wav'}), 'toma.wav');
    f.append('model', 'whisper-1');
    f.append('language', v.idioma);
    f.append('response_format', 'json');
    const r = await fetch(`${url()}/v1/audio/transcriptions`, {method: 'POST', headers: cabeceras(), body: f, signal: AbortSignal.timeout(300_000)});
    if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 160)}`);
    return (await r.json()).text ?? '';
  } catch (e) {
    oido = false;
    log(`   sin control de pronunciación: VoiceStudio no pudo transcribir (${e.message}). Instala un modelo Whisper ahí para activarlo.`);
    return null;
  }
}

/** Qué tan viva suena una toma: cuánto sube y baja el tono, y cuánto cambia la fuerza. */
export function viveza({hz, muestras}) {
  const k = Math.max(1, Math.round(hz / 11025));
  const m = new Float32Array(Math.floor(muestras.length / k));
  for (let i = 0; i < m.length; i++) { let x = 0; for (let j = 0; j < k; j++) x += muestras[i * k + j]; m[i] = x / k; }
  const r = hz / k;
  const n = Math.round(r * 0.045);
  const [lmin, lmax] = [Math.floor(r / 380), Math.ceil(r / 70)];
  const tonos = [];
  const fuerza = [];
  for (let a = 0; a + n + lmax < m.length; a += Math.round(r * 0.015)) {
    let e = 0;
    for (let i = 0; i < n; i++) e += m[a + i] ** 2;
    const db = 10 * Math.log10(e / n + 1e-9);
    if (db < -42) continue;
    fuerza.push(db);
    const c = [];
    for (let l = lmin; l <= lmax; l++) {
      let xy = 0;
      let yy = 0;
      for (let i = 0; i < n; i++) { xy += m[a + i] * m[a + i + l]; yy += m[a + i + l] ** 2; }
      c.push(xy / Math.sqrt(e * yy + 1e-12));
    }
    const pico = Math.max(...c);
    if (pico < 0.72) continue;
    // El primer máximo casi tan alto como el mayor evita confundir la octava.
    const i = c.findIndex((x, q) => x > pico * 0.93 && x >= (c[q - 1] ?? -1) && x >= (c[q + 1] ?? -1));
    tonos.push(12 * Math.log2(r / (lmin + i)));
  }
  if (tonos.length < 8) return 0;
  const cuantil = (v, q) => [...v].sort((x, y) => x - y)[Math.floor((v.length - 1) * q)];
  const tono = Math.min(18, cuantil(tonos, 0.92) - cuantil(tonos, 0.08));
  return tono + 0.25 * Math.min(24, cuantil(fuerza, 0.95) - cuantil(fuerza, 0.2));
}

async function toma(frase, emocion) {
  const cuerpo = {model: v.modelo, voice: v.voz, input: pronunciar(frase), language: v.idioma, speed: +(v.velocidad * emocionDe(emocion).vel).toFixed(3), response_format: 'wav'};
  if (v.dirigir) cuerpo.instruct = emocionDe(emocion).guia;
  const r = await fetch(`${url()}/v1/audio/speech`, {
    method: 'POST', headers: {'Content-Type': 'application/json', ...cabeceras()},
    body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(900_000),
  });
  if (!r.ok) {
    const e = new Error(`VoiceStudio respondió ${r.status}: ${(await r.text()).slice(0, 400)}`);
    e.fatal = r.status < 500;
    throw e;
  }
  const w = preparar(leerWav(Buffer.from(await r.arrayBuffer())));
  const ritmo = frase.length / (w.muestras.length / w.hz);
  // Un TTS a veces se traga o inventa palabras: el ritmo lo delata.
  if (ritmo < 4 || ritmo > 30) throw new Error(`ritmo raro (${ritmo.toFixed(1)} letras/s)`);
  return w;
}

/** Graba varias tomas y se queda con la más viva entre las que se entienden bien. */
async function decirFrase(frase, emocion, dir) {
  const receta = [v.modelo, v.voz, pronunciar(frase), v.idioma, v.velocidad, EMOCIONES[emocion], v.dirigir, v.tomas];
  const archivo = path.join(dir, `${crypto.createHash('sha256').update(JSON.stringify(receta)).digest('hex').slice(0, 16)}.wav`);
  if (fs.existsSync(archivo)) return leerWav(fs.readFileSync(archivo));
  const quiero = v.tomas ?? 8;
  const tomas = [];
  let motivo = '';
  for (let n = 0; n < quiero + 2 && tomas.length < quiero; n++) {
    try {
      const w = await toma(frase, emocion);
      tomas.push({w, vida: viveza(w)});
    } catch (e) {
      if (e.fatal) throw new Alto(e.message);
      if (e.cause) throw e; // no hay conexión: lo resuelve quien llama
      motivo = e.message;
    }
  }
  if (!tomas.length) throw new Alto(`No pude generar la voz de "${frase.slice(0, 50)}": ${motivo}`);
  tomas.sort((a, b) => b.vida - a.vida);
  let mejor = null;
  for (const t of tomas) {
    // Con silencio alrededor, el transcriptor no se come la última palabra.
    const s = Math.round(t.w.hz * 0.4);
    const holgado = new Float32Array(t.w.muestras.length + 2 * s);
    holgado.set(t.w.muestras, s);
    const oyo = await escuchar(escribirWav({hz: t.w.hz, muestras: holgado}));
    if (oyo === null) { mejor = t; break; }
    t.oyo = oyo;
    t.nota = Math.max(parecido(oyo, frase), parecido(oyo, pronunciar(frase)));
    if (!mejor || t.nota > mejor.nota) mejor = t;
    if (t.nota >= 0.93) break;
  }
  if (mejor.nota < 0.8) log(`   OJO, revisa esta frase: "${frase}" se entiende como "${mejor.oyo}"`);
  fs.mkdirSync(dir, {recursive: true});
  fs.writeFileSync(archivo, escribirWav(mejor.w));
  return mejor.w;
}

/** Devuelve el audio de la escena y en qué segundo empieza y termina cada frase. */
export async function decir({voz: texto, emocion}, dir) {
  const partes = [];
  const frases = [];
  let t = 0;
  let hz = 0;
  const lista = partirFrases(texto);
  for (const [i, frase] of lista.entries()) {
    const w = await decirFrase(frase, emocion, dir);
    hz ||= w.hz;
    const dura = w.muestras.length / w.hz;
    frases.push({texto: frase, desde: t, hasta: t + dura});
    partes.push(w.muestras);
    t += dura;
    if (i < lista.length - 1) {
      const p = new Float32Array(Math.round(pausaTras(frase, emocion) * hz));
      partes.push(p);
      t += p.length / hz;
    }
  }
  const muestras = new Float32Array(partes.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of partes) { muestras.set(p, o); o += p.length; }
  return {wav: escribirWav({hz, muestras}), segundos: t, frases};
}
