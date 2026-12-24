import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {correr, limpiarArchivo, Alto} from './util.mjs';

export function leerPedido(texto) {
  const m = /^([\w.-]+\/[\w.-]+?)(?:@([\w.-]+))?$/.exec(texto.trim());
  if (!m) throw new Alto(`"${texto}" no es un repo. Usa usuario/repo o usuario/repo@skill, por ejemplo tt-a1i/archify@archify.`);
  return {repo: m[1], skill: m[2] ?? null};
}

const nombreDe = (md, carpeta) => /^name:\s*["']?([\w.-]+)/m.exec(md)?.[1] ?? carpeta;

export function buscarSkills(raiz) {
  const r = [];
  const andar = (d, n) => {
    if (n > 6) return;
    for (const e of fs.readdirSync(d, {withFileTypes: true})) {
      if (e.name === '.git' || e.name === 'node_modules') continue;
      const f = path.join(d, e.name);
      if (e.isDirectory()) andar(f, n + 1);
      else if (e.isFile() && e.name === 'SKILL.md') {
        const md = fs.readFileSync(f, 'utf8');
        r.push({nombre: nombreDe(md, path.basename(d)), dir: d, md});
      }
    }
  };
  andar(raiz, 0);
  return r;
}

export function elegirSkill(lista, pedida, repo) {
  const nombres = [...new Set(lista.map((s) => s.nombre))];
  if (!nombres.length) throw new Alto(`${repo} no tiene ningún SKILL.md.`);
  const quiero = pedida ?? (nombres.length === 1 ? nombres[0] : nombres.find((n) => n === repo.split('/')[1]));
  const s = lista.find((x) => x.nombre === quiero);
  if (!s) throw new Alto(`${repo} trae varias skills. Elige una con ${repo}@nombre:\n  ${nombres.join('\n  ')}`);
  if (!/^[\w-][\w.-]{0,63}$/.test(s.nombre)) throw new Alto('La skill tiene un nombre que no puedo usar como carpeta.');
  return s;
}

export async function traerSkill(pedido) {
  const {repo, skill} = leerPedido(pedido);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'humo-repo-'));
  await correr('git', ['clone', '--depth', '1', '--quiet', `https://github.com/${repo}.git`, tmp]);
  const commit = (await correr('git', ['-C', tmp, 'rev-parse', 'HEAD'])).trim();
  const s = elegirSkill(buscarSkills(tmp), skill, repo);
  return {...s, repo, commit, tmp};
}

export function carpetaDePrueba(skill) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'humo-prueba-'));
  if (skill) {
    fs.cpSync(skill.dir, path.join(dir, '.claude', 'skills', skill.nombre), {
      recursive: true,
      filter: (f) => !fs.lstatSync(f).isSymbolicLink() && path.basename(f) !== '.git',
    });
  }
  return dir;
}

const TEXTO = /\.(html?|svg|md|txt|json|js|mjs|ts|tsx|jsx|css|py|csv|sql|ya?ml)$/i;

/** Copia lo que Claude dejó en la carpeta de prueba (hasta 20 MB). */
export function guardarSalida(de, a) {
  let total = 0;
  const andar = (d, rel) => {
    for (const e of fs.readdirSync(d, {withFileTypes: true})) {
      if (['.claude', 'node_modules', '.git'].includes(e.name) || e.name.startsWith('.env')) continue;
      const f = path.join(d, e.name);
      const r = path.join(rel, e.name);
      if (e.isDirectory()) andar(f, r);
      else if (e.isFile()) {
        total += fs.statSync(f).size;
        if (total > 20e6) throw new Alto('La prueba generó más de 20 MB; revisa el prompt.');
        fs.mkdirSync(path.dirname(path.join(a, r)), {recursive: true});
        if (TEXTO.test(e.name)) fs.writeFileSync(path.join(a, r), limpiarArchivo(fs.readFileSync(f, 'utf8'), de));
        else fs.copyFileSync(f, path.join(a, r));
      }
    }
  };
  andar(de, '');
}
