"""Genera la memoria anual FICTICIA de la prueba, su examen y sus respuestas. Semilla fija: siempre sale igual."""
import json, math, random, html
R = random.Random(20261225)
M = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Set','Oct','Nov','Dic']
MES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','setiembre','octubre','noviembre','diciembre']
n0 = lambda x: f'{x:,.0f}'
neg = lambda x: f'({n0(-x)})' if x < 0 else n0(x)
P = []   # páginas
Q = []   # examen: (categoría, pregunta, respuesta)
def pag(cuerpo, clase=''): P.append((clase, cuerpo))
def tabla(cab, filas, clase='', pie=''):
    c = ''.join(f'<tr>{"".join(h if h.startswith("<th") else f"<th>{h}</th>" for h in f)}</tr>' for f in cab)
    b = ''.join(f'<tr class="{k}">{"".join(x if str(x).startswith("<td") else f"<td>{x}</td>" for x in f)}</tr>' for k, f in filas)
    return f'<table class="{clase}"><thead>{c}</thead><tbody>{b}</tbody></table>' + (f'<p class="nota">{pie}</p>' if pie else '')

# ---------- texto corrido ----------
TEMAS = ['la cadena de frío','los almacenes satélite','la ruta costera','el corredor andino','la flota refrigerada','los contratos con agroexportadores','la trazabilidad por lote','el mantenimiento preventivo','la capacitación de operarios','el consumo de energía','los tiempos de descarga','la merma en tránsito','las cámaras de atmósfera controlada','los convenios con cooperativas']
VERBOS = ['mejoró de forma sostenida','exigió ajustes durante el segundo trimestre','avanzó más lento que lo previsto','se estabilizó tras la temporada alta','concentró buena parte de la inversión','mostró diferencias marcadas entre sedes','fue revisada por el comité de operaciones','se apoyó en proveedores locales']
CIERRES = ['lo que permitió atender picos de demanda sin contratar capacidad externa','aunque el efecto completo recién se verá en el siguiente ejercicio','y obligó a renegociar plazos con tres clientes','con un costo menor al presupuestado','sin que se reportaran incidentes de seguridad','pese a las lluvias que afectaron la sierra central','y dejó lecciones que ya forman parte del manual operativo','por lo que el directorio aprobó mantener el programa']
def parrafo(n=5):
    s = []
    for _ in range(n):
        a, b = R.sample(TEMAS, 2)
        s.append(f'{R.choice(["Durante el año,","En el periodo,","Como en ejercicios anteriores,","A diferencia de 2025,","Según el reporte interno,","En la práctica,"])} {a} {R.choice(VERBOS)}, {R.choice(CIERRES)}. {R.choice(["También","Del mismo modo,","En paralelo,","Por su parte,"])} {b} {R.choice(VERBOS)}.')
    return f'<p>{" ".join(s)}</p>'
def columnas(tit, extra=(), n=9, sub=()):
    ps = [parrafo(R.randint(2, 3)) for _ in range(min(n, 9))]
    for i, x in extra: ps[i] = f'<p>{x}</p>'
    for i, x in sub: ps[i] = f'<h3>{x}</h3>' + ps[i]
    return f'<h2>{tit}</h2><div class="cols">{"".join(ps)}</div>'

