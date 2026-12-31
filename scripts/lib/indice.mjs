import fs from 'node:fs';
import path from 'node:path';
import {RAIZ, leerJson} from './util.mjs';

/** Reescribe la tabla de pruebas del README con lo que hay en skills/. */
export function actualizarIndice() {
  const S = path.join(RAIZ, 'skills');
  const filas = fs.readdirSync(S).sort().filter((n) => fs.existsSync(path.join(S, n, 'guion.json'))).map((n) => {
    const [meta0, g0] = ['meta.json', 'guion.json'].map((x) => leerJson(path.join(S, n, x)));
    if (meta0.duelo === '3d') {
      const r = leerJson(path.join(S, n, 'resultados.json'));
      const celda = (t, x) => `${t}: ${Math.round(x.segundos)} s, ${Math.min(...x.medidas)}/${x.total} medidas`;
      return `| [${n}](skills/${n}) | [${meta0.repo}](https://github.com/${meta0.repo}) | ${celda('Blender', r.blender)} | ${celda(meta0.nombre, r.sculta)} | ${g0.veredicto === 'skill' ? 'Skill' : 'Humo'} |`;
    }
    if (meta0.tipo === 'medicion') {
      const r = leerJson(path.join(S, n, 'resultados.json')).complejo;
      const celda = (x) => `${x.porcentaje} % del contexto, ${Math.min(...x.aciertos)}/${x.total}`;
      return `| [${n}](skills/${n}) | [${meta0.repo}](https://github.com/${meta0.repo}) | ${celda(r.sin)} | ${celda(r.con)} | ${g0.veredicto === 'skill' ? 'Skill' : 'Humo'} |`;
    }
    const [meta, g, sin, con] = ['meta.json', 'guion.json', 'sin/registro.json', 'con/registro.json'].map((x) => leerJson(path.join(S, n, x)));
    const nota = con.origen.startsWith('piloto') ? ' (piloto)' : '';
    return `| [${n}](skills/${n})${nota} | [${meta.repo}](https://github.com/${meta.repo}) | [captura](skills/${n}/sin/captura.png) · [archivo](skills/${n}/sin/${sin.archivo}) | [captura](skills/${n}/con/captura.png) · [archivo](skills/${n}/con/${con.archivo}) | ${g.veredicto === 'skill' ? 'Skill' : 'Humo'} |`;
  });
  const tabla = ['| Prueba | Skill original | Sin skill | Con skill | Veredicto |', '|---|---|---|---|---|', ...filas].join('\n');
  const R = path.join(RAIZ, 'README.md');
  const t = fs.readFileSync(R, 'utf8');
  fs.writeFileSync(R, t.replace(/(<!-- pruebas -->)[\s\S]*?(<!-- \/pruebas -->)/, (_, a, b) => `${a}\n${tabla}\n${b}`));
}
