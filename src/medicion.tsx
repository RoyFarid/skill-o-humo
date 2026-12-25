import React from 'react';
import {AbsoluteFill, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {BLANCO, FUEGO, HUMO, LETRA, MONO, TINTA, titulo} from './estilo';
import {LINEAL, MARGEN, PANEL, SUAVE, Sonido, Titulo, useResorte} from './piezas';
import type {Escena, Medicion, Props} from './tipos';

type P = {p: Props; e: Escena};
const ROJO = '#E0321C';
const pct = (n: number) => `${n.toFixed(1)} %`;
const miles = (n: number) => Math.round(n).toLocaleString('en-US');
const pagina = (doc: 'c' | 'l', n: number) => staticFile(`pag/${doc}-${String(n).padStart(2, '0')}.jpg`);
const FONDO = PANEL.top + PANEL.alto;
/** Cuadro en que la voz llega a cada foco del guion. */
const useFocos = (e: Escena) => {
  const {fps} = useVideoConfig();
  return (i: number) => Math.round((e.foco?.[i]?.t ?? 1) * fps);
};
const useSube = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (en: number, damping = 14, stiffness = 180) => spring({frame: f - en, fps, config: {damping, stiffness, mass: 0.8}});
};
const med = (p: Props) => p.medicion as Medicion;

/** Pared de texto real del archivo convertido. */
const Texto: React.FC<{md: string[]; px?: number; color?: string; corre?: number}> = ({md, px = 21, color = TINTA, corre = 0}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', fontFamily: MONO, fontWeight: 500, fontSize: px, lineHeight: 1.42, color, whiteSpace: 'pre', padding: 18}}>
    <div style={{transform: `translateY(${-corre}px)`}}>{md.map((l, i) => <div key={i}>{l}</div>)}</div>
  </div>
);

/** Gancho: dos torres a la misma escala, desde cero. La segunda sube recién al revelar. */
export const Duelo: React.FC<P> = ({p, e}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = med(p);
  const sube = useSube();
  const rev = Math.round((e.frases.at(-1)?.desde ?? 2) * fps) + 8;
  const max = 760 / m.complejo.con.porcentaje;
  const k = sube(rev, 11, 120);
  const [a, b] = [m.complejo.sin.porcentaje * max, m.complejo.con.porcentaje * max * (0.3 + 0.7 * k)];
  const vibra = f > rev && f < rev + 16 ? Math.sin(f * 2.7) * 14 * (1 - (f - rev) / 16) : 0;
  const torre = (x: number, h: number, color: string, tinta: string, nombre: string, cifra: string, dentro: React.ReactNode) => (
    <>
      <div style={{position: 'absolute', left: x, bottom: 1920 - FONDO, width: 460, height: h, background: color, overflow: 'hidden'}}>
        <div style={{position: 'absolute', inset: 0, opacity: 0.3}}>{dentro}</div>
        <div style={{position: 'absolute', left: 26, bottom: 18, color: tinta, ...titulo(62), lineHeight: 1}}>{nombre}</div>
      </div>
      <div style={{position: 'absolute', left: x, top: FONDO - h - 148, width: 460, color: TINTA, ...titulo(138), lineHeight: 1}}>{cifra}</div>
    </>
  );
  return (
    <div style={{position: 'absolute', inset: 0, transform: `translate(${vibra}px, ${vibra * 0.6}px)`}}>
      <Titulo texto={p.titular} color={TINTA} en={-40} top={165} max={150} />
      {torre(MARGEN, a, TINTA, BLANCO, 'Claude solo', pct(m.complejo.sin.porcentaje), Array.from({length: 12}, (_, i) => <Img key={i} src={pagina('c', i + 9)} style={{position: 'absolute', width: 142, left: 12 + (i % 3) * 148, top: 12 + Math.floor(i / 3) * 210 - (f * 0.7) % 60}} />))}
      {torre(560, b, FUEGO, TINTA, `Con ${p.nombre}`.replace('Con ', '+ '), f >= rev + 4 ? pct(m.complejo.con.porcentaje) : '?', <Texto md={m.md} px={19} corre={f * 2} />)}
      <Sonido que="paso" en={0} /><Sonido que="golpe" en={rev + 3} vol={0.8} />
    </div>
  );
};

