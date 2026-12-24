import fs from 'node:fs';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {RAIZ, Alto, config, correr, guardarJson, leerJson, log} from './lib/util.mjs';
import {usarClaude, pedirJson} from './lib/claude.mjs';
import {capturar, buscarResultado, usarResultado} from './lib/capturar.mjs';
import {carpetaDePrueba, guardarSalida, traerSkill} from './lib/skill.mjs';
import {promptGuion, promptReto, validarGuion, validarReto} from './lib/guion.mjs';
import {asegurarVoz, decir} from './lib/voz.mjs';
import {armarProps, renderizar} from './lib/video.mjs';
import {actualizarIndice} from './lib/indice.mjs';
import {enlazarVideo} from './lib/enlace.mjs';

const PASOS = ['reto', 'prueba', 'guion', 'voz', 'video'];
const {values: op, positionals} = parseArgs({
  allowPositionals: true,
  options: {
    prompt: {type: 'string'}, desde: {type: 'string'},
    cola: {type: 'boolean'}, subir: {type: 'boolean'}, cuadros: {type: 'string'}, ayuda: {type: 'boolean'},
  },
});

const AYUDA = `Uso:
  npm run tiktok -- usuario/repo[@skill]     de la skill al video, sin parar
  npm run tiktok -- archify                  retoma una skill que ya está en skills/
Opciones:
  --prompt "..."      usa tu propio reto
  --desde guion       rehace desde un paso (${PASOS.join(', ')})
  --cola              procesa todo lo que esté en cola.txt
  --subir             publica la prueba y el video original en el repo público (deja el enlace en out/<nombre>/enlace.txt)`;