pag('<div class="tapa"><div class="aro"></div><h1>Nevada Sur<br>Logística</h1><p>Memoria anual integrada 2026</p><b>Documento ficticio, creado para una prueba. La empresa, las personas y las cifras no existen.</b></div>', 'portada')
SEC = ['Carta de la presidenta','Indicadores del año','Estados financieros','Notas a los estados financieros','Ventas por región','Operación mensual','Inventario por código','Red de almacenes','Flota refrigerada','Contrato marco de servicio','Gestión de riesgos','Energía y huella','Anexos escaneados']
pag('<h2>Contenido</h2><ol class="indice">' + ''.join(f'<li>{s}</li>' for s in SEC) + '</ol>' + parrafo(4))
pag(columnas('Carta de la presidenta', [(3, 'El 14 de marzo inauguramos la cámara de atmósfera controlada de Olmos, con capacidad para 3,480 pallets. Fue la obra más grande del año y demandó 27 meses de trabajo, cuatro más que los planificados, por un cambio en el trazado del canal de drenaje.'), (7, 'La merma en tránsito bajó de 2.9 % a 1.7 %. Este resultado explica por sí solo S/ 4.6 millones de ahorro y se lo debemos al equipo de trazabilidad que lidera Ximena Quilcat.')], sub=[(0,'Un año de decisiones'),(5,'Lo que aprendimos')]))
Q += [('Texto','¿Para cuántos pallets tiene capacidad la cámara de atmósfera controlada de Olmos?','3480'),
      ('Texto','¿Cuántos meses de trabajo estaban planificados originalmente para la obra de Olmos?','23'),
      ('Texto','¿Quién lidera el equipo de trazabilidad?','Ximena Quilcat')]
pag(columnas('Carta de la presidenta (continuación)', [(6, 'Para 2027 el directorio aprobó un presupuesto de inversión de S/ 38.2 millones, de los cuales el 45 % irá a renovar unidades y el resto se repartirá entre automatización y energía solar.')], sub=[(2,'Mirada al 2027')]))
kp = [('Ventas netas','S/ 412.6 M','+11.4 %'),('EBITDA','S/ 71.9 M','+8.2 %'),('Pallets movidos','1,284,300','+6.7 %'),('Entregas a tiempo','96.3 %','+1.9 pp'),('Colaboradores','1,846','+94'),('Merma en tránsito','1.7 %','−1.2 pp')]
pag('<h2>Indicadores del año</h2><div class="kpis">' + ''.join(f'<div><small>{a}</small><b>{b}</b><i>{c}</i></div>' for a,b,c in kp) + '</div>' + parrafo(6) + parrafo(5))

# ---------- estados financieros ----------
def estado(tit, grupos, nota, pie):
    filas = []
    for g, items in grupos:
        filas.append(('g', [f'<td colspan="4">{g}</td>'])); t6 = t5 = 0
        for i, (nom, a, b) in enumerate(items):
            filas.append(('', [nom, nota() , neg(a), neg(b)])); t6 += a; t5 += b
        filas.append(('t', [f'Total {g.lower()}', '', neg(t6), neg(t5)]))
    return f'<h2>{tit}</h2>' + tabla([['Concepto','Nota','2026','2025']], filas, 'fin', pie)
c = iter(range(4, 60)); nota = lambda: str(next(c))
v = lambda a, b: R.randint(a, b)
act1 = [(x, v(3000, 60000), v(3000, 60000)) for x in ['Efectivo y equivalentes','Cuentas por cobrar comerciales','Otras cuentas por cobrar','Inventarios, neto','Gastos pagados por anticipado','Activos por impuestos']]
act2 = [(x, v(5000, 160000), v(5000, 160000)) for x in ['Propiedades, planta y equipo','Activos por derecho de uso','Intangibles, neto','Crédito mercantil','Impuesto diferido activo']]
pas1 = [(x, v(3000, 50000), v(3000, 50000)) for x in ['Obligaciones financieras','Cuentas por pagar comerciales','Remuneraciones por pagar','Pasivos por arrendamiento','Provisiones']]
pas2 = [(x, v(8000, 90000), v(8000, 90000)) for x in ['Obligaciones financieras a largo plazo','Pasivos por arrendamiento a largo plazo','Impuesto diferido pasivo']]
pag(estado('Estado de situación financiera', [('Activo corriente', act1), ('Activo no corriente', act2)], nota, 'Cifras en miles de soles. Los importes entre paréntesis son negativos.'))
pag(estado('Estado de situación financiera (continuación)', [('Pasivo corriente', pas1), ('Pasivo no corriente', pas2)], nota, 'Cifras en miles de soles.') + parrafo(5))
flu = [('Actividades de operación', [(x, v(-40000, 90000), v(-40000, 90000)) for x in ['Cobros a clientes, neto','Pagos a proveedores','Pagos al personal','Intereses pagados','Impuestos pagados']]), ('Actividades de inversión', [(x, v(-50000, -900), v(-50000, -900)) for x in ['Compra de unidades refrigeradas','Obras en almacenes','Venta de activos','Compra de software']]), ('Actividades de financiamiento', [(x, v(-30000, 50000), v(-30000, 50000)) for x in ['Préstamos recibidos','Amortización de préstamos','Pago de arrendamientos','Dividendos pagados']])]
pag(estado('Estado de flujos de efectivo', flu, nota, 'Cifras en miles de soles. Los importes entre paréntesis son salidas de efectivo.'))
Q += [('Tablas','En el estado de situación financiera, ¿cuál es el importe 2026 de Activos por derecho de uso, en miles de soles?', str(act2[1][1])),
      ('Tablas','En el estado de flujos de efectivo, ¿cuál fue el importe 2025 de Obras en almacenes, en miles de soles? Indica el signo.', str(flu[1][1][1][2]))]