/** El PDF completo pasa por pantalla; al nombrar algo, esa página sale al frente. */
export const Paginas: React.FC<P> = ({p, e}) => {
  const f = useCurrentFrame();
  const en = useFocos(e);
  const m = med(p);
  const sube = useSube();
  const s = useResorte(3, 17, 90);
  const salta = m.destacadas.map((n, i) => ({n, en: en(i) - 5}));
  const ex = en(3) - 4;
  const k = sube(ex, 16, 150);
  const atenua = interpolate(f, [salta[0].en, salta[0].en + 10], [1, 0.28], LINEAL);
  return (
    <>
      <div style={{position: 'absolute', top: PANEL.top - 60, left: 0, width: 1080, height: PANEL.alto + 60, overflow: 'hidden', perspective: 1300, opacity: atenua * (1 - k)}}>
        <div style={{position: 'absolute', left: -90, top: 0, width: 1260, transform: `rotateX(${24 * s}deg) rotateZ(${-7 * s}deg) translateY(${interpolate(s, [0, 1], [900, 0]) - f * 7.5}px)`}}>
          {Array.from({length: 36}, (_, i) => <Img key={i} src={pagina('c', i + 1)} style={{position: 'absolute', width: 236, left: (i % 5) * 252, top: Math.floor(i / 5) * 350 + (i % 2) * 40, boxShadow: '0 14px 30px rgba(0,0,0,.45)'}} />)}
        </div>
      </div>
      {salta.map(({n, en: t}, i) => {
        if (f < t || f > ex + 12) return null;
        const q = sube(t, 13, 190);
        const fuera = i < 2 && f >= salta[i + 1].en ? sube(salta[i + 1].en, 18, 160) : 0;
        return <Img key={n} src={staticFile(`pag/g-${n}.jpg`)} style={{position: 'absolute', left: 205, top: 450, width: 670, boxShadow: '0 30px 70px rgba(0,0,0,.55)', opacity: 1 - k, transform: `translate(${-fuera * 250}px, ${(1 - q) * 900 + fuera * 40}px) rotate(${(i - 1) * 3 + (1 - q) * 14 - fuera * 9}deg) scale(${1 - fuera * 0.22})`}} />;
      })}
      {f >= ex ? (
        <div style={{position: 'absolute', left: MARGEN, top: 460, width: 960, height: 900, overflow: 'hidden', background: BLANCO, borderRadius: 28, transform: `translateY(${(1 - k) * 1000}px) rotate(${(1 - k) * 6}deg)`}}>
          <div style={{padding: '42px 44px', transform: `translateY(${-Math.max(0, f - ex - 18) * 9}px)`}}>
            {m.preguntas.map((t, i) => <div key={i} style={{display: 'flex', gap: 22, fontFamily: LETRA, fontWeight: 600, fontSize: 41, lineHeight: 1.16, marginBottom: 27, color: TINTA}}><b style={{color: FUEGO, width: 56, flexShrink: 0}}>{i + 1}</b>{t}</div>)}
          </div>
        </div>
      ) : null}
      <Titulo texto={f < ex ? '36 páginas' : '25 preguntas'} color={BLANCO} acento={FUEGO} en={f < ex ? 4 : ex} />
      {salta.map((x) => <Sonido key={x.n} que="paso" en={x.en} vol={0.4} />)}<Sonido que="paso" en={ex} vol={0.5} />
    </>
  );
};

/** El contexto de Claude como 100 casillas; cada una es el 1 %. */
const Memoria: React.FC<{llena: number; color: string; antes?: number; top: number; alto: number}> = ({llena, color, antes, top, alto}) => {
  const [w, h] = [960 / 10, alto / 10];
  return (
    <svg width={960} height={alto} style={{position: 'absolute', left: MARGEN, top}}>
      {Array.from({length: 100}, (_, i) => {
        const [x, y] = [(i % 10) * w, Math.floor(i / 10) * h];
        const q = Math.min(1, Math.max(0, llena - i));
        return <g key={i}><rect x={x + 4} y={y + 4} width={w - 8} height={h - 8} fill={TINTA} opacity={0.13} />{q > 0 ? <rect x={x + 4} y={y + 4} width={(w - 8) * q} height={h - 8} fill={color} /> : null}</g>;
      })}
      {antes ? <path d={`M${antes * w} -6 V${h + 6}`} stroke={TINTA} strokeWidth={9} strokeDasharray="13 9" /> : null}
    </svg>
  );
};

