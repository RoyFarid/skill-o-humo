// npm run enlace -- nombre [ruta/al/video.mp4]   sube el video original y da un enlace para Metricool
import {enlazarVideo} from './lib/enlace.mjs';
import {Alto} from './lib/util.mjs';

const [nombre, video] = process.argv.slice(2);
try {
  if (!nombre) throw new Alto('Uso: npm run enlace -- nombre [ruta/al/video.mp4]');
  console.log(await enlazarVideo(nombre, video ? {video} : {}));
} catch (e) {
  console.error(e instanceof Alto ? e.message : e);
  process.exitCode = 1;
}
