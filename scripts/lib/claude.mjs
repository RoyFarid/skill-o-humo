import {config, correr, limpiar, log, Alto} from './util.mjs';

const base = () => [
  '-p', '--output-format', 'stream-json', '--verbose', '--no-session-persistence',
  // Solo la configuración de la carpeta de prueba: ni tus skills ni tus MCP personales contaminan la comparación.
  '--setting-sources', 'project', '--strict-mcp-config', '--permission-mode', 'acceptEdits',
  ...(config.claude.modelo ? ['--model', config.claude.modelo] : []),
];

export function pasoLegible(bloque) {
  const i = bloque.input ?? {};
  const corto = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 90);
  if (bloque.name === 'Skill') return `Skill(${corto(i.skill ?? i.command)})`;
  if (bloque.name === 'Bash') return `$ ${corto(i.command)}`;
  return `${bloque.name}(${corto(i.file_path ?? i.pattern ?? i.path ?? '').split(/[\\/]/).pop()})`;
}

/** Lee el stream-json de Claude Code y devuelve pasos reales, texto final y métricas. */
export function leerStream(lineas) {
  const r = {pasos: [], texto: '', segundos: null, modelo: null, usoSkill: [], error: null};
  for (const l of lineas) {
    let e;
    try { e = JSON.parse(l); } catch { continue; }
    if (e.type === 'system' && e.subtype === 'init') r.modelo = e.model;
    if (e.type === 'assistant') {
      for (const b of e.message?.content ?? []) {
        if (b.type !== 'tool_use') continue;
        r.pasos.push(pasoLegible(b));
        if (b.name === 'Skill') r.usoSkill.push(String(b.input?.skill ?? b.input?.command ?? ''));
      }
    }
    if (e.type === 'result') {
      r.texto = e.result ?? '';
      r.segundos = Math.round((e.duration_ms ?? 0) / 1000);
      if (e.is_error) r.error = e.result || e.subtype || 'error desconocido';
    }
  }
  return r;
}

/** Corre un prompt como lo haría cualquiera en Claude Code. */
export async function usarClaude(prompt, {cwd, sinSkills = false, disponibles = null, minutos = config.claude.minutosMaximo}) {
  const lineas = [];
  const args = [...base(), ...(sinSkills ? ['--disable-slash-commands'] : [])];
  // disponibles: lista cerrada para los pasos que solo piensan (guion, reto). null = prueba real.
  if (disponibles) args.push('--tools', disponibles.join(','));
  else args.push('--allowedTools', config.claude.herramientas.join(','));
  await correr('claude', args, {cwd, entrada: prompt, minutos, alLinea: (l) => lineas.push(l)}).catch((e) => {
    const r = leerStream(lineas);
    throw r.error ? new Alto(`Claude respondió con error: ${r.error}`) : e;
  });
  const r = leerStream(lineas);
  if (r.error) throw new Alto(`Claude respondió con error: ${r.error}`);
  r.pasos = r.pasos.map((p) => limpiar(p, [cwd]));
  r.texto = limpiar(r.texto, [cwd]);
  return r;
}

export function extraerJson(texto) {
  const a = texto.indexOf('{');
  const b = texto.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('la respuesta no trae JSON');
  return JSON.parse(texto.slice(a, b + 1));
}

/** Pide JSON y, si no pasa la validación, devuelve los errores a Claude (máximo 3 intentos). */
export async function pedirJson(prompt, validar, opciones) {
  let extra = '';
  for (let n = 1; n <= 3; n++) {
    const {texto} = await usarClaude(prompt + extra, opciones);
    let problemas;
    try {
      const d = extraerJson(texto);
      problemas = validar(d);
      if (!problemas.length) return d;
    } catch (e) {
      problemas = [e.message];
    }
    log(`   intento ${n}: ${problemas.join('; ')}`);
    extra = `\n\nTu respuesta anterior falló: ${problemas.join('; ')}. Responde solo con el JSON corregido completo.\nRespuesta anterior:\n${texto}`;
  }
  throw new Alto('Claude no logró devolver un JSON válido en 3 intentos.');
}
