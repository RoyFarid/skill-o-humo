import fs from 'node:fs';
import path from 'node:path';
import {RAIZ, Alto, config, correr} from './util.mjs';

const RAMA = 'video-listo';

export const urlVideo = (repoPublico, commit, archivo) =>
  `https://raw.githubusercontent.com/${repoPublico.replace(/^(https:\/\/)?github\.com\//, '')}/${commit}/${archivo}`;

// Sube el video original a una rama aparte que solo guarda el último, para que el repo no engorde.
// No toca la rama actual ni los archivos de trabajo.
export async function enlazarVideo(nombre, {video = path.join(RAIZ, 'out', nombre, 'video.mp4'), cwd = RAIZ} = {}) {
  if (!/^[\w-][\w.-]*$/.test(nombre)) throw new Alto('Ese nombre no es válido.');
  if (!fs.existsSync(video)) throw new Alto(`No encuentro ${video}`);
  const mb = fs.statSync(video).size / 2 ** 20;
  if (mb > 95) throw new Alto(`El video pesa ${mb.toFixed(0)} MB y GitHub acepta hasta 100.`);
  const git = async (args, entrada) => (await correr('git', args, {cwd, entrada, minutos: 20})).trim();
  const archivo = `${nombre}.mp4`;
  const blob = await git(['hash-object', '-w', '--no-filters', '--', path.resolve(video)]);
  const arbol = await git(['mktree'], `100644 blob ${blob}\t${archivo}\n`);
  const commit = await git(['commit-tree', arbol, '-m', `video: ${nombre}`]);
  await git(['push', '--force', 'origin', `${commit}:refs/heads/${RAMA}`]);
  return urlVideo(config.repoPublico, commit, archivo);
}
