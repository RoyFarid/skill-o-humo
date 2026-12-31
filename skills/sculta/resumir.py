"""Junta corridas.json, el tamaño del código y verificar.py en resultados.json. Uso: python resumir.py (necesita trimesh)."""
import json, statistics as st, subprocess, sys
from pathlib import Path
C = json.load(open('corridas.json')); R = {}
for l in ('blender', 'sculta'):
    cs = C[l+'Corridas']; D = [Path('corridas')/f'{l}-{n}' for n in (1, 2, 3)]
    R[l] = {'tokens': st.median(c['tokens'] for c in cs)-C['base'], 'segundos': round(st.median(c['ms'] for c in cs)/1000, 1),
            'bytesCodigo': st.median(sum(f.stat().st_size for f in d.iterdir() if f.suffix in ('.py', '.sculta')) for d in D),
            'medidas': [json.loads(subprocess.run([sys.executable, 'verificar.py', d], capture_output=True, text=True).stdout)['total'][0] for d in D], 'total': 18}
b, s = R['blender'], R['sculta']
R['vecesMenosCodigo'] = round(b['bytesCodigo']/s['bytesCodigo'], 1); R['tokensExtra'] = round((s['tokens']/b['tokens']-1)*100); R['tiempoMenos'] = round((1-s['segundos']/b['segundos'])*100)
json.dump(R, open('resultados.json', 'w'), ensure_ascii=False, indent=1); print(json.dumps(R, ensure_ascii=False))