/** Páginas (o renglones) que caen desde arriba hacia la memoria. */
const Lluvia: React.FC<{en: number; dura: number; n: number; hasta: number; cosa: (i: number) => React.ReactNode}> = ({en, dura, n, hasta, cosa}) => {
  const f = useCurrentFrame();
  return (
    <>{Array.from({length: n}, (_, i) => {
      const t = en + (i / n) * dura;
      const k = interpolate(f, [t, t + 15], [0, 1], SUAVE);
      if (k <= 0 || k >= 1) return null;
      const x0 = 120 + random(`x${i}`) * 700;
      const x1 = MARGEN + (i / n) * 520;
      return <div key={i} style={{position: 'absolute', left: x0 + (x1 - x0) * k, top: 380 + (hasta - 380) * k, transform: `scale(${1 - k * 0.72}) rotate(${(random(`g${i}`) - 0.5) * 50 * (1 - k)}deg)`, transformOrigin: '0 0'}}>{cosa(i)}</div>;
    })}</>
  );
};

const Cifra: React.FC<{v: number; top: number; px?: number; color?: string}> = ({v, top, px = 330, color = TINTA}) => <div style={{position: 'absolute', left: MARGEN - 10, top, color, ...titulo(px), lineHeight: 0.9, fontVariantNumeric: 'tabular-nums'}}>{pct(v)}</div>;
const Pie: React.FC<{children: React.ReactNode; top: number}> = ({children, top}) => <div style={{position: 'absolute', left: MARGEN, top, fontFamily: LETRA, fontWeight: 700, fontSize: 47, letterSpacing: '-0.01em', color: TINTA}}>{children}</div>;

const Como: React.FC<{p: Props}> = ({p}) => <div style={{position: 'absolute', left: MARGEN + 4, top: 1340, fontFamily: LETRA, fontWeight: 700, fontSize: 34, color: TINTA, opacity: 0.8}}>{med(p).modelo} en Claude Code. Mediana de {med(p).corridas} corridas.</div>;

export const GastoSin: React.FC<P> = ({p, e}) => {
  const f = useCurrentFrame();
  const en = useFocos(e);
  const m = med(p).complejo.sin;
  const [ini, dura] = [16, Math.max(40, en(0) + 26 - 16)];
  const k = interpolate(f, [ini + 12, ini + 12 + dura], [0, 1], LINEAL);
  const nota = useResorte(en(1) - 4, 10, 230);
  return (
    <>
      <Titulo texto="Claude solo" color={TINTA} en={5} />
      <Cifra v={m.porcentaje * k} top={440} />
      <Pie top={752}>{miles(m.tokens * k)} tokens de 1 millón</Pie>
      <Memoria llena={m.porcentaje * k} color={TINTA} top={840} alto={490} />
      <Como p={p} />
      <Lluvia en={ini} dura={dura} n={36} hasta={850} cosa={(i) => <Img src={pagina('c', i + 1)} style={{width: 230, boxShadow: '0 10px 24px rgba(0,0,0,.35)'}} />} />
      {f >= en(1) - 4 ? <div style={{position: 'absolute', right: 70, top: 965, background: BLANCO, color: TINTA, padding: '26px 46px 34px', ...titulo(190), lineHeight: 0.95, transform: `scale(${nota}) rotate(${-5 - (1 - nota) * 20}deg)`, boxShadow: '0 26px 60px rgba(0,0,0,.3)'}}><div style={{fontSize: 56, letterSpacing: '-0.01em'}}>Examen</div>{m.aciertos}/{m.total}</div> : null}
      {Array.from({length: 9}, (_, i) => <Sonido key={i} que="tecla" en={ini + 12 + i * dura / 9} vol={0.35} />)}
      <Sonido que="listo" en={en(1)} vol={0.55} />
    </>
  );
};

