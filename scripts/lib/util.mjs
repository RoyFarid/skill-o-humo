import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'cross-spawn';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const leerJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
export const guardarJson = (f, d) => {
  fs.mkdirSync(path.dirname(f), {recursive: true});
  fs.writeFileSync(f, JSON.stringify(d, null, 2) + '\n');
};
// Claves locales (.env no se sube al repo).
if (fs.existsSync(path.join(RAIZ, '.env'))) process.loadEnvFile(path.join(RAIZ, '.env'));
export const config = leerJson(path.join(RAIZ, 'config.json'));
export const log = (m) => console.log(m);

export class Alto extends Error {}

/** Ejecuta un programa sin shell (los argumentos nunca se interpretan). */
export function correr(cmd, args, {cwd = RAIZ, entrada, minutos = 5, alLinea} = {}) {
  return new Promise((ok, mal) => {
    const env = {...process.env};
    delete env.CLAUDECODE; // permite lanzarlo también desde una sesión de Claude Code
    const p = spawn(cmd, args, {cwd, env, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true});
    let out = '';
    let err = '';
    let resto = '';
    let vencido = false;
    const reloj = setTimeout(() => {
      vencido = true;
      // En Windows, claude y npm son .cmd: hay que cerrar el arbol completo.
      if (process.platform === 'win32') spawn('taskkill', ['/pid', String(p.pid), '/T', '/F']);
      else p.kill('SIGTERM');
    }, minutos * 60_000);
    p.stdout.setEncoding('utf8');
    p.stderr.setEncoding('utf8');
    p.stdout.on('data', (d) => {
      out += d;
      if (!alLinea) return;
      const lineas = (resto + d).split('\n');
      resto = lineas.pop();
      lineas.forEach((l) => alLinea(l));
    });
    p.stderr.on('data', (d) => (err += d));
    p.stdin.on('error', () => {});
    p.on('error', (e) => {
      clearTimeout(reloj);
      mal(e.code === 'ENOENT' ? new Alto(`No encuentro "${cmd}". Instálalo y vuelve a intentar.`) : e);
    });
    p.on('close', (codigo) => {
      clearTimeout(reloj);
      if (alLinea && resto) alLinea(resto);
      if (vencido) mal(new Alto(`"${cmd}" pasó de ${minutos} minutos y lo detuve.`));
      else if (codigo) mal(new Alto(`"${cmd}" terminó con error ${codigo}:\n${(err || out).slice(-1500)}`));
      else ok(out);
    });
    p.stdin.end(entrada ?? '');
  });
}

const cambiarRutas = (t, rutas) => {
  const todas = rutas.filter(Boolean).flatMap((r) => {
    try { return [r, fs.realpathSync(r)]; } catch { return [r]; }
  });
  for (const r of [...new Set(todas)].sort((a, b) => b.length - a.length)) {
    for (const v of [r, r.replaceAll('\\', '/'), r.replaceAll('\\', '\\\\')]) t = t.replaceAll(v, '.');
  }
  return t;
};
const SECRETOS = /\b(sk-[\w-]{12,}|gh[pousr]_\w{20,}|github_pat_\w{20,}|AKIA[0-9A-Z]{16})\b/g;

/** Para los archivos que genera Claude: rutas personales y secretos, sin tocar el resto. */
export const limpiarArchivo = (t, cwd) => cambiarRutas(t, [cwd, os.homedir()]).replace(SECRETOS, '[secreto]');

/** Para registros que saldrán en el video y en el repo público. */
export const limpiar = (t, extra = []) =>
  cambiarRutas(String(t), [...extra, RAIZ, os.homedir(), os.tmpdir()])
    .replace(SECRETOS, '[secreto]')
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}\b/gi, '[correo]');
