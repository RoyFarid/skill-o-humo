// Convierte doc.html en memoria.pdf; las páginas "escaneadas" quedan como foto, sin texto dentro.
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import puppeteer from 'puppeteer-core';
import {rutaNavegador} from '../../../scripts/lib/capturar.mjs';
const b = await puppeteer.launch({executablePath: await rutaNavegador(), headless: true, args: process.platform === 'linux' ? ['--no-sandbox'] : []});
const p = await b.newPage();
await p.setViewport({width: 794, height: 1123, deviceScaleFactor: 2});
await p.goto(pathToFileURL('doc.html').href);
const malas = await p.$$eval('.p', (s) => s.map((x, i) => (x.scrollHeight > x.clientHeight + 1 || x.scrollWidth > x.clientWidth + 1 ? i + 1 : 0)).filter(Boolean));
console.log('páginas que se desbordan:', malas.join() || 'ninguna');
for (const i of JSON.parse(fs.readFileSync('escaneadas.json'))) {
  const h = (await p.$$('.p'))[i];
  const foto = await h.screenshot({encoding: 'base64', type: 'jpeg', quality: 72});
  await h.evaluate((e, f) => { e.innerHTML = `<img src="data:image/jpeg;base64,${f}" style="position:absolute;inset:0;width:100%;height:100%;filter:grayscale(.75) contrast(.93) brightness(.96);transform:rotate(-.9deg) scale(1.01)">`; }, foto);
}
await new Promise((r) => setTimeout(r, 400));
await p.pdf({path: process.argv[2] ?? 'memoria.pdf', printBackground: true, preferCSSPageSize: true});
await b.close();