export const Comando: React.FC<P> = ({p, e}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = med(p);
  const s = useResorte(3, 15, 140);
  const orden = 'markitdown memoria.pdf -o memoria.md';
  const ini = Math.round((e.frases[1]?.desde ?? 1.4) * fps) - 14;
  const listo = Math.min(ini + 40, useFocos(e)(0) - 4);
  const n = Math.floor(interpolate(f, [ini, listo], [0, orden.length], LINEAL));
  const pasa = interpolate(f, [listo + 4, listo + 44], [0, 100], SUAVE);
  return (
    <>
      <Titulo texto={`Con ${p.nombre}`} color={BLANCO} acento={FUEGO} />
      <div style={{position: 'absolute', left: MARGEN - 10, top: 440, width: 980, height: 124, background: '#22262B', borderRadius: 22, transform: `translateY(${(1 - s) * 900}px)`, display: 'flex', alignItems: 'center', paddingLeft: 34, boxSizing: 'border-box', fontFamily: MONO, fontWeight: 700, fontSize: 39, color: BLANCO}}>
        <span style={{color: FUEGO}}>&gt;&nbsp;</span>{orden.slice(0, n)}<span style={{color: FUEGO, opacity: n < orden.length || f % 16 < 9 ? 1 : 0}}>█</span>
      </div>
      {/* La misma página: a la izquierda ya es texto, a la derecha todavía es el PDF. */}
      <div style={{position: 'absolute', left: MARGEN - 10, top: 590, width: 980, height: 790, overflow: 'hidden', borderRadius: 22, background: BLANCO, transform: `translateY(${(1 - s) * 1200}px)`}}>
        <Img src={staticFile(`pag/g-${m.destacadas[0]}.jpg`)} style={{position: 'absolute', width: 980, left: 0, top: -70}} />
        <div style={{position: 'absolute', inset: 0, background: '#22262B', clipPath: `inset(0 ${100 - pasa}% 0 0)`}}><Texto md={m.md} px={27} color="#E9ECEF" corre={Math.max(0, f - listo - 30) * 9} /></div>
        {pasa > 0 && pasa < 100 ? <div style={{position: 'absolute', left: `${pasa}%`, top: 0, width: 12, height: 790, background: FUEGO}} /> : null}
      </div>
      {Array.from({length: Math.max(1, Math.floor((listo - ini) / 4))}, (_, i) => <Sonido key={i} que="tecla" en={ini + i * 4} vol={0.16} />)}
      <Sonido que="paso" en={listo + 4} vol={0.5} /><Sonido que="listo" en={listo + 44} vol={0.4} />
    </>
  );
};

export const GastoCon: React.FC<P> = ({p, e}) => {
  const f = useCurrentFrame();
  const en = useFocos(e);
  const m = med(p);
  const [a, b] = [m.complejo.sin, m.complejo.con];
  const fin = en(0) + 10;
  const k = interpolate(f, [14, fin], [0, 1], LINEAL);
  const mas = useResorte(en(1) - 4, 10, 240);
  const giro = en(2) - 6;
  const g = useResorte(giro, 17, 130);
  const peso = useResorte(en(3) - 6, 12, 160);
  const tarjeta = (x: number, lado: 1 | -1, nombre: string, n: number, dentro: React.ReactNode, z: number) => (
    <div style={{position: 'absolute', left: x, top: 470, width: 460, transform: `translate(${(1 - g) * lado * 700}px, ${z}px) rotate(${lado * 1.5}deg)`}}>
      <div style={{position: 'relative', width: 460, height: 600, overflow: 'hidden', background: BLANCO, boxShadow: '0 24px 50px rgba(0,0,0,.3)'}}>{dentro}</div>
      <div style={{color: TINTA, ...titulo(104), marginTop: 24, lineHeight: 1}}>{miles(n)}</div>
      <div style={{fontFamily: LETRA, fontWeight: 700, fontSize: 40, lineHeight: 1.05, color: TINTA}}>{nombre}</div>
    </div>
  );
  return (
    <>
      <div style={{position: 'absolute', inset: 0, transform: `translateY(${-g * 1500}px)`}}>
        <Titulo texto={`Con ${p.nombre}`} color={TINTA} acento={BLANCO} en={5} />
        <Cifra v={b.porcentaje * k} top={440} color={BLANCO} />
        <Pie top={752}>{miles(b.tokens * k)} tokens de 1 millón</Pie>
        <Memoria llena={b.porcentaje * k} color={BLANCO} antes={a.porcentaje} top={840} alto={490} />
        <Como p={p} />
        <Lluvia en={8} dura={fin - 14} n={30} hasta={850} cosa={(i) => <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 30, whiteSpace: 'pre', background: TINTA, color: BLANCO, padding: '8px 16px'}}>{m.md[i * 2 + 1].slice(0, 34)}</div>} />
        {f >= en(1) - 4 ? <div style={{position: 'absolute', right: 70, top: 935, background: TINTA, color: BLANCO, padding: '30px 48px 40px', ...titulo(190), lineHeight: 0.95, transform: `scale(${mas}) rotate(${-5 - (1 - mas) * 20}deg)`}}>+{m.extraComplejo} %<div style={{fontSize: 56, letterSpacing: '-0.01em', marginTop: 10}}>que Claude solo</div></div> : null}
      </div>
      {f >= giro ? (
        <>
          <Titulo texto="¿Por qué?" color={TINTA} en={giro} />
          {tarjeta(MARGEN, -1, 'tokens por página, como foto', a.porPagina, <Img src={staticFile(`pag/g-${m.destacadas[0]}.jpg`)} style={{width: 460}} />, -26 * peso)}
          {tarjeta(560, 1, 'tokens por página, como texto', b.porPagina, <Texto md={m.md} px={16} corre={(f - giro) * 1.5} />, 40 * peso)}
        </>
      ) : null}
      {Array.from({length: 8}, (_, i) => <Sonido key={i} que="tecla" en={14 + i * (fin - 14) / 8} vol={0.35} />)}
      <Sonido que="golpe" en={en(1) - 2} vol={0.75} /><Sonido que="paso" en={giro} vol={0.45} /><Sonido que="golpe" en={en(3) - 4} vol={0.35} />
    </>
  );
};

