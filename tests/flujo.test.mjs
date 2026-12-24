import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import {extraerJson, leerStream} from '../scripts/lib/claude.mjs';
import {validarGuion, validarReto} from '../scripts/lib/guion.mjs';
import {elegirSkill, leerPedido} from '../scripts/lib/skill.mjs';
import {limpiar} from '../scripts/lib/util.mjs';
import {subtitular} from '../scripts/lib/video.mjs';
import {escribirWav, leerWav, parecido, partirFrases, pausaTras, preparar, pronunciar, viveza} from '../scripts/lib/voz.mjs';
import {leerJson, RAIZ} from '../scripts/lib/util.mjs';

test('pedido: acepta repo y skill, rechaza opciones de git', () => {
  assert.deepEqual(leerPedido('tt-a1i/archify@archify'), {repo: 'tt-a1i/archify', skill: 'archify'});
  assert.deepEqual(leerPedido('a/b'), {repo: 'a/b', skill: null});
  assert.throws(() => leerPedido('--upload-pack=x'));
  assert.throws(() => leerPedido('https://otro.sitio/a/b'));
});

test('elegirSkill: pide aclarar cuando hay varias', () => {
  const l = [{nombre: 'uno'}, {nombre: 'dos'}];
  assert.equal(elegirSkill(l, 'dos', 'x/y').nombre, 'dos');
  assert.throws(() => elegirSkill(l, null, 'x/y'), /varias/);
});

test('stream de Claude: pasos, skill usada y error', () => {
  const r = leerStream([
    '{"type":"system","subtype":"init","model":"m"}', 'ruido',
    '{"type":"assistant","message":{"content":[{"type":"tool_use","name":"Skill","input":{"skill":"archify"}},{"type":"tool_use","name":"Write","input":{"file_path":"C:\\\\a\\\\resultado.html"}}]}}',
    '{"type":"result","duration_ms":61000,"result":"listo","is_error":false}',
  ]);
  assert.deepEqual([r.modelo, r.segundos, r.usoSkill, r.pasos], ['m', 61, ['archify'], ['Skill(archify)', 'Write(resultado.html)']]);
  assert.equal(leerStream(['{"type":"result","is_error":true,"result":"límite"}']).error, 'límite');
  assert.deepEqual(extraerJson('Aquí:\n```json\n{"a":1}\n```'), {a: 1});
});

test('limpiar quita rutas, correos y tokens, pero no versiones de paquetes', () => {
  const t = limpiar(`${RAIZ}/x yo@correo.com ghp_${'a'.repeat(30)} three@0.160.0`);
  assert.equal(t, './x [correo] [secreto] three@0.160.0');
});

test('voz: pronunciación por palabra completa', () => {
  assert.equal(pronunciar('Claude y claudette; HTML', {Claude: 'Clod', HTML: 'hache'}), 'Clod y claudette; hache');
});

test('voz: frases, pausas y parecido', () => {
  assert.deepEqual(partirFrases('Entonces... ¿skill o humo? Sí. Pero mira.'), ['Entonces...', '¿skill o humo?', 'Sí. Pero mira.']);
  assert.ok(pausaTras('¿Sí?') > pausaTras('Sí.'));
  assert.equal(parecido('Sin skill, cumple.', 'sin Skill cumple'), 1);
  assert.ok(parecido('Sin skill, cumple.', 'Tinsky cumple') < 0.8);
});

test('voz: WAV con tamaño falso, recorte y silencio', () => {
  const hz = 8000;
  const m = new Float32Array(hz * 3);
  for (let i = hz; i < hz * 2; i++) m[i] = 0.3 * Math.sin(i / 3);
  const b = escribirWav({hz, muestras: m});
  b.writeUInt32LE(0xffffffff, 40);
  const r = preparar(leerWav(b));
  assert.ok(Math.abs(r.muestras.length / hz - 1.16) < 0.03);
  assert.throws(() => preparar({hz, muestras: new Float32Array(100)}), /silencio/);
  assert.throws(() => leerWav(Buffer.from('{"error":"x"}'.repeat(9))), /no es un WAV/);
});

