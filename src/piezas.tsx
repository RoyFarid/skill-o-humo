import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {BLANCO, FUEGO, HUMO, LETRA, TINTA, cabe, titulo} from './estilo';
import type {Escena, Foco, Medida, Props} from './tipos';

export const MARGEN = 60;
export const PANEL = {top: 440, alto: 940};
export const SUAVE = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.65, 0, 0.1, 1)} as const;
export const LINEAL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const useResorte = (en: number, damping = 15, stiffness = 200) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: f - en, fps, config: {damping, stiffness, mass: 0.8}});
};

export const Sonido: React.FC<{que: 'paso' | 'clic' | 'tecla' | 'golpe' | 'listo'; en: number; vol?: number}> = ({que, en, vol = 0.35}) => (
  <Sequence from={Math.max(0, Math.round(en))} layout="none"><Audio src={staticFile(`sonidos/${que}.wav`)} volume={vol} /></Sequence>
);

/** Título: cada palabra sube desde su propia línea, con un poco de rebote. */
export const Titulo: React.FC<{texto: string; color: string; en?: number; max?: number; dosLineas?: boolean; top?: number; acento?: string}> = ({texto, color, en = 2, max, dosLineas, top, acento}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const px = cabe(texto, 950, max ?? (dosLineas ? 176 : 178), !dosLineas);
  const pal = texto.split(' ');
  return (
    <div style={{position: 'absolute', left: MARGEN - 4, top: top ?? (dosLineas ? 170 : 300 - px * 0.56), width: 980, color, ...titulo(px)}}>
      {pal.map((p, i) => {
        const s = spring({frame: f - en - i * 3, fps, config: {damping: 14, stiffness: 190, mass: 0.7}});
        return (
          <span key={i} style={{display: 'inline-block', overflow: 'hidden', verticalAlign: 'top', padding: '0.06em 0.05em 0.14em 0', margin: '-0.06em 0.17em -0.14em 0'}}>
            <span style={{display: 'inline-block', transform: `translateY(${(1 - s) * 115}%) rotate(${(1 - s) * 9}deg)`, transformOrigin: '0 100%', color: acento && i === pal.length - 1 ? acento : undefined}}>{p}</span>
          </span>
        );
      })}
    </div>
  );
};

/** Subtítulos palabra por palabra: la que se está diciendo salta y cambia de color. */
export const Subtitulos: React.FC<{e: Escena; fondo: string}> = ({e, fondo}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const s = [...e.subtitulos].reverse().find((x) => t >= x.desde - 0.05);
  if (!s) return null;
  const base = fondo === TINTA ? BLANCO : TINTA;
  const activa = fondo === TINTA ? FUEGO : fondo === FUEGO ? BLANCO : '#C93A06';
  return (
    <div style={{position: 'absolute', left: MARGEN, width: 860, top: 1432, display: 'flex', flexWrap: 'wrap', columnGap: 18, fontFamily: LETRA, fontWeight: 800, fontSize: 80, lineHeight: 1.04, letterSpacing: '-0.015em'}}>
      {s.palabras.map((p, i) => {
        const k = spring({frame: f - p.t * fps + 1, fps, config: {damping: 11, stiffness: 320, mass: 0.5}});
        const ya = t >= p.t - 0.03;
        const ahora = ya && t < (s.palabras[i + 1]?.t ?? s.hasta);
        return <span key={i} style={{display: 'inline-block', color: ahora ? activa : base, opacity: ya ? 1 : 0, transform: `translateY(${(1 - k) * 26}px) scale(${0.8 + 0.2 * k})`, transformOrigin: '0 100%'}}>{p.texto}</span>;
      })}
    </div>
  );
};

export const Humo: React.FC<{fuerza?: number; entra: boolean}> = ({fuerza = 1, entra}) => {
  const f = useCurrentFrame();
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', opacity: entra ? interpolate(f, [12, 24], [0, 1], LINEAL) : 1}}>
      <defs>
        <radialGradient id="claro"><stop offset="0" stopColor="#fff" stopOpacity={0.8 * fuerza} /><stop offset="1" stopColor="#fff" stopOpacity={0} /></radialGradient>
        <radialGradient id="oscuro"><stop offset="0" stopColor="#8C939C" stopOpacity={0.55 * fuerza} /><stop offset="1" stopColor="#8C939C" stopOpacity={0} /></radialGradient>
      </defs>
      {Array.from({length: 11}, (_, i) => {
        const v = 5 + random(`v${i}`) * 5;
        const y = 2100 - ((random(`y${i}`) * 2400 + f * v) % 2500);
        return <circle key={i} r={220 + random(`r${i}`) * 230 + (2100 - y) * 0.06} fill={`url(#${i % 3 ? 'claro' : 'oscuro'})`} cx={random(`x${i}`) * 1080 + Math.sin(f / 26 + i * 1.9) * 110} cy={y} />;
      })}
    </svg>
  );
};

