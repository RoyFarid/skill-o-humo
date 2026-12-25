"""Segundo PDF FICTICIO: 36 diapositivas con poco texto. Mismo número de páginas que memoria.pdf."""
import json, random
R = random.Random(36)
T = ['Dónde estamos','Qué cambió','La ruta norte','La ruta sur','Clientes nuevos','Clientes que se fueron','Una cámara más','Menos merma','Más puntualidad','El equipo','La flota','El combustible','La energía solar','Los domingos','Paita','Olmos','Callao','Lurín','Chincha','Matarani','El Niño','Los seguros','La app interna','Los turnos','La capacitación','Las visitas','Los reclamos','Las devoluciones','El presupuesto','Lo que paramos','Lo que sigue','Primer trimestre','Segundo trimestre','Tercer trimestre','Cuarto trimestre']
F = ['Avance según lo previsto','Pendiente de aprobación','Responsable: {p}','Costo estimado: S/ {n} mil','Meta: {k} %','Plazo: {d} días','Quedan {c} tareas abiertas']
N = ['Ada Pinedo','Bruno Cáceda','Celia Yupanqui','Darío Rentería','Elsa Mogollón']
P, datos = [], []
for i, t in enumerate(T):
    d = dict(p=R.choice(N), n=R.randint(20, 990), k=R.randint(40, 99), d=R.randint(10, 180), c=R.randint(2, 30))
    datos.append(d); fs = R.sample(F[2:], 3)
    col = ['#0b4f66','#e9f1f4','#e08a1e'][i % 3]; tinta = '#1c2a33' if i % 3 == 1 else '#fff'
    P.append((t, fs, f'<section style="background:{col};color:{tinta}"><div class="c"></div><h1>{t}</h1>' + ''.join(f'<p>{x.format(**d)}</p>' for x in fs) + f'<small>{i+2}</small></section>'))
Q = []
for i in [3, 8, 14, 17, 20, 23, 26, 28, 31, 34]:
    t, fs, _ = P[i]; f = fs[0]; k = f[f.index('{')+1]
    Q.append((f'En la diapositiva "{t}", ¿qué valor aparece en "{f.split(":")[0].split("{")[0].strip()}"?', str(datos[i][k])))
open('doc.html','w').write('<!doctype html><meta charset="utf-8"><style>@page{size:297mm 167mm;margin:0}*{box-sizing:border-box}body{margin:0;font-family:"Liberation Sans"}section{width:297mm;height:167mm;padding:22mm;position:relative;overflow:hidden;page-break-after:always}section:last-child{page-break-after:auto}h1{font-size:44pt;margin:0 0 12mm;position:relative}p{font-size:21pt;margin:0 0 5mm;position:relative}small{position:absolute;right:12mm;bottom:9mm}.c{position:absolute;right:-30mm;bottom:-40mm;width:150mm;height:150mm;border-radius:50%;border:20mm solid #0b6e8a;opacity:.45}</style>'
  + '<section style="background:#0b4f66;color:#fff"><div class="c"></div><h1>Nevada Sur Logística</h1><p>Resumen para el equipo, 2026</p><p>Documento ficticio, creado para una prueba</p></section>' + ''.join(x[2] for x in P))
open('escaneadas.json','w').write('[]')
json.dump([{'n':i+1,'pregunta':a,'respuesta':b} for i,(a,b) in enumerate(Q)], open('respuestas-ligero.json','w'), ensure_ascii=False, indent=1)
open('preguntas-ligero.txt','w').write('\n'.join(f'{i+1}. {a}' for i,(a,_) in enumerate(Q))+'\n')
