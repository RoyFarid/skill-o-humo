// Enciende VoiceStudio en Docker, instala el motor y crea tu voz. Se puede repetir: salta lo ya hecho.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {spawn} from 'cross-spawn';
import {Alto, RAIZ, config, correr, guardarJson, log} from './lib/util.mjs';
import {viva} from './lib/voz.mjs';

const {values: op} = parseArgs({options: {apagar: {type: 'boolean'}, rehacer: {type: 'boolean'}, nombre: {type: 'string', default: 'roy'}}});
const ENV = path.join(RAIZ, '.env');
const COMPOSE = ['compose', '--env-file', ENV, '-f', path.join(RAIZ, 'voz', 'docker-compose.yml')];
const dormir = (s) => new Promise((r) => setTimeout(r, s * 1000));

/** Muestra el avance en vivo (las descargas son largas). */
const enVivo = (args) => new Promise((ok, mal) => {
  spawn('docker', args, {cwd: RAIZ, stdio: 'inherit'})
    .on('error', () => mal(new Alto('No encuentro Docker.')))
    .on('close', (c) => (c ? mal(new Alto(`docker ${args.at(-1)} terminó con error ${c}. El detalle está arriba.`)) : ok()));
});
const dentro = (args, minutos = 5) => correr('docker', [...COMPOSE, 'exec', '-T', 'voz', ...args], {minutos});
// La instalación de motores solo se acepta desde dentro del contenedor.
const api = async (metodo, ruta, extra = [], minutos = 5) => {
  const t = await dentro(['curl', '-sS', '--fail-with-body', '-X', metodo, ...extra, `http://127.0.0.1:3900${ruta}`], minutos);
  try { return JSON.parse(t); } catch { return t; }
};

function clave() {
  const t = fs.existsSync(ENV) ? fs.readFileSync(ENV, 'utf8') : '';
  if (/^VOICESTUDIO_API_KEY=\S+/m.test(t)) return;
  fs.writeFileSync(ENV, `${t}${t && !t.endsWith('\n') ? '\n' : ''}VOICESTUDIO_API_KEY=${crypto.randomBytes(32).toString('base64url')}\n`);
}

async function motor() {
  const ruta = '/engines/sidecar/voxcpm2/install';
  if ((await api('GET', `${ruta}/status`)).installed) return log('   VoxCPM2 ya estaba instalado');
  await api('POST', ruta);
  let ultimo = '';
  for (let i = 0; i < 1080; i++) {
    await dormir(5);
    const e = await api('GET', `${ruta}/status`);
    const paso = e.job?.steps?.find((s) => ['running', 'active', 'in_progress'].includes(s.state ?? s.status));
    const texto = paso?.label ?? paso?.name ?? paso?.id ?? e.job?.state ?? '';
    if (texto && texto !== ultimo) log(`   ${(ultimo = texto)}`);
    if (e.job?.error) throw new Alto(`No se instaló VoxCPM2: ${e.job.error}\n${e.job.remediation ?? ''}`);
    if (e.installed && !['running', 'queued', 'started'].includes(e.job?.state)) return log('   VoxCPM2 instalado');
  }
  throw new Alto('VoxCPM2 lleva más de 90 minutos instalándose. Vuelve a correr npm run voz.');
}

async function perfil() {
  const muestra = fs.readdirSync(path.join(RAIZ, 'voz')).find((f) => /^muestra\.(wav|mp3|m4a|ogg|opus|flac|webm|mp4|aac)$/i.test(f));
  const lista = await api('GET', '/profiles');
  const previos = (Array.isArray(lista) ? lista : (lista.profiles ?? [])).filter((p) => p.name?.toLowerCase() === op.nombre.toLowerCase());
  if (previos.length && !op.rehacer) return true;
  if (!muestra) {
    log('\nFALTA tu voz: guarda tu grabación en la carpeta "voz" con el nombre "muestra" (muestra.m4a, muestra.mp3...) y vuelve a correr npm run voz.');
    return false;
  }
  for (const p of previos) await api('DELETE', `/profiles/${p.id}`);
  const destino = `/tmp/muestra${path.extname(muestra).toLowerCase()}`;
  await correr('docker', [...COMPOSE, 'cp', path.join(RAIZ, 'voz', muestra), `voz:${destino}`]);
  await api('POST', '/profiles', ['--form-string', `name=${op.nombre}`, '--form-string', 'language=es', '--form-string', 'engine=voxcpm2', '-F', `ref_audio=@${destino}`]);
  log(`   perfil "${op.nombre}" creado`);
  return true;
}

async function main() {
  if (op.apagar) return enVivo([...COMPOSE, 'stop']);
  await correr('docker', ['info', '--format', '{{.ServerVersion}}'], {minutos: 1}).catch(() => { throw new Alto('Docker no está encendido. Abre Docker Desktop, espera a que diga "Engine running" y repite.'); });
  clave();
  log('1/5 Descargo y enciendo VoiceStudio (la primera vez son varios GB)');
  await enVivo([...COMPOSE, 'up', '-d']);
  log('2/5 Espero a que arranque');
  for (let i = 0; !(await viva()); i++) {
    if (i > 120) throw new Alto('No arrancó en 10 minutos. Mira el motivo en Docker Desktop, contenedor skill-o-humo-voz.');
    await dormir(5);
  }
  log('3/5 Tarjeta gráfica');
  const gpu = await dentro(['python3', '-c', 'import torch;print(torch.cuda.get_device_name(0) if torch.cuda.is_available() else "NO")']);
  if (gpu.trim().endsWith('NO')) throw new Alto('Docker no ve tu tarjeta NVIDIA. Actualiza el controlador y Docker Desktop (con WSL 2).');
  log(`   ${gpu.trim().split('\n').at(-1)}`);
  log('4/5 Motor de voz');
  await motor();
  await api('POST', '/models/install', ['-H', 'Content-Type: application/json', '-d', '{"repo_id":"Systran/faster-whisper-small"}'])
    .then(() => log('   control de pronunciación: descargando en segundo plano'), (e) => log(`   sin control de pronunciación por ahora: ${e.message.split('\n').at(-1).slice(0, 200)}`));
  log('5/5 Tu voz');
  if (!(await perfil())) { process.exitCode = 2; return; }
  Object.assign(config.voz, {modelo: 'voxcpm2', voz: op.nombre, velocidad: 1, tomas: 3, dirigir: true});
  guardarJson(path.join(RAIZ, 'config.json'), config);
  log('\nListo. La voz queda encendida en http://localhost:3900 (la clave está en el archivo .env).\nHaz el video con: npm run tiktok -- usuario/repo');
}

main().catch((e) => { console.error(e instanceof Alto ? `\nALTO: ${e.message}` : e); process.exitCode = 1; });