/** El color de la escena sube como una ola, con dos bandas por delante. */
export const Fondo: React.FC<{color: string; previo: string}> = ({color, previo}) => {
  const f = useCurrentFrame();
  if (color === previo || f > 24) return <AbsoluteFill style={{background: color}} />;
  const ola = (atraso: number) => {
    const y = interpolate(f - atraso, [0, 14], [2050, -220], SUAVE);
    const amp = 70;
    const pts = Array.from({length: 46}, (_, i) => `${i * 24},${y + Math.sin(i * 0.24 + f * 0.55 + atraso) * amp}`).join(' L');
    return `M0,1920 L${pts} L1080,1920 Z`;
  };
  const medio = color === FUEGO ? '#FFB08F' : color === HUMO ? '#EEF0F2' : FUEGO;
  return (
    <AbsoluteFill style={{background: previo}}>
      <svg width={1080} height={1920}><path d={ola(0)} fill={medio} /><path d={ola(2.5)} fill={color === TINTA ? HUMO : TINTA} /><path d={ola(5)} fill={color} /></svg>
    </AbsoluteFill>
  );
};

/** Encierra un detalle con un trazo a mano que se dibuja solo. */
const Circulo: React.FC<{cx: number; cy: number; rx: number; ry: number; k: number; color: string}> = ({cx, cy, rx, ry, k, color}) => {
  const n = 44;
  const d = Array.from({length: n + 1}, (_, i) => {
    const a = -2.2 + (i / n) * Math.PI * 2.16;
    const r = 1 + 0.035 * Math.sin(a * 2.3) + (i / n) * 0.05;
    return `${i ? 'L' : 'M'}${cx + Math.cos(a) * rx * r},${cy + Math.sin(a) * ry * r}`;
  }).join(' ');
  return <path d={d} pathLength={1} fill="none" stroke={color} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={1} strokeDashoffset={1 - k} opacity={k > 0.01 ? 1 : 0} />;
};

type Camara = {x: number; y: number; zoom: number};
export const encuadre = (m: Medida, v: Camara, ancho: number, alto: number) => {
  const esc = Math.min(ancho / m.ancho, alto / m.alto) * v.zoom;
  const w = m.ancho * esc;
  const h = m.alto * esc;
  const pos = (tam: number, caja: number, c: number) => (tam <= caja ? (caja - tam) / 2 : Math.min(0, Math.max(caja - tam, caja / 2 - tam * c)));
  return {w, h, left: pos(w, ancho, v.x), top: pos(h, alto, v.y)};
};
export const viajar = (f: number, paradas: (Camara & {en: number})[], dura = 18): Camara => {
  let v: Camara = paradas[0];
  for (const p of paradas.slice(1)) {
    const k = interpolate(f, [p.en, p.en + dura], [0, 1], SUAVE);
    v = {x: v.x + (p.x - v.x) * k, y: v.y + (p.y - v.y) * k, zoom: v.zoom + (p.zoom - v.zoom) * k};
  }
  return v;
};
export const LLENO = (m: Medida): Foco => ({x: 0.5, y: 0.3, zoom: Math.min(1.4, Math.max(1080 / m.ancho, PANEL.alto / m.alto) / Math.min(1080 / m.ancho, PANEL.alto / m.alto))});

/** Panel que entra inclinado y se asienta. Todo lo que muestra es la captura real. */
export const Panel: React.FC<{children: React.ReactNode; en?: number; fondo?: string}> = ({children, en = 3, fondo = BLANCO}) => {
  const s = useResorte(en, 16, 120);
  const f = useCurrentFrame();
  return (
    <div style={{position: 'absolute', top: PANEL.top, width: 1080, height: PANEL.alto, perspective: 1500, opacity: Math.min(1, Math.max(0, f - en) / 4)}}>
      <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: fondo, transform: `translateY(${(1 - s) * 420}px) rotateX(${(1 - s) * 38}deg) rotateZ(${(1 - s) * -4}deg) scale(${0.82 + 0.18 * s})`, transformOrigin: '50% 100%'}}>{children}</div>
    </div>
  );
};

