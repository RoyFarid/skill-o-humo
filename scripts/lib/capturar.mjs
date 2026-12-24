import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {ensureBrowser} from '@remotion/renderer';
import {marked} from 'marked';
import puppeteer from 'puppeteer-core';
import {config, Alto} from './util.mjs';

const VISIBLES = ['.html', '.htm', '.svg', '.png', '.jpg', '.jpeg', '.webp', '.md', '.txt', '.csv', '.json', '.js', '.ts', '.tsx', '.py', '.css', '.sql'];
const escapar = (s) => s.replace(/[&<>]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'})[c]);

export function buscarResultado(dir) {
  const todos = [];
  const andar = (d, n) => {
    if (n > 4) return;
    for (const e of fs.readdirSync(d, {withFileTypes: true})) {
      if (e.name === 'node_modules' || e.name === '.claude' || e.name === '.git') continue;
      const f = path.join(d, e.name);
      if (e.isDirectory()) andar(f, n + 1);
      else if (VISIBLES.includes(path.extname(e.name).toLowerCase())) todos.push(f);
    }
  };
  andar(dir, 0);
  const nota = (f) => (path.parse(f).name === 'resultado' ? 100 : 0) - VISIBLES.indexOf(path.extname(f).toLowerCase());
  return todos.sort((a, b) => nota(b) - nota(a))[0] ?? null;
}

export async function rutaNavegador() {
  const navegador = process.env.HUMO_NAVEGADOR || config.navegador;
  const s = await ensureBrowser(navegador ? {browserExecutable: navegador} : {});
  if (!s.path) throw new Alto('No pude preparar Chrome para las capturas.');
  return s.path;
}

const abrir = async () => puppeteer.launch({executablePath: await rutaNavegador(), headless: true, args: process.platform === 'linux' ? ['--no-sandbox'] : []});
const VISTA = {width: 1280, height: 900, deviceScaleFactor: 2};
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/** Botones que se ven en la primera pantalla, con su nombre y su lugar. */
const listarClicables = () => {
  const vistos = new Set();
  const r = [];
  document.querySelectorAll('[data-humo]').forEach((e) => e.removeAttribute('data-humo'));
  document.querySelectorAll('button, [role=button], [role=switch], [role=tab], summary, input[type=checkbox], select').forEach((e) => {
    const c = e.getBoundingClientRect();
    const st = getComputedStyle(e);
    const nombre = (e.getAttribute('aria-label') || e.innerText || e.title || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    const x = c.left + c.width / 2;
    const y = c.top + c.height / 2;
    if (!nombre || vistos.has(nombre) || c.width < 12 || c.height < 12 || x < 0 || y < 0 || x > innerWidth || y > innerHeight) return;
    if (st.visibility === 'hidden' || st.pointerEvents === 'none' || e.disabled || Number(st.opacity) < 0.3) return;
    const arriba = document.elementFromPoint(x, y);
    if (!arriba || !(e.contains(arriba) || arriba.contains(e))) return;
    vistos.add(nombre);
    e.setAttribute('data-humo', nombre);
    r.push({nombre, x: x / innerWidth, y: y / innerHeight});
  });
  return r;
};

/** Hace clic de verdad en el resultado y fotografía cada cambio. */
export async function usarResultado(archivo, clics, dir) {
  const b = await abrir();
  try {
    const p = await b.newPage();
    await p.setViewport(VISTA);
    await p.goto(pathToFileURL(archivo).href, {waitUntil: 'load', timeout: 60_000});
    await espera(2500);
    const inicio = p.url().split('#')[0];
    await p.screenshot({path: path.join(dir, 'uso-0.png')});
    const pasos = [];
    for (const [i, nombre] of clics.entries()) {
      const c = (await p.evaluate(listarClicables)).find((x) => x.nombre === nombre);
      if (!c) throw new Alto(`Al usar el resultado no encontré el botón "${nombre}".`);
      await p.mouse.click(c.x * VISTA.width, c.y * VISTA.height);
      await espera(1300);
      if (p.url().split('#')[0] !== inicio || (await b.pages()).filter((x) => x.url() !== 'about:blank').length > 1) throw new Alto(`"${nombre}" abre otra página; elige otro botón.`);
      await p.screenshot({path: path.join(dir, `uso-${i + 1}.png`)});
      pasos.push(c);
    }
    return pasos;
  } finally {
    await b.close();
  }
}

/** Fotografía el archivo tal cual lo dejó Claude, sin retoques. */
export async function capturar(archivo, salida) {
  const b = await abrir();
  try {
    const p = await b.newPage();
    await p.setViewport(VISTA);
    const ext = path.extname(archivo).toLowerCase();
    if (['.html', '.htm'].includes(ext)) {
      await p.goto(pathToFileURL(archivo).href, {waitUntil: 'load', timeout: 60_000});
    } else if (['.svg', '.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
      const mime = {'.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp'}[ext] ?? 'image/jpeg';
      const datos = fs.readFileSync(archivo).toString('base64');
      await p.setContent(`<body style="margin:0;background:#fff"><img style="width:100%;display:block" src="data:${mime};base64,${datos}">`);
    } else {
      const t = fs.readFileSync(archivo, 'utf8');
      const cuerpo = ext === '.md' ? marked.parse(t) : `<pre>${escapar(t)}</pre>`;
      await p.setContent(`<meta charset="utf-8"><style>body{margin:0;padding:56px 72px;font:26px/1.5 system-ui,sans-serif;color:#17181a;background:#fff}pre{font:22px/1.5 monospace;white-space:pre-wrap}table{border-collapse:collapse}td,th{border:1px solid #bbb;padding:8px 14px}</style>${cuerpo}`);
    }
    await p.evaluate(() => document.fonts?.ready.then(() => true));
    await espera(2500);
    const clicables = ['.html', '.htm'].includes(ext) ? (await p.evaluate(listarClicables)).slice(0, 25) : [];
    const alto = await p.evaluate(() => Math.max(document.documentElement.scrollHeight, 300));
    const h = Math.min(alto, 2600);
    await p.screenshot({path: salida, clip: {x: 0, y: 0, width: 1280, height: h}, captureBeyondViewport: true});
    return {medida: {ancho: 1280, alto: h, cortada: alto > h}, clicables};
  } finally {
    await b.close();
  }
}