for k, (i, x) in enumerate([(4, 'Nota 11. Arrendamientos. La tasa incremental promedio aplicada a los contratos firmados en 2026 fue 8.35 %. El contrato de Paita vence el 30 de setiembre de 2031 y puede extenderse por un único periodo de cinco años.'), (2, 'Nota 19. Contingencias. Al cierre existen 17 procesos laborales por un total de S/ 1.94 millones. Los asesores legales califican 5 de ellos como probables y por esos se registró una provisión de S/ 612 mil.')]):
    pag(columnas('Notas a los estados financieros' + (' (continuación)' if k else ''), [(i, x)], n=10, sub=[(0, 'Bases de preparación' if not k else 'Instrumentos financieros'), (7, 'Políticas aplicadas')]))
Q += [('Texto','Si se usa la extensión del contrato de Paita, ¿en qué año terminaría?','2036'),
      ('Texto','¿Cuántos procesos laborales NO fueron calificados como probables?','12')]

# ---------- ventas por región, cabeceras combinadas ----------
REG = ['Tumbes','Piura','Lambayeque','La Libertad','Áncash','Lima Norte','Lima Sur','Ica','Arequipa','Moquegua','Tacna','Junín','Cusco','Puno']
LIN = ['Fruta','Pesca','Lácteos']
vt = {(r, t, l): v(180, 9800) for r in REG for t in range(4) for l in LIN}
for a, b in ((0, 2), (2, 4)):
    cab = [['<th rowspan="2">Región</th>'] + [f'<th colspan="3">Trimestre {t+1}</th>' for t in range(a, b)] + ['<th rowspan="2">Subtotal</th>'], LIN * 2]
    pag(f'<h2>Ventas por región{" (continuación)" if a else ""}</h2>' + tabla(cab, [('', [r] + [n0(vt[r,t,l]) for t in range(a,b) for l in LIN] + [n0(sum(vt[r,t,l] for t in range(a,b) for l in LIN))]) for r in REG], 'num', 'Miles de soles, sin IGV.') + parrafo(3))
Q += [('Tablas','¿Cuánto vendió Arequipa en la línea Pesca durante el trimestre 3, en miles de soles?', str(vt['Arequipa',2,'Pesca'])),
      ('Tablas','¿Qué región vendió más Lácteos en el trimestre 2?', max(REG, key=lambda r: vt[r,1,'Lácteos']))]

# ---------- gráficos: los valores NO están escritos ----------
def ejes(w, h, mx, paso, xs):
    s = ''.join(f'<line x1="60" x2="{w}" y1="{h-40-(h-70)*y/mx:.1f}" y2="{h-40-(h-70)*y/mx:.1f}" stroke="#d5dade"/><text x="50" y="{h-36-(h-70)*y/mx:.1f}" text-anchor="end">{y}</text>' for y in range(0, mx+1, paso))
    return s + ''.join(f'<text x="{60+(w-60)*(i+.5)/len(xs):.1f}" y="{h-14}" text-anchor="middle">{x}</text>' for i, x in enumerate(xs))