/** Momento en que entra cada foco: con la frase que le toca, si hay suficientes. */
const tiempos = (e: Escena, n: number, fps: number) => {
  if ((e.foco ?? []).every((x) => typeof x.t === 'number')) return (e.foco ?? []).map((x) => Math.max(14, x.t! * fps - 8));
  const fr = e.frases.slice(-n);
  if (fr.length === n && fr[0].desde * fps > 16) return fr.map((x) => x.desde * fps - 6);
  return Array.from({length: n}, (_, i) => e.cuadros * (0.24 + (0.76 * i) / n));
};

export const Toma: React.FC<{lado: 'sin' | 'con'; m: Medida; e: Escena}> = ({lado, m, e}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const focos = e.foco ?? [];
  const en = tiempos(e, focos.length, fps);
  const v = viajar(f, [{...LLENO(m), zoom: 1, en: 0}, ...focos.map((x, i) => ({...x, en: en[i]}))]);
  const c = encuadre(m, {...v, zoom: v.zoom * (1 + (f / e.cuadros) * 0.05)}, 1080, PANEL.alto);
  return (
    <>
      <Img src={staticFile(`${lado}.png`)} style={{position: 'absolute', width: c.w, height: c.h, left: c.left, top: c.top}} />
      <svg width={1080} height={PANEL.alto} style={{position: 'absolute'}}>
        {focos.map((x, i) => {
          if (!x.w || !x.h || f < en[i] || f > (en[i + 1] ?? Infinity) + 4) return null;
          return <Circulo key={i} cx={c.left + x.x * c.w} cy={c.top + x.y * c.h} rx={(x.w * c.w) / 2} ry={(x.h * c.h) / 2} k={interpolate(f, [en[i] + 14, en[i] + 30], [0, 1], SUAVE)} color={lado === 'sin' ? '#E0321C' : FUEGO} />;
        })}
      </svg>
      {focos.map((_, i) => <Sonido key={i} que="paso" en={en[i]} vol={0.22} />)}
    </>
  );
};

export const Etiqueta: React.FC<{texto: string; color: string; tinta: string; en: number; left?: number; right?: number}> = ({texto, color, tinta, en, ...pos}) => {
  const s = useResorte(en, 10, 260);
  return <div style={{position: 'absolute', top: PANEL.alto - 130, ...pos, background: color, color: tinta, padding: '12px 26px 16px', ...titulo(66), lineHeight: 1, transform: `scale(${s}) rotate(${(1 - s) * -14 - 2}deg)`}}>{texto}</div>;
};

/** Las dos capturas en el mismo encuadre, con una línea que pasa del antes al después. */
export const Barrido: React.FC<{medidas: Props['medidas']; x: number; pre?: string}> = ({medidas, x, pre = ''}) => {
  const f = useCurrentFrame();
  const cara = (lado: 'sin' | 'con') => {
    const m = medidas[lado];
    const l = LLENO(m);
    const c = encuadre(m, {...l, zoom: l.zoom * (1 + f * 0.0006)}, 1080, PANEL.alto);
    return <Img src={staticFile(`${pre}${lado}.png`)} style={{position: 'absolute', width: c.w, height: c.h, left: c.left, top: c.top}} />;
  };
  return (
    <>
      <div style={{position: 'absolute', inset: 0, background: FUEGO, clipPath: `inset(0 0 0 ${x}%)`}}>{cara('con')}<Etiqueta texto="Con" color={FUEGO} tinta={TINTA} right={MARGEN} en={6} /></div>
      <div style={{position: 'absolute', inset: 0, background: HUMO, clipPath: `inset(0 ${100 - x}% 0 0)`}}>{cara('sin')}<Etiqueta texto="Sin" color={TINTA} tinta={BLANCO} left={MARGEN} en={3} /></div>
      <div style={{position: 'absolute', left: `${x}%`, marginLeft: -6, top: 0, width: 12, height: PANEL.alto, background: TINTA}} />
      <svg width={96} height={96} style={{position: 'absolute', left: `calc(${x}% - 48px)`, top: PANEL.alto / 2 - 48}}>
        <circle cx={48} cy={48} r={46} fill={TINTA} /><path d="M38 32 L22 48 L38 64 M58 32 L74 48 L58 64" stroke={BLANCO} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </>
  );
};

export const Cursor: React.FC<{x: number; y: number; apretado: number}> = ({x, y, apretado}) => (
  <svg width={110} height={130} viewBox="0 0 22 26" style={{position: 'absolute', left: x - 10, top: y - 8, transform: `scale(${1 - apretado * 0.22})`, transformOrigin: '10% 8%', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.35))'}}>
    <path d="M2 1.5 L2 19.5 L6.8 15.2 L9.9 22.6 L13.4 21.1 L10.3 13.9 L16.8 13.6 Z" fill={TINTA} stroke={BLANCO} strokeWidth={1.7} strokeLinejoin="round" />
  </svg>
);
