import {config, correr, log} from './lib/util.mjs';
import {rutaNavegador} from './lib/capturar.mjs';
import {viva} from './lib/voz.mjs';

const pruebas = [
  ['Node 20 o más', async () => { if (Number(process.versions.node.split('.')[0]) < 20) throw new Error('actualiza Node'); return process.version; }],
  ['git', async () => (await correr('git', ['--version'])).trim()],
  ['Claude Code', async () => (await correr('claude', ['--version'])).trim()],
  ['Sesión de Claude', async () => {
    const t = await correr('claude', ['auth', 'status']).catch((e) => e.message);
    if (!/"loggedIn":\s*true/.test(t)) throw new Error('abre "claude" en una terminal e inicia sesión');
    return 'iniciada';
  }],
  ['Chrome para Remotion', rutaNavegador],
  ['VoiceStudio', async () => { if (!(await viva())) throw new Error(`no responde en ${config.voz.url}; ábrelo`); return config.voz.url; }],
];
let mal = 0;
for (const [n, f] of pruebas) {
  try { log(`OK     ${n}: ${await f()}`); } catch (e) { mal++; log(`FALTA  ${n}: ${e.message.split('\n')[0]}`); }
}
process.exitCode = mal ? 1 : 0;
