"""Mide las piezas contra el encargo. Uso: verificar.py carpeta. Escrito antes de las corridas."""
import json, sys, numpy as np, trimesh
from pathlib import Path
def carga(p):
    m = trimesh.load(p, force='mesh'); m.merge_vertices(); return m
def cerca(a, b, t): return a is not None and abs(a - b) <= t
def engranaje(m):
    r = {}; b = m.bounds; z = b.mean(0)[2]
    r['un solo sólido cerrado'] = bool(m.is_watertight and m.body_count == 1)
    R = np.hypot(m.vertices[:, 0], m.vertices[:, 1]).max()
    r['diámetro exterior 52'] = cerca(2*R, 52, .3)
    r['espesor 10'] = cerca(b[1][2]-b[0][2], 10, .1)
    s = m.section(plane_origin=[0, 0, z], plane_normal=[0, 0, 1])
    lazos = [np.asarray(d)[:, :2] for d in s.discrete]
    lazos.sort(key=lambda p: -np.ptp(p[:, 0]))
    from shapely.geometry import Polygon, Point
    ext = Polygon(lazos[0]); a = np.linspace(0, 2*np.pi, 7200, endpoint=False)
    dentro = np.array([ext.contains(Point(24*np.cos(t), 24*np.sin(t))) for t in a])
    r['24 dientes'] = int(np.sum(dentro & ~np.roll(dentro, 1))) == 24
    h = [(Polygon(p).centroid, 2*np.sqrt(Polygon(p).area/np.pi)) for p in lazos[1:]]
    cen = [d for c, d in h if np.hypot(c.x, c.y) < 1]; per = [(np.hypot(c.x, c.y), d) for c, d in h if np.hypot(c.x, c.y) >= 1]
    r['agujero central de 12'] = len(cen) == 1 and cerca(cen[0], 12, .25)
    r['6 agujeros de 6'] = len(per) == 6 and all(cerca(d, 6, .2) for _, d in per)
    r['agujeros a radio 15'] = len(per) == 6 and all(cerca(q, 15, .15) for q, _ in per)
    return r
def soporte(m):
    r = {}; b = m.bounds; d = b[1]-b[0]; xc = b.mean(0)[0]
    r['un solo sólido cerrado'] = bool(m.is_watertight and m.body_count == 1)
    r['ancho 80'] = cerca(d[0], 80, .3); r['fondo 90'] = cerca(d[1], 90, .3); r['alto 100'] = cerca(d[2], 100, .3)
    def hits(o, v):
        p, _, _ = m.ray.intersects_location([o], [v]); return p
    def ys(z, x): return sorted(set(np.round(hits([x, b[0][1]-10, b[0][2]+z], [0, 1, 0])[:, 1]-b[0][1], 3)))
    x = xc+30; lo, hi = ys(20, x), ys(80, x)
    ang = np.degrees(np.arctan2(60, hi[0]-lo[0])) if lo and hi and hi[0] != lo[0] else None
    r['respaldo a 70°'] = cerca(ang, 70, .7)
    r['respaldo de 5'] = len(lo) == 2 and ang is not None and cerca((lo[1]-lo[0])*np.sin(np.radians(ang)), 5, .2)
    lab = ys(12, x); r['labio de 5 y separación'] = len(lab) >= 3 and cerca(lab[1]-lab[0], 5, .2) and lab[2]-lab[1] >= 12
    arriba = hits([x, b[0][1]+2.5, b[1][2]+50], [0, 0, -1]); r['labio de 15 de alto'] = len(arriba) > 0 and cerca(arriba[:, 2].max()-b[0][2], 15, .2)
    medio = (lab[1]+lab[2])/2 if len(lab) >= 3 else 10
    v = hits([x, b[0][1]+medio, b[1][2]+50], [0, 0, -1])[:, 2]-b[0][2]; v = v[v < 12]; r['base de 5'] = len(v) > 0 and cerca(v.max(), 5, .2)
    ok = False
    if ang is not None and len(lo) >= 2:
        g = np.radians(ang); u = np.array([0, np.cos(g), np.sin(g)]); n = np.array([0, np.sin(g), -np.cos(g)])
        yc = (lo[0]+lo[1])/2 + 20/np.tan(g); c = np.array([xc, b[0][1]+yc, b[0][2]+40])
        libre = lambda rad: sum(len([q for q in hits(c+rad*(np.cos(t)*np.array([1, 0, 0])+np.sin(t)*u)-n*12, n) if abs(np.dot(q-c, n)) < 6]) == 0 for t in np.arange(16)*np.pi/8)
        ok = libre(6.7) == 16 and libre(7.3) == 0
    r['agujero de 14 en su sitio'] = bool(ok)
    return r
def pato(p):
    e = trimesh.load(p); d = e.bounds[1]-e.bounds[0]; L = max(d)
    L = L*1000 if L < 1 else L
    return {'largo 80': cerca(float(L), 80, 1)}
D = Path(sys.argv[1]); sal = {}
for n, f in (('engranaje.stl', lambda p: engranaje(carga(p))), ('soporte.stl', lambda p: soporte(carga(p))), ('pato.glb', pato)):
    try: sal[n] = {k: bool(v) for k, v in f(D/n).items()}
    except Exception as x: sal[n] = {'error': f'{type(x).__name__}: {x}'}
t = [v for q in sal.values() for v in q.values() if isinstance(v, bool)]
sal['total'] = [sum(t), 18]; print(json.dumps(sal, ensure_ascii=False))