def lineas(series, mx, paso, w=680, h=330):
    s = ejes(w, h, mx, paso, M)
    for col, d in series:
        pt = [(60+(w-60)*(i+.5)/12, h-40-(h-70)*y/mx) for i, y in enumerate(d)]
        s += f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in pt)}" fill="none" stroke="{col}" stroke-width="3.5"/>' + ''.join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="5" fill="{col}"/>' for x,y in pt)
    return f'<svg viewBox="0 0 {w} {h}">{s}</svg>'
def barras(d, xs, mx, paso, col, w=680, h=330):
    a = (w-60)/len(xs)
    return f'<svg viewBox="0 0 {w} {h}">{ejes(w,h,mx,paso,xs)}' + ''.join(f'<rect x="{60+a*(i+.2):.1f}" width="{a*.6:.1f}" y="{h-40-(h-70)*y/mx:.1f}" height="{(h-70)*y/mx:.1f}" fill="{col}"/>' for i, y in enumerate(d)) + '</svg>'
pn = [70,65,80,85,95,60,55,75,100,130,115,90]; ps = [40,45,50,60,70,85,95,80,60,50,45,55]
pag('<h2>Operación mensual</h2><h3>Pallets despachados por hub, en miles</h3><div class="ley"><i style="background:#0b6e8a"></i>Hub Norte <i style="background:#e08a1e"></i>Hub Sur</div>' + lineas([('#0b6e8a',pn),('#e08a1e',ps)], 140, 20) + '<h3>Horas de espera en muelle, promedio por mes</h3>' + barras([4,5,3,6,7,9,8,6,5,4,3,2], M, 10, 2, '#5b7f95') + parrafo(1))
Q += [('Gráficos','En el gráfico de pallets despachados, ¿en qué mes tuvo su pico el Hub Norte?','octubre'),
      ('Gráficos','¿En cuántos meses el Hub Sur despachó más que el Hub Norte?', str(sum(b>a for a,b in zip(pn,ps)))),
      ('Gráficos','¿En qué mes fue mayor la espera promedio en muelle?','junio')]
pag(columnas('Comentario de la operación', n=10, sub=[(0,'Temporada alta'),(5,'Temporada baja')]))

# ---------- inventario largo ----------
PRO = ['Mango Kent','Palta Hass','Arándano','Uva Red Globe','Langostino','Pota','Conchas','Queso fresco','Yogur natural','Mantequilla','Espárrago','Granada','Merluza','Trucha','Leche evaporada','Fresa']
CAL = ['A','B','C','Exportación']
inv = []
for i in range(196):
    inv.append((f'NS-{1000+i*7}', f'{R.choice(PRO)} {R.choice(CAL)}', R.choice(['Olmos','Paita','Callao','Lurín','Chincha','Matarani']), v(40, 9800), v(3, 60), f'{R.uniform(-22, 8):.1f}', f'{v(1,28):02d}/{v(1,12):02d}/2027', n0(v(9000, 890000))))
CAB = ['Código','Producto','Sede','Cajas','Días','°C','Vence','Valor S/']
for i in range(0, 196, 28):
    pag(f'<h2>Inventario por código{" (continuación)" if i else ""}</h2>' + tabla([CAB], [('', [x[0], x[1], x[2], n0(x[3]), x[4], x[5], x[6], x[7]]) for x in inv[i:i+28]], 'num izq'))
a, b = inv[97], inv[171]; ol = [x for x in inv if x[2]=='Olmos' and x[1].startswith('Palta')]
mx = max(inv, key=lambda x: x[3]); assert sum(x[3]==mx[3] for x in inv)==1
Q += [('Tablas',f'¿Cuántas cajas hay del código {a[0]}?', str(a[3])), ('Tablas',f'¿A qué temperatura se guarda el código {b[0]}, en °C?', b[5]),
      ('Tablas','¿Qué código tiene más cajas en todo el inventario?', mx[0])]

