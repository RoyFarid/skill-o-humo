"""Corrige las corridas contra las respuestas y calcula los porcentajes. Uso: python3 medir.py"""
import json, re, statistics as st, unicodedata
C = json.load(open('corridas.json'))
def ll(s): return re.sub(r'[^a-z0-9.\- ]', '', unicodedata.normalize('NFD', s.lower().replace(',', '').replace('−','-')).encode('ascii','ignore').decode())
def bien(d, r):
    d, r = ll(d), ll(r)
    if re.fullmatch(r'-?[\d.]+', r):
        n = re.findall(r'-?\d+(?:\.\d+)?', d)
        return bool(n) and (n[0] == r or (r.startswith('-') and n[0] == r[1:] and 'negativ' in d))
    return r in d
sal = {}
for doc, arch in (('complejo','pdf/respuestas.json'), ('ligero','pdf/respuestas-ligero.json')):
    R = json.load(open(arch)); sal[doc] = {}
    for lado in ('sin','con'):
        cs = C[doc][lado]; tk = st.median(c['tokens'] for c in cs) - C['base']
        notas = [[bien(c['respuestas'][str(q['n'])], q['respuesta']) for q in R] for c in cs]
        tipos = {}
        for i, q in enumerate(R):
            t = tipos.setdefault(q.get('tipo','Texto'), [0,0]); t[1] += 1; t[0] += min(n[i] for n in notas)
        sal[doc][lado] = {'tokens': tk, 'porcentaje': round(tk/C['contexto']*100, 1), 'porPagina': round(tk/36), 'aciertos': [sum(n) for n in notas], 'total': len(R), 'porTipo': tipos, 'segundos': round(st.median(c['ms'] for c in cs)/1000, 1)}
s, c = sal['complejo']['sin']['tokens'], sal['complejo']['con']['tokens']; a, b = sal['ligero']['sin']['tokens'], sal['ligero']['con']['tokens']
sal['extraComplejo'] = round((c/s-1)*100); sal['vecesMenosLigero'] = round(a/b, 1)
json.dump(sal, open('resultados.json','w'), ensure_ascii=False, indent=1); print(json.dumps(sal, ensure_ascii=False))