/** Un punto por pregunta: lleno si acertó, tachado si no. */
export const Examen: React.FC<P> = ({p, e}) => {
  const f = useCurrentFrame();
  const en = useFocos(e);
  const m = med(p).complejo;
  const sube = useSube();
  const tipos = Object.keys(m.sin.porTipo);
  const blanco = en(3) - 8;
  const b = useResorte(blanco, 17, 130);
  const mira = f >= en(2) - 4 ? 3 : f >= en(1) - 4 ? 2 : -1;
  const fila = (lado: 'sin' | 'con', t: string, j: number, y: number) => {
    const [ok, n] = m[lado].porTipo[t];
    return Array.from({length: n}, (_, i) => {
      const s = sube((lado === 'sin' ? 6 : 16) + j * 5 + i * 1.5, 12, 260);
      const bien = i < ok;
      const x = 215 + i * 84;
      const late = !bien && mira === j ? 1 + 0.12 * Math.sin(f * 0.7) : 1;
      return bien
        ? <circle key={i} cx={x} cy={y} r={29 * s} fill={lado === 'sin' ? HUMO : FUEGO} />
        : <g key={i} transform={`translate(${x} ${y}) scale(${s * late})`}><circle r={27} fill="none" stroke={ROJO} strokeWidth={6} /><path d="M-13 -13 L13 13 M13 -13 L-13 13" stroke={ROJO} strokeWidth={8} strokeLinecap="round" /></g>;
    });
  };
  return (
    <>
      <div style={{position: 'absolute', inset: 0, transform: `translateX(${-b * 1150}px)`}}>
        <Titulo texto="El examen" color={BLANCO} en={3} max={150} />
        <svg width={1080} height={1000} style={{position: 'absolute', top: 400}}>
          {tipos.map((t, j) => (
            <g key={t} opacity={mira < 0 || mira === j ? 1 : 0.3}>
              <text x={MARGEN} y={56 + j * 212} fill={BLANCO} style={{fontFamily: LETRA, fontWeight: 800, fontSize: 52}}>{t}</text>
              <text x={MARGEN} y={117 + j * 212} fill={HUMO} style={{fontFamily: LETRA, fontWeight: 700, fontSize: 36}}>Solo</text>
              <text x={MARGEN} y={183 + j * 212} fill={FUEGO} style={{fontFamily: LETRA, fontWeight: 700, fontSize: 36}}>Con</text>
              {fila('sin', t, j, 105 + j * 212)}{fila('con', t, j, 171 + j * 212)}
            </g>
          ))}
        </svg>
        <div style={{position: 'absolute', right: 60, top: 1010, textAlign: 'right', ...titulo(118), lineHeight: 1.02, transform: `scale(${sube(en(0) - 4, 11, 220)})`, transformOrigin: '100% 50%'}}><div style={{color: HUMO}}>{m.sin.aciertos}/{m.sin.total}</div><div style={{color: FUEGO}}>{m.con.aciertos}/{m.con.total}</div></div>
      </div>
      {f >= blanco ? (
        <div style={{position: 'absolute', inset: 0, transform: `translateX(${(1 - b) * 1150}px)`}}>
          <Titulo texto="Así la ve" color={BLANCO} acento={FUEGO} en={blanco} max={150} />
          {[['El PDF', HUMO], [`Con ${p.nombre}`, FUEGO]].map(([t, c], i) => (
            <div key={t} style={{position: 'absolute', left: MARGEN + i * 500, top: 470, width: 460, transform: `rotate(${i ? 1.5 : -1.5}deg)`}}>
              <div style={{width: 460, height: 651, background: BLANCO, overflow: 'hidden'}}>{i ? null : <Img src={staticFile(`pag/g-${med(p).destacadas[2]}.jpg`)} style={{width: 460}} />}</div>
              <div style={{marginTop: 26, fontFamily: LETRA, fontWeight: 800, fontSize: 54, lineHeight: 1, color: c}}>{t}</div>
              <div style={{marginTop: 10, fontFamily: LETRA, fontWeight: 700, fontSize: 42, color: BLANCO}}>{i ? '0 palabras' : 'Hoja escaneada'}</div>
            </div>
          ))}
        </div>
      ) : null}
      {tipos.map((t, i) => <Sonido key={t} que="tecla" en={8 + i * 6} vol={0.4} />)}
      <Sonido que="golpe" en={en(1)} vol={0.45} /><Sonido que="golpe" en={en(2)} vol={0.45} /><Sonido que="paso" en={blanco} vol={0.45} />
    </>
  );
};

