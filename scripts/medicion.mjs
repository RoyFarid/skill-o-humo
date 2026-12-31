// npm run medicion -- markitdown [--cuadros 0,30]   video de una prueba que se mide con números
import fs from 'node:fs';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {RAIZ, Alto, leerJson, log} from './lib/util.mjs';
import {asegurarVoz, decir} from './lib/voz.mjs';
import {actualizarIndice} from './lib/indice.mjs';
import {armarProps, renderizar} from './lib/video.mjs';

function datosPdf(D, r, corridas) {
  const uno = (x) => ({...x, aciertos: Math.min(...x.aciertos)});
  const par = (x) => ({sin: uno(x.sin), con: uno(x.con)});
  const md = fs.readFileSync(path.join(D, 'pdf', 'memoria.md'), 'utf8').split('\n').filter((l) => /^(\| )?NS-\d/.test(l));
  const preguntas = fs.readFileSync(path.join(D, 'pdf', 'preguntas.txt'), 'utf8').trim().split('\n').map((l) => l.replace(/^\d+\. /, ''));
  return {...r, complejo: par(r.complejo), ligero: par(r.ligero), modelo: corridas.modelo, corridas: corridas.complejo.con.length, md, preguntas, destacadas: [15, 13, 32]};
}
function datos3d(D, r, corridas, meta) {
  const lee = (l, ...a) => a.map((x) => fs.readFileSync(path.join(D, 'corridas', `${l}-${corridas.corridaDelVideo}`, x), 'utf8')).join('\n');
  const motor = (x) => ({...x, medidas: Math.min(...x.medidas)});
  return {...r, blender: motor(r.blender), sculta: motor(r.sculta), megas: meta.megas, modelo: corridas.modelo, corridas: corridas.scultaCorridas.length,
    codigoBlender: lee('blender', 'piezas.py', 'pato.py'), codigoSculta: lee('sculta', 'pato.sculta'), engranaje: lee('sculta', 'engranaje.sculta')};
}

const {values: op, positionals: [nombre]} = parseArgs({allowPositionals: true, options: {cuadros: {type: 'string'}}});
try {
  const D = path.join(RAIZ, 'skills', nombre ?? '');
  if (!nombre || !fs.existsSync(path.join(D, 'resultados.json'))) throw new Alto('Uso: npm run medicion -- carpeta de skills/ que tenga resultados.json');
  const S = path.join(RAIZ, 'out', nombre);
  const [meta, guion, r] = ['meta.json', 'guion.json', 'resultados.json'].map((x) => leerJson(path.join(D, x)));
  const corridas = leerJson(path.join(D, 'corridas.json'));
  await asegurarVoz();
  const audios = [];
  for (const e of guion.escenas) audios.push(await decir(e, path.join(S, 'voz')));
  const faltan = guion.escenas.flatMap((e, i) => (e.foco ?? []).filter((x) => !audios[i].frases.some((q) => q.texto.toLowerCase().includes(x.cuando.toLowerCase()))).map((x) => `${e.tipo}: ${x.cuando}`));
  if (faltan.length) throw new Alto(`focos que no están en la voz: ${faltan.join(', ')}`);
  const base = {nombre: meta.nombre, meta, reto: {prompt: ''}, guion, con: {pasos: []}, medidas: leerJson(path.join(D, 'capturas.json')), audios, clics: [], rondas: []};
  const props = armarProps({...base, ...(meta.duelo === '3d' ? {duelo3d: datos3d(D, r, corridas, meta)} : {medicion: datosPdf(D, r, corridas)})});
  const comp = await renderizar({dirSkill: D, dirSalida: S, props, audios, extras: path.join(D, 'publico'), soloCuadros: op.cuadros?.split(',').map(Number)});
  fs.writeFileSync(path.join(S, 'descripcion.txt'), `${guion.descripcion}\n\n${guion.hashtags.join(' ')}\n`);
  let t = 0;
  for (const e of props.escenas) { log(`${String(t).padStart(5)}  ${e.tipo}`); t += e.cuadros; }
  if (!op.cuadros) actualizarIndice();
  log(`${(comp.durationInFrames / comp.fps).toFixed(1)} s`);
} catch (e) { console.error(e instanceof Alto ? e.message : e); process.exitCode = 1; }