# ---------- almacenes ----------
SED = ['Olmos','Paita','Callao','Lurín','Chincha','Matarani','Sullana','Trujillo','Chimbote','Huaral','Pisco','Nasca','Camaná','Ilo','Tacna','Huancayo','Jauja','Cusco','Sicuani','Juliaca','Abancay','Ayacucho','Huánuco','Tarma']
al = [(f'{s}', v(900,14000), v(2,24), v(55,98), R.choice(['Propio','Alquilado']), v(2004,2025), R.choice(['Sí','No'])) for s in SED]
pag('<h2>Red de almacenes</h2>' + tabla([['Almacén','Área m²','Puertas','Ocupación %','Tenencia','Apertura','Solar']], [('', [x[0], n0(x[1]), *x[2:]]) for x in al], 'num'))
Q += [('Tablas','¿Cuántas puertas tiene el almacén de Sicuani?', str(al[18][2]))]
pag(columnas('Red de almacenes: comentario', [(5, 'La auditoría externa visitó 19 de los 24 almacenes y dejó 43 observaciones, de las cuales 31 se cerraron antes del 31 de diciembre. Las restantes tienen fecha límite el 28 de febrero de 2027.')], n=10))
Q += [('Texto','¿Cuántas observaciones de la auditoría externa de almacenes quedaban abiertas al 31 de diciembre?','12')]

# ---------- flota ----------
fl = [(f'{R.choice("ABCDFT")}{v(1,9)}{R.choice("KLMPRV")}-{v(100,999)}', R.choice(['Tráiler 28 t','Camión 10 t','Furgón 4 t']), v(2015,2026), n0(v(20000,620000)), f'{R.uniform(1.8,5.4):.1f}', v(0,9), R.choice(['Operativa','En taller','Reserva'])) for _ in range(90)]
assert len({x[0] for x in fl})==90
for i in range(0, 90, 30):
    pag(f'<h2>Flota refrigerada{" (continuación)" if i else ""}</h2>' + tabla([['Placa','Tipo','Año','Km','Km/l','Paradas','Estado']], [('', x) for x in fl[i:i+30]], 'num izq'))
Q += [('Tablas',f'¿Cuántas paradas registra la unidad de placa {fl[73][0]}?', str(fl[73][5]))]

# ---------- contrato ----------
def clausulas(d, h, esp):
    r = ''
    for i in range(d, h):
        r += f'<p><b>{i}.</b> ' + (esp.get(i) or f'{R.choice(["El Cliente","La Empresa","Cada parte"])} {R.choice(["se obliga a mantener","deberá informar por escrito sobre","podrá solicitar la revisión de","reconoce haber verificado"])} {R.choice(TEMAS)}, {R.choice(["en un plazo razonable","según el anexo técnico","salvo caso fortuito o fuerza mayor","bajo su propio costo"])}. {R.choice(["El incumplimiento reiterado","La omisión","Cualquier demora"])} {R.choice(["será tratada en el comité conjunto","no libera de las demás obligaciones","deberá sustentarse con documentos"])}.') + '</p>'
    return r
esp = {9:'La penalidad por ruptura de cadena de frío es de 0.6 % del valor de la carga por cada hora, con un tope de 14 %.', 22:'Cualquiera de las partes puede resolver el contrato con aviso previo de 75 días calendario. Si el aviso lo da el Cliente en temporada alta, el plazo sube a 120 días calendario.'}
pag('<h2>Contrato marco de servicio</h2><div class="cols chico">' + clausulas(1, 20, esp) + '</div>')
pag('<h2>Contrato marco de servicio (continuación)</h2><div class="cols chico">' + clausulas(20, 39, esp) + '</div>')
Q += [('Texto','¿Con cuántos días de aviso debe resolver el contrato el Cliente si lo hace en temporada alta?','120'),
      ('Texto','¿Cuántas horas de ruptura de cadena de frío hacen falta para superar el tope de la penalidad?','24')]