export const Giro: React.FC<P> = ({p, e}) => {
  const f = useCurrentFrame();
  const en = useFocos(e);
  const m = med(p);
  const s = useResorte(3, 16, 120);
  const sube = useSube();
  const max = 960 / m.ligero.sin.porcentaje;
  const a = sube(en(0) - 6, 18, 120);
  const b = interpolate(f, [en(1) - 10, en(1) + 8], [1, m.ligero.con.porcentaje / m.ligero.sin.porcentaje], SUAVE);
  const v = sube(en(2) - 4, 10, 240);
  const barra = (top: number, w: number, color: string, tinta: string, t: string, n: string, o: number) => (
    <div style={{position: 'absolute', left: MARGEN, top, opacity: o}}>
      <div style={{width: Math.max(8, w), height: 112, background: color}} />
      <div style={{position: 'absolute', left: Math.min(w + 24, 24 + (w > 600 ? 0 : 1e9)), top: 14, width: 860, whiteSpace: 'nowrap', color: w > 600 ? tinta : TINTA, ...titulo(84), lineHeight: 1}}>{n} <span style={{fontSize: 48}}>{t}</span></div>
    </div>
  );
  return (
    <>
      <Titulo texto="36 páginas, poco texto" color={TINTA} en={4} max={150} dosLineas top={150} />
      <div style={{position: 'absolute', top: 480, left: 0, width: 1080, height: 460, perspective: 1200, overflow: 'hidden'}}>
        {Array.from({length: 36}, (_, i) => {
          const x = i * 470 + 90 - f * 24 + (1 - s) * 900;
          if (x < -700 || x > 1200) return null;
          return <Img key={i} src={pagina('l', i + 1)} style={{position: 'absolute', left: x, top: 40 + Math.sin(i * 1.7) * 18, width: 620, transform: `rotateY(${(x - 250) / 22}deg) scale(${1 - Math.min(0.25, Math.abs(x - 250) / 3200)})`, boxShadow: '0 20px 40px rgba(0,0,0,.3)', zIndex: 100 - Math.round(Math.abs(x - 250) / 10)}} />;
        })}
      </div>
      {f >= en(0) - 6 ? barra(1000, m.ligero.sin.porcentaje * max * a, TINTA, BLANCO, 'Claude solo', pct(m.ligero.sin.porcentaje), a) : null}
      {f >= en(1) - 10 ? barra(1140, m.ligero.sin.porcentaje * max * b, BLANCO, TINTA, `Con ${p.nombre}`, pct(m.ligero.sin.porcentaje * b), 1) : null}
      {f >= en(2) - 4 ? <div style={{position: 'absolute', right: 60, top: 1262, background: TINTA, color: BLANCO, padding: '16px 34px 24px', ...titulo(104), lineHeight: 1, transform: `scale(${v}) rotate(${-3 - (1 - v) * 16}deg)`}}>{Math.round(m.vecesMenosLigero)} veces menos</div> : null}
      <Sonido que="paso" en={en(0) - 6} vol={0.35} /><Sonido que="paso" en={en(1) - 8} vol={0.5} /><Sonido que="listo" en={en(2)} vol={0.6} />
    </>
  );
};
