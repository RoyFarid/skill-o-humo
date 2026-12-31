import fs from 'node:fs';
import path from 'node:path';
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {RAIZ, config, guardarJson, log} from './util.mjs';
import {rutaNavegador} from './capturar.mjs';
import {escribirSonidos} from './sonidos.mjs';

export const FPS = 30;
// La voz entra apenas después del corte, para que la transición respire.
export const ENTRADA = 0.2;

/** Subtítulos cortos con el momento de cada palabra, anclados a la frase real del audio. */
export function subtitular(frases) {
  const r = [];
  for (const f of frases) {
    const pal = f.texto.split(/\s+/);
    const peso = pal.map((p) => p.length + 1.5 + (/[,;:]$/.test(p) ? 3 : 0));
    const total = peso.reduce((a, b) => a + b, 0);
    let t = f.desde;
    let g = null;
    pal.forEach((p, i) => {
      if (!g) r.push((g = {desde: t, hasta: 0, palabras: []}));
      g.palabras.push({t, texto: p});
      t += (peso[i] / total) * (f.hasta - f.desde);
      g.hasta = t;
      const largo = g.palabras.reduce((n, x) => n + x.texto.length + 1, 0);
      if (/[,;:]$/.test(p) || largo + (pal[i + 1]?.length ?? 0) > 22) g = null;
    });
  }
  return r;
}

/** Segundo en que la voz llega a un trozo del guion. */
export function cuandoDice(trozo, frases) {
  const i = frases.findIndex((f) => f.texto.toLowerCase().includes(trozo.toLowerCase()));
  if (i < 0) return null;
  const f = frases[i];
  return f.desde + (f.texto.toLowerCase().indexOf(trozo.toLowerCase()) / f.texto.length) * (f.hasta - f.desde);
}

export function armarProps({nombre, meta, reto, guion, con, medidas, audios, clics, rondas, medicion, duelo3d}) {
  const colchon = {comparar: 1, veredicto: 0.8, cierre: 1.4, uso: 0.6, rondas: 1.5, giro: 1, examen: 0.8, paginas: 0.9, adivina: 0.5, empate: 0.5, revela: 0.7, lineas: 0.6};
  return {
    nombre, canal: config.canal, repoPublico: config.repoPublico, repoSkill: meta.repo,
    prompt: reto.prompt, pasos: con.pasos.slice(0, 40), medidas, clics, rondas, medicion, duelo3d,
    titular: guion.titular, veredicto: guion.veredicto, aFavor: guion.aFavor, enContra: guion.enContra,
    escenas: guion.escenas.map((e, i) => ({
      ...e, audio: `voz/${i}.wav`,
      foco: e.foco?.map((x) => { const t = cuandoDice(x.cuando, audios[i].frases); return {...x, t: t === null ? null : t + ENTRADA}; }),
      cuadros: Math.ceil((ENTRADA + audios[i].segundos + (colchon[e.tipo] ?? 0.3)) * FPS),
      frases: audios[i].frases.map((f) => ({texto: f.texto, desde: f.desde + ENTRADA, hasta: f.hasta + ENTRADA})),
      subtitulos: subtitular(audios[i].frases.map((f) => ({...f, desde: f.desde + ENTRADA, hasta: f.hasta + ENTRADA}))),
    })),
  };
}

export async function renderizar({dirSkill, dirSalida, props, audios, soloCuadros, extras}) {
  const publico = path.join(dirSalida, 'publico');
  fs.rmSync(publico, {recursive: true, force: true});
  fs.mkdirSync(path.join(publico, 'voz'), {recursive: true});
  for (const l of ['sin', 'con']) fs.copyFileSync(path.join(dirSkill, l, 'captura.png'), path.join(publico, `${l}.png`));
  props.rondas.forEach((r, i) => ['sin', 'con'].forEach((l) => fs.copyFileSync(path.join(dirSkill, r.dir, l, 'captura.png'), path.join(publico, `r${i}-${l}.png`))));
  props.clics.forEach((_, i) => fs.copyFileSync(path.join(dirSkill, 'con', `uso-${i + 1}.png`), path.join(publico, `uso-${i + 1}.png`)));
  if (props.clics.length) fs.copyFileSync(path.join(dirSkill, 'con', 'uso-0.png'), path.join(publico, 'uso-0.png'));
  audios.forEach((a, i) => fs.writeFileSync(path.join(publico, 'voz', `${i}.wav`), a.wav));
  fs.copyFileSync(path.join(RAIZ, 'marca', 'logo.png'), path.join(publico, 'logo.png'));
  if (extras) fs.cpSync(extras, publico, {recursive: true});
  escribirSonidos(path.join(publico, 'sonidos'));
  guardarJson(path.join(dirSalida, 'props.json'), props);

  const serveUrl = await bundle({entryPoint: path.join(RAIZ, 'src/index.ts'), publicDir: publico});
  const browserExecutable = await rutaNavegador();
  const comun = {logLevel: 'error', serveUrl, inputProps: props, browserExecutable};
  const composition = await selectComposition({...comun, id: 'Prueba'});
  if (soloCuadros) {
    for (const f of soloCuadros) await renderStill({...comun, composition, frame: f, output: path.join(dirSalida, 'cuadros', `${String(f).padStart(4, '0')}.png`)});
    return composition;
  }
  await renderStill({...comun, composition, frame: Math.min(30, composition.durationInFrames - 1), output: path.join(dirSalida, 'portada.png')});
  const final = path.join(dirSalida, 'video.mp4');
  const temporal = path.join(dirSalida, 'video.parcial.mp4');
  let ultimo = -1;
  await renderMedia({
    ...comun, composition, codec: 'h264', crf: 18, pixelFormat: 'yuv420p', imageFormat: 'jpeg', jpegQuality: 92,
    outputLocation: temporal,
    onProgress: ({progress}) => { const p = Math.floor(progress * 10); if (p > ultimo) { ultimo = p; log(`   ${p * 10}%`); } },
  });
  fs.renameSync(temporal, final);
  return composition;
}