# ---------- riesgos: el nivel solo está en el color ----------
RI = ['Fenómeno El Niño','Ciberataque','Alza del combustible','Huelga portuaria','Falla eléctrica','Rotación de choferes']
AR = ['Costa norte','Costa centro','Costa sur','Sierra']
C = {'v':'#4aa564','a':'#f2c230','r':'#d63c2f'}
nv = [list('rava'), list('avvv'), list('aaaa'), list('avav'), list('vvar'), list('vaav')]
pag('<h2>Gestión de riesgos</h2><p>El color indica el nivel de exposición: verde es bajo, amarillo es medio y rojo es alto.</p><table class="calor"><tr><th></th>' + ''.join(f'<th>{x}</th>' for x in AR) + '</tr>' + ''.join(f'<tr><th>{r}</th>' + ''.join(f'<td style="background:{C[k]}"></td>' for k in f) + '</tr>' for r, f in zip(RI, nv)) + '</table>' + parrafo(5))
Q += [('Gráficos','En el mapa de riesgos, ¿qué riesgo tiene nivel alto en la Sierra?','Falla eléctrica')]
en = [82,79,85,74,66,58,52,55,61,70,76,81]
pag('<h2>Energía y huella</h2><h3>Consumo de la red eléctrica, en MWh</h3>' + barras([x*5 for x in en], M, 500, 100, '#0b6e8a') + '<h3>Origen de la energía, 2026</h3>' + (lambda ds: '<svg viewBox="0 0 680 230">' + ''.join((lambda a0,a1,col: f'<path d="M340,115 L{340+105*math.cos(a0):.1f},{115+105*math.sin(a0):.1f} A105,105 0 {int(a1-a0>math.pi)} 1 {340+105*math.cos(a1):.1f},{115+105*math.sin(a1):.1f} Z" fill="{col}"/>')(-math.pi/2+2*math.pi*sum(x for x,_ in ds[:i])/100, -math.pi/2+2*math.pi*sum(x for x,_ in ds[:i+1])/100, c) for i,(x,c) in enumerate(ds)) + '</svg>')([(50,'#0b6e8a'),(35,'#e08a1e'),(15,'#8aa8b5')]) + '<div class="ley"><i style="background:#0b6e8a"></i>Red pública <i style="background:#e08a1e"></i>Solar <i style="background:#8aa8b5"></i>Grupo electrógeno</div>' + parrafo(1))
Q += [('Gráficos','¿En qué mes se consumió menos energía de la red eléctrica?','julio')]
pag(columnas('Energía y huella: comentario', n=10))

# ---------- escaneados: páginas que son solo una foto ----------
g = [('Reparación compresor cámara 4', 1, 8640), ('Gas refrigerante R-449A, kg', 38, 215), ('Mano de obra, horas', 26, 95)]
tot = sum(a*b for _,a,b in g)
pag('<div class="scan"><h2>GUÍA DE SERVICIO N.º 004-0091837</h2><p>Taller: Friotec del Norte (ficticio)<br>Fecha: 19 de agosto de 2026<br>Sede atendida: Paita, cámara 4</p>' + tabla([['Detalle','Cant.','P. unit. S/','Importe S/']], [('', [a, b, n0(c_), n0(b*c_)]) for a,b,c_ in g] + [('t', ['Total','','',n0(tot)])], 'num') + '<p>Técnico responsable: Wilmer Atoche<br>Garantía del trabajo: 90 días</p><p class="sello">CANCELADO</p></div>', 'escaneo')
pag('<div class="scan"><h2>ACTA DE INSPECCIÓN SANITARIA</h2><p>Acta 2217-2026. Siendo las 10:40 horas del 6 de noviembre de 2026, se visitó el almacén de Chincha.</p><p>Se tomaron 48 muestras de superficie. De ellas, 3 superaron el límite permitido, todas en el muelle 7.</p><p>Se otorga un plazo de 15 días hábiles para levantar la observación. La temperatura medida en la antecámara fue 6.8 °C.</p><p>Inspectora: Rosaura Llontop</p><p class="sello">CONFORME CON OBSERVACIÓN</p></div>', 'escaneo')
Q += [('Escaneados','En la guía de servicio escaneada, ¿cuál es el importe total, en soles?', str(tot)), ('Escaneados','¿Quién fue el técnico responsable de la guía de servicio?','Wilmer Atoche'),
      ('Escaneados','En el acta de inspección, ¿en qué muelle se encontraron las muestras que superaron el límite?','7')]
for i in range(3): pag(columnas(f'Anexo {i+1}. Glosario y criterios', n=10))