async function probar(dirSkill, elPrompt, skill, lado) {
  const dir = carpetaDePrueba(lado === 'con' ? skill : null);
  const destino = path.join(dirSkill, lado);
  try {
    const prompt = lado === 'con' ? `Usa la skill ${skill.nombre}. ${elPrompt}` : elPrompt;
    const r = await usarClaude(prompt, {cwd: dir, sinSkills: lado === 'sin'});
    if (lado === 'con' && !r.usoSkill.some((s) => s.split(':').pop() === skill.nombre)) {
      throw new Alto(`Claude no llegó a usar la skill ${skill.nombre}. No hago un video de algo que no se usó.`);
    }
    fs.rmSync(destino, {recursive: true, force: true});
    fs.mkdirSync(destino, {recursive: true});
    guardarSalida(dir, destino);
    if (!buscarResultado(destino)) fs.writeFileSync(path.join(destino, 'resultado.md'), r.texto || '(sin respuesta)');
    const archivo = buscarResultado(destino);
    const {medida, clicables} = await capturar(archivo, path.join(destino, 'captura.png'));
    guardarJson(path.join(destino, 'registro.json'), {
      origen: 'corrida automática con Claude Code', prompt, modelo: r.modelo, segundos: r.segundos,
      archivo: path.relative(destino, archivo).replaceAll('\\', '/'), medida, pasos: r.pasos, clicables: clicables.map((c) => c.nombre),
    });
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
}

async function hacer(pedido) {
  const esRepo = pedido.includes('/');
  if (!esRepo && !/^[\w-][\w.-]*$/.test(pedido)) throw new Alto('Ese nombre de skill no es válido.');
  const ya = esRepo ? null : path.join(RAIZ, 'skills', pedido, 'meta.json');
  if (ya && !fs.existsSync(ya)) throw new Alto(`No conozco "${pedido}" todavía. Dame su repo: usuario/${pedido}`);
  let skill = null;
  let meta;
  if (esRepo) {
    log(`Traigo la skill de ${pedido}`);
    skill = await traerSkill(pedido);
    meta = {nombre: skill.nombre, repo: skill.repo, commit: skill.commit};
  } else meta = leerJson(ya);

  try {
    const {nombre} = meta;
    const D = path.join(RAIZ, 'skills', nombre);
    const S = path.join(RAIZ, 'out', nombre);
    const f = (...p) => path.join(D, ...p);
    const desde = op.desde ? PASOS.indexOf(op.desde) : PASOS.length;
    if (desde < 0) throw new Alto(`--desde debe ser uno de: ${PASOS.join(', ')}`);
    // Si se rehace un paso, todo lo que depende de él también.
    let sucio = false;
    const toca = (paso, falta) => (sucio ||= falta || PASOS.indexOf(paso) >= desde);
    const conSkill = async () => (skill ??= await traerSkill(`${meta.repo}@${nombre}`));

    if (toca('reto', !fs.existsSync(f('reto.json')) || Boolean(op.prompt))) {
      log('1/5 Reto');
      const s = await conSkill();
      let reto;
      if (op.prompt) {
        reto = {prompt: op.prompt, porque: 'elegido a mano'};
        const mal = validarReto(reto);
        if (mal.length) throw new Alto(mal.join('\n'));
      } else reto = await pedirJson(promptReto(s), validarReto, {cwd: RAIZ, disponibles: [], sinSkills: true});
      meta.commit = s.commit;
      guardarJson(f('meta.json'), meta);
      guardarJson(f('reto.json'), reto);
    }
    const reto = leerJson(f('reto.json'));
    log(`   "${reto.prompt}"`);

    const extras = reto.extras ?? [];
    // Cada caso es un par sin/con; el primero es el principal.
    const casos = [{dir: '', prompt: reto.prompt}, ...extras.map((x, i) => ({dir: `extra-${i + 1}`, prompt: x.prompt}))];
    const pruebas = casos.flatMap((c) => ['sin', 'con'].map((lado) => ({...c, lado})));
    const hecha = (x) => fs.existsSync(f(x.dir, x.lado, 'registro.json'));
    const rehacer = sucio || desde <= PASOS.indexOf('prueba');
    if (toca('prueba', !pruebas.every(hecha))) {
      const s = await conSkill();
      if (rehacer) for (const x of pruebas) fs.rmSync(f(x.dir, x.lado, 'registro.json'), {force: true});
      // Si se cortó a la mitad, solo corre lo que falta.
      const faltan = pruebas.filter((x) => !hecha(x));
      for (const [i, x] of faltan.entries()) {
        log(`2/5 Prueba ${i + 1} de ${faltan.length}: ${x.dir || 'principal'}, ${x.lado} skill (puede tardar varios minutos)`);
        await probar(path.join(D, x.dir), x.prompt, s, x.lado);
      }
      meta.commit = s.commit;
      guardarJson(f('meta.json'), meta);
    }
    const [sin, con] = ['sin', 'con'].map((l) => leerJson(f(l, 'registro.json')));
    const rondas = extras.map((x, i) => ({nombre: x.nombre, dir: `extra-${i + 1}`, medidas: Object.fromEntries(['sin', 'con'].map((l) => [l, leerJson(f(`extra-${i + 1}`, l, 'registro.json')).medida]))}));

    if (toca('guion', !fs.existsSync(f('guion.json')))) {
      log('3/5 Guion, mirando los dos resultados');
      guardarJson(f('guion.json'), await pedirJson(promptGuion({nombre, reto, sin, con, extras}), (g) => validarGuion(g, con.clicables, extras.length), {cwd: D, disponibles: ['Read'], sinSkills: true}));
    }
    const guion = leerJson(f('guion.json'));
    const mal = validarGuion(guion, con.clicables, extras.length);
    if (mal.length) throw new Alto(`guion.json tiene problemas:\n  ${mal.join('\n  ')}`);

    const pedidos = guion.escenas.find((e) => e.tipo === 'uso')?.clics ?? [];
    if (pedidos.length) log('   uso el resultado de verdad: ' + pedidos.join(' > '));
    const clics = pedidos.length ? await usarResultado(f('con', con.archivo), pedidos, f('con')) : [];

    log('4/5 Voz');
    const cache = path.join(S, 'voz');
    if (op.desde === 'voz') fs.rmSync(cache, {recursive: true, force: true});
    let audios;
    const juntar = async () => { const r = []; for (const e of guion.escenas) r.push(await decir(e, cache)); return r; };
    try { audios = await juntar(); } catch (e) {
      if (e instanceof Alto) throw e;
      await asegurarVoz();
      audios = await juntar();
    }

    log('5/5 Video');
    const props = armarProps({nombre, meta, reto, guion, con, medidas: {sin: sin.medida, con: con.medida}, audios, clics, rondas});
    const comp = await renderizar({dirSkill: D, dirSalida: S, props, audios, soloCuadros: op.cuadros?.split(',').map(Number)});
    if (op.cuadros) return;
    fs.writeFileSync(path.join(S, 'descripcion.txt'), `${guion.descripcion}\n\n${guion.hashtags.join(' ')}\n`);
    actualizarIndice();
    if (op.subir) await subir(nombre);
    log(`\nListo: out/${nombre}/video.mp4 (${(comp.durationInFrames / comp.fps).toFixed(0)} s)\n       out/${nombre}/portada.png\n       out/${nombre}/descripcion.txt`);
  } finally {
    if (skill) fs.rmSync(skill.tmp, {recursive: true, force: true});
  }
}

async function subir(nombre) {
  const rutas = [`skills/${nombre}`, 'README.md'];
  await correr('git', ['add', '--', ...rutas]);
  const cambios = await correr('git', ['diff', '--cached', '--name-only', '--', ...rutas]);
  if (cambios.trim()) await correr('git', ['commit', '-m', `prueba: ${nombre}`, '--', ...rutas]);
  await correr('git', ['push']);
  log(`   publicado en ${config.repoPublico}`);
  const url = await enlazarVideo(nombre);
  fs.writeFileSync(path.join(RAIZ, 'out', nombre, 'enlace.txt'), url + '\n');
  log(`   video original: ${url}`);
}

async function main() {
  if (op.ayuda || (!op.cola && positionals.length !== 1)) return log(AYUDA);
  if (!op.cola) return hacer(positionals[0]);
  const F = path.join(RAIZ, 'cola.txt');
  const lineas = fs.existsSync(F) ? fs.readFileSync(F, 'utf8').split(/\r?\n/) : [];
  const pend = lineas.map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  if (!pend.length) return log('cola.txt está vacía.');
  let fallas = 0;
  for (const p of pend) {
    log(`\n=== ${p}`);
    try {
      await hacer(p);
      const quedan = fs.readFileSync(F, 'utf8').split(/\r?\n/);
      const i = quedan.findIndex((l) => l.trim() === p);
      if (i >= 0) quedan.splice(i, 1);
      fs.writeFileSync(F, quedan.join('\n'));
    } catch (e) {
      fallas++;
      log(`FALLÓ ${p}: ${e.message}`);
    }
  }
  if (fallas) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e instanceof Alto ? `\nALTO: ${e.message}` : e);
  process.exitCode = 1;
});