test('voz: la toma con más entonación gana a la plana', () => {
  const hz = 22050;
  const tono = (f) => { const m = new Float32Array(hz); let q = 0; for (let i = 0; i < hz; i++) { q += (2 * Math.PI * f(i / hz)) / hz; m[i] = 0.2 * (Math.sin(q) + 0.5 * Math.sin(2 * q)); } return {hz, muestras: m}; };
  assert.ok(viveza(tono(() => 120)) < 2);
  assert.ok(viveza(tono((t) => 120 * 2 ** (0.5 * Math.sin(t * 6)))) > 8);
});

test('subtítulos: cada palabra cae dentro de su frase y no falta ninguna', () => {
  const f = [{texto: 'Sin skill, cumple.', desde: 0.2, hasta: 1.4}, {texto: 'Pero mira estas dos flechas: se cruzan.', desde: 1.8, hasta: 4}];
  const s = subtitular(f);
  assert.equal(s.flatMap((x) => x.palabras.map((p) => p.texto)).join(' '), f.map((x) => x.texto).join(' '));
  assert.ok(s.every((x) => (x.desde >= 0.2 && x.hasta <= 1.4 + 1e-9) || (x.desde >= 1.8 - 1e-9 && x.hasta <= 4 + 1e-9)));
});

test('el piloto cumple sus propias reglas', () => {
  assert.deepEqual(validarGuion(leerJson(`${RAIZ}/skills/archify/guion.json`), leerJson(`${RAIZ}/skills/archify/con/registro.json`).clicables, 2), []);
  assert.ok(validarGuion(leerJson(`${RAIZ}/skills/archify/guion.json`), [], 2).some((x) => x.includes('no es un botón')));
  assert.deepEqual(validarReto(leerJson(`${RAIZ}/skills/archify/reto.json`)), []);
  assert.ok(validarReto({prompt: 'usa la skill y guarda en resultado.html por favor ya mismo'}).length);
});

test('enlace: sube el video intacto a su rama, sin tocar la actual, y solo guarda el último', async () => {
  const {enlazarVideo} = await import('../scripts/lib/enlace.mjs');
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'enlace-'));
  const g = (cwd, ...a) => execFileSync('git', a, {cwd, encoding: 'utf8', maxBuffer: 2 ** 27}).trim();
  try {
    const [bare, w] = ['b.git', 'w'].map((x) => path.join(T, x));
    g(T, 'init', '-q', '--bare', bare); g(T, 'init', '-q', w);
    g(w, 'config', 'user.name', 'x'); g(w, 'config', 'user.email', 'x@x');
    g(w, 'remote', 'add', 'origin', bare); g(w, 'commit', '-q', '--allow-empty', '-m', 'a');
    const antes = g(w, 'rev-parse', 'HEAD');
    const v = path.join(T, 'v.mp4');
    fs.writeFileSync(v, Buffer.from([0, 13, 10, 255, 10]));
    await enlazarVideo('uno', {video: v, cwd: w});
    const url = await enlazarVideo('dos', {video: v, cwd: w});
    assert.equal(g(bare, 'ls-tree', '--name-only', 'video-listo'), 'dos.mp4');
    assert.equal(g(bare, 'rev-list', '--count', 'video-listo'), '1');
    assert.equal(g(bare, 'rev-parse', 'video-listo:dos.mp4'), g(w, 'hash-object', '--no-filters', v));
    assert.equal(url, `https://raw.githubusercontent.com/RoyFarid/skill-o-humo/${g(bare, 'rev-parse', 'video-listo')}/dos.mp4`);
    assert.equal(g(w, 'rev-parse', 'HEAD'), antes);
    assert.equal(g(w, 'status', '--porcelain'), '');
  } finally { fs.rmSync(T, {recursive: true, force: true}); }
});