CSS = '''@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font:10.4pt/1.42 "Liberation Sans";color:#1c2a33}
.p{width:210mm;height:297mm;padding:19mm 17mm 16mm;position:relative;page-break-after:always;overflow:hidden}.p:last-child{page-break-after:auto}
h2{font-size:20pt;line-height:1.1;margin:0 0 6mm;color:#0b4f66}h3{font-size:11.5pt;margin:3mm 0 1.5mm;color:#0b6e8a}p{margin:0 0 2.6mm}
.cols{columns:2;column-gap:8mm;text-align:justify;font-size:9.4pt}.chico{font-size:8.8pt}.pie{position:absolute;left:17mm;right:17mm;bottom:8mm;font-size:7.5pt;color:#77858d;display:flex;justify-content:space-between}
table{width:100%;border-collapse:collapse;font-size:8.8pt}th{background:#0b4f66;color:#fff;font-weight:700;padding:1.5mm 2mm;border:.2mm solid #fff}td{padding:1.32mm 2mm;border-bottom:.2mm solid #d5dade}
.num td{text-align:right}.num td:first-child{text-align:left}.izq td:nth-child(2),.izq td:nth-child(3){text-align:left}.fin td:nth-child(n+2){text-align:right}.g td{font-weight:700;color:#0b6e8a;padding-top:4mm}.t td{font-weight:700;border-top:.4mm solid #1c2a33}
.nota{font-size:8pt;color:#66757e;margin-top:3mm}.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:5mm;margin-bottom:8mm}.kpis div{background:#e9f1f4;padding:5mm}.kpis b{display:block;font-size:19pt;color:#0b4f66}.kpis i{font-style:normal;color:#2f8550}
svg{width:100%;font-size:11px;fill:#44555f}svg text{fill:#44555f}.ley{font-size:9pt}.ley i{display:inline-block;width:3.5mm;height:3.5mm;margin:0 1.5mm 0 4mm}.indice{font-size:13pt;line-height:2}
.calor th{height:13mm}.calor td{height:13mm;border:1mm solid #fff}.portada{background:#0b4f66;color:#fff}.tapa h1,.tapa p,.tapa b{position:relative;z-index:1}.tapa b{position:absolute}.tapa h1{font-size:50pt;line-height:1;margin:75mm 0 8mm}.tapa p{font-size:18pt}.tapa b{position:absolute;bottom:25mm;font-weight:400;left:17mm;right:60mm}.aro{position:absolute;right:-60mm;top:-50mm;width:200mm;height:200mm;border-radius:50%;border:26mm solid #0b6e8a}
.scan{font:12.5pt/1.7 "Liberation Serif";padding:14mm 8mm}.scan h2{color:#222;font-size:17pt}.scan th{background:#777}.scan table{font-size:11pt;margin:8mm 0}.sello{display:inline-block;margin-top:14mm;border:1mm solid #a33;color:#a33;padding:3mm 7mm;font-weight:700;transform:rotate(-7deg)}'''
def doc(pp): return f'<!doctype html><meta charset="utf-8"><style>{CSS}</style>' + ''.join(pp)
arm = [f'<section class="p {c}">{x}' + ('' if c else f'<div class="pie"><span>Nevada Sur Logística, memoria 2026. Documento ficticio.</span><span>{i+1}</span></div>') + '</section>' for i,(c,x) in enumerate(P)]
open('doc.html','w').write(doc(arm))
json.dump([i for i,(c,_) in enumerate(P) if c=='escaneo'], open('escaneadas.json','w'))
orden = ['Texto','Tablas','Gráficos','Escaneados']; Q.sort(key=lambda q: orden.index(q[0]))
json.dump([{'n':i+1,'tipo':t,'pregunta':p,'respuesta':r} for i,(t,p,r) in enumerate(Q)], open('respuestas.json','w'), ensure_ascii=False, indent=1)
open('preguntas.txt','w').write('\n'.join(f'{i+1}. {p}' for i,(_,p,_) in enumerate(Q))+'\n')
print(len(P),'páginas', len(Q),'preguntas', {t:sum(q[0]==t for q in Q) for t in orden})
