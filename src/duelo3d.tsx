import React from 'react';
import {Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {BLANCO, FUEGO, HUMO, LETRA, MONO, TINTA, titulo} from './estilo';
import {LINEAL, MARGEN, PANEL, Sonido, Titulo} from './piezas';
import type {Duelo3D, Escena, Props} from './tipos';

type P = {p: Props; e: Escena};
type Lado = 'blender' | 'sculta';
const VUELTA = 48;
const dat = (p: Props) => p.duelo3d as Duelo3D;
const miles = (n: number) => Math.round(n).toLocaleString('en-US');
const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const useFocos = (e: Escena) => { const {fps} = useVideoConfig(); return (i: number) => Math.round((e.foco?.[i]?.t ?? 1) * fps); };
const useSube = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (en: number, damping = 13, stiffness = 170) => spring({frame: f - en, fps, config: {damping, stiffness, mass: 0.8}});
};

/** Una pieza filmada, girando. Los cuadros salen de filmar.py. */
const Modelo: React.FC<{pieza: string; lado: Lado; x: number; y: number; w: number; k?: number; giro?: number; vel?: number; estilo?: React.CSSProperties}> = ({pieza, lado, x, y, w, k = 1, giro = 0, vel = 0.4, estilo}) => {
  const f = useCurrentFrame();
  const n = (Math.floor(f * vel) + giro + VUELTA * 9) % VUELTA;
  return <Img src={staticFile(`3d/${pieza}-${lado}/${String(n).padStart(3, '0')}.png`)} style={{position: 'absolute', left: x, top: y, width: w, height: w, filter: 'drop-shadow(0 26px 22px rgba(0,0,0,.28))', transform: `translateY(${(1 - k) * 700}px) scale(${0.5 + 0.5 * k})`, opacity: Math.min(1, Math.max(0, k * 3)), ...estilo}} />;
};
const Texto: React.FC<{x?: number; y: number; px?: number; color?: string; derecha?: boolean; children: React.ReactNode}> = ({x = MARGEN, y, px = 50, color = TINTA, derecha, children}) => (
  <div style={{position: 'absolute', [derecha ? 'right' : 'left']: x, top: y, fontFamily: LETRA, fontWeight: 800, fontSize: px, lineHeight: 1.05, letterSpacing: '-0.015em', color, fontVariantNumeric: 'tabular-nums'}}>{children}</div>
);

// A y B se ven con el mismo color y tamaño a propósito: el espectador tiene que adivinar.
const Patos: React.FC<{k: [number, number]; rotulo: (l: 'A' | 'B') => React.ReactNode}> = ({k, rotulo}) => (
  <>
    <div style={{position: 'absolute', left: 700, top: 455, ...titulo(300), color: TINTA, lineHeight: 0.8}}>{rotulo('A')}</div>
    <div style={{position: 'absolute', left: 70, top: 1080, ...titulo(300), color: TINTA, lineHeight: 0.8}}>{rotulo('B')}</div>
    <Modelo pieza="pato" lado="sculta" x={-10} y={345} w={690} k={k[0]} giro={8} />
    <Modelo pieza="pato" lado="blender" x={390} y={790} w={690} k={k[1]} giro={8} />
  </>
);
export const Adivina: React.FC<P> = ({p}) => {
  const sube = useSube();
  return (
    <>
      <Titulo texto={p.titular} color={TINTA} en={-40} top={175} max={150} />
      <Patos k={[sube(-30), sube(-30)]} rotulo={(l) => l} />
      <Sonido que="paso" en={0} />
    </>
  );
};
export const Revela: React.FC<P> = ({p, e}) => {
  const f = useCurrentFrame();
  const en = useFocos(e)(0) - 3;
  const sube = useSube();
  const s = sube(en, 10, 220);
  const nombre = (t: string) => <div style={{fontSize: 128, lineHeight: 1, background: TINTA, color: BLANCO, padding: '8px 30px 22px', transform: `scale(${s}) rotate(${-5 - (1 - s) * 20}deg)`}}>{t}</div>;
  return (
    <>
      <Titulo texto="¿Adivinaste?" color={TINTA} acento={BLANCO} />
      <Patos k={[sube(2), sube(6)]} rotulo={(l) => (f < en ? l : <div style={{marginLeft: l === 'A' ? -90 : -10}}>{nombre(l === 'A' ? p.nombre : 'Blender')}</div>)} />
      <Sonido que="golpe" en={en + 2} vol={0.8} />
    </>
  );
};

export const Pedido: React.FC<P> = ({p, e}) => {
  const en = useFocos(e);
  const sube = useSube();
  const m = dat(p);
  return (
    <>
      <Titulo texto={p.nombre} color={TINTA} en={3} />
      <Texto y={425} px={56}>Pesa {m.megas.sculta} MB. Blender, {m.megas.blender}.</Texto>
      <Modelo pieza="engranaje" lado="sculta" x={-20} y={440} w={600} k={sube(en(0) - 5)} estilo={{filter: 'drop-shadow(0 26px 22px rgba(0,0,0,.3)) brightness(3) saturate(0)'}} />
      <Modelo pieza="soporte" lado="sculta" x={500} y={520} w={600} k={sube(en(1) - 5)} giro={20} estilo={{filter: 'drop-shadow(0 26px 22px rgba(0,0,0,.3)) brightness(3) saturate(0)'}} />
      <Modelo pieza="pato" lado="sculta" x={170} y={830} w={620} k={sube(en(2) - 5)} giro={8} />
      {[0, 1, 2].map((i) => <Sonido key={i} que="paso" en={en(i) - 5} vol={0.45} />)}
    </>
  );
};

/** Misma pieza por los dos lados, con las medidas que revisa verificar.py. */
export const Empate: React.FC<P> = ({p, e}) => {
  const f = useCurrentFrame();
  const m = dat(p);
  const en = useFocos(e)(0) - 4;
  const sube = useSube();
  const cota = (x: number, y: number, w: number, t: string, i: number) => {
    const k = interpolate(f, [16 + i * 6, 28 + i * 6], [0, 1], LINEAL);
    return (
      <g key={t + y} opacity={k}>
        <path d={`M${x} ${y} h${w * k} M${x} ${y - 13} v26 M${x + w * k} ${y - 13} v26`} stroke={BLANCO} strokeWidth={5} />
        <text x={x + w / 2} y={y + 46} textAnchor="middle" fill={BLANCO} style={{fontFamily: MONO, fontWeight: 700, fontSize: 34}}>{t}</text>
      </g>
    );
  };
  const fila = (l: Lado, y: number, i: number) => {
    const k = sube(en + i * 6, 10, 230);
    return (
      <React.Fragment key={l}>
        <Modelo pieza="engranaje" lado={l} x={20} y={y - 40} w={440} k={sube(4 + i * 5)} />
        <Modelo pieza="soporte" lado={l} x={390} y={y - 30} w={420} k={sube(8 + i * 5)} giro={1} vel={0} />
        <div style={{position: 'absolute', right: 50, top: y + 120, color: l === 'blender' ? HUMO : FUEGO, textAlign: 'right', ...titulo(120), lineHeight: 0.95, transform: `scale(${k})`, transformOrigin: '100% 50%'}}>{m[l].medidas}/{m[l].total}</div>
        <Texto x={52} y={y + 60} px={50} derecha color={l === 'blender' ? HUMO : FUEGO}>{l === 'blender' ? 'Blender' : p.nombre}</Texto>
      </React.Fragment>
    );
  };
  return (
    <>
      <Titulo texto="Empate" color={BLANCO} acento={BLANCO} />
      {fila('blender', 440, 0)}{fila('sculta', 910, 1)}
      <svg width={1080} height={1920} style={{position: 'absolute'}}>{[440, 910].map((y, j) => <React.Fragment key={y}>{cota(100, y + 375, 280, '52 mm', j)}{cota(500, y + 388, 200, '80 mm', j + 2)}</React.Fragment>)}</svg>
      <Sonido que="golpe" en={en + 1} vol={0.5} /><Sonido que="golpe" en={en + 7} vol={0.5} />
    </>
  );
};

/** Carrera a escala: las dos pistas avanzan al mismo ritmo de tiempo real. */
export const Carrera: React.FC<P> = ({p, e}) => {
  const f = useCurrentFrame();
  const m = dat(p);
  const en = useFocos(e);
  const sube = useSube();
  const meta = en(0) + 4;
  const ini = 12;
  const t = Math.max(0, f - ini) * (m.sculta.segundos / (meta - ini));
  const pista = (l: Lado, y: number) => {
    const s = Math.min(t, m[l].segundos);
    const fin = t >= m[l].segundos;
    const x = (s / m[l].segundos) * 700;
    const k = sube(l === 'sculta' ? meta : ini + (meta - ini) * m.blender.segundos / m.sculta.segundos, 10, 230);
    return (
      <React.Fragment key={l}>
        <Texto y={y} px={58}>{l === 'blender' ? 'Blender' : p.nombre}</Texto>
        <div style={{position: 'absolute', right: 60, top: y - 60, color: fin && l === 'sculta' ? FUEGO : TINTA, ...titulo(170), lineHeight: 1, fontVariantNumeric: 'tabular-nums', transform: `scale(${fin ? 0.85 + 0.15 * k : 0.85})`, transformOrigin: '100% 60%'}}>{reloj(s)}</div>
        <div style={{position: 'absolute', left: MARGEN, top: y + 330, width: 960, height: 24, background: 'rgba(21,23,26,.16)'}}><div style={{width: 130 + x + (fin ? 130 : 0), height: 24, background: l === 'blender' ? TINTA : FUEGO}} /></div>
        {[0, 1].map((r) => [0, 1, 2, 3].map((c) => <div key={`${r}${c}`} style={{position: 'absolute', left: 990 + r * 15, top: y + 270 + c * 15, width: 15, height: 15, background: (r + c) % 2 ? BLANCO : TINTA}} />))}
        <Modelo pieza="pato" lado={l} x={-20 + x} y={y + 40 - (fin ? 0 : Math.abs(Math.sin(f * 0.55)) * 26)} w={330} giro={8} vel={0} estilo={{transform: `rotate(${fin ? 0 : Math.sin(f * 0.55) * 7}deg)`}} />
      </React.Fragment>
    );
  };
  return (
    <>
      <Titulo texto="El tiempo" color={TINTA} />
      {pista('sculta', 480)}{pista('blender', 960)}
      <Sonido que="listo" en={meta} vol={0.6} />
    </>
  );
};

const Codigo: React.FC<{t: string; px: number; color: string; corre?: number; parte?: boolean}> = ({t, px, color, corre = 0, parte}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', padding: 24}}><pre style={{margin: 0, fontFamily: MONO, fontWeight: 700, fontSize: px, lineHeight: 1.36, color, whiteSpace: parte ? 'pre-wrap' : 'pre', transform: `translateY(${-corre}px)`}}>{t}</pre></div>
);
export const Lineas: React.FC<P> = ({p, e}) => {
  const f = useCurrentFrame();
  const m = dat(p);
  const en = useFocos(e);
  const sube = useSube();
  const g = sube(en(1) - 6, 17, 130);
  const v = sube(en(0) - 4, 10, 230);
  const caja = (top: number, alto: number, color: string, dentro: React.ReactNode, y = 0): React.ReactNode => <div style={{position: 'absolute', left: 40, top, width: 1000, height: alto, background: '#22262B', borderRadius: 22, border: `8px solid ${color}`, boxSizing: 'border-box', overflow: 'hidden', transform: `translateY(${y}px)`}}>{dentro}</div>;
  return (
    <>
      <Titulo texto="El código" color={BLANCO} acento={FUEGO} />
      <div style={{opacity: 1 - g, transform: `translateY(${-g * 300}px)`}}>
        <Texto y={436} px={50} color={HUMO}>Blender: {miles(m.blender.bytesCodigo)} caracteres</Texto>
        {caja(505, 480, HUMO, <Codigo t={m.codigoBlender} px={20} color="#D6DADF" corre={f * 14} />, (1 - sube(3)) * 900)}
        <Texto y={1010} px={50} color={FUEGO}>{p.nombre}: {miles(m.sculta.bytesCodigo)}</Texto>
        {caja(1080, 300, FUEGO, <Codigo t={m.codigoSculta} px={20} color="#FFC2A8" corre={f * 2} />, (1 - sube(8)) * 900)}
        <div style={{position: 'absolute', right: 70, top: 780, background: FUEGO, color: TINTA, padding: '14px 34px 26px', ...titulo(130), lineHeight: 1, transform: `scale(${v}) rotate(${-5 - (1 - v) * 18}deg)`}}>{m.vecesMenosCodigo}× menos</div>
      </div>
      {f >= en(1) - 6 ? (
        <div style={{transform: `translateY(${(1 - g) * 1000}px)`}}>
          <Modelo pieza="engranaje" lado="sculta" x={230} y={340} w={620} />
          {caja(950, 330, FUEGO, <Codigo t={m.engranaje} px={24} color={BLANCO} parte />)}
          <Texto y={1305} px={46} color={FUEGO}>El engranaje completo</Texto>
        </div>
      ) : null}
      <Sonido que="golpe" en={en(0) - 2} vol={0.5} /><Sonido que="paso" en={en(1) - 6} vol={0.5} />
    </>
  );
};

export const Tokens: React.FC<P> = ({p, e}) => {
  const m = dat(p);
  const en = useFocos(e)(0) - 4;
  const sube = useSube();
  const k = sube(en, 10, 230);
  const barra = (y: number, l: Lado, s: number) => {
    const w = (m[l].tokens / m.sculta.tokens) * 960 * s;
    return (
      <React.Fragment key={l}>
        <Texto y={y - 68} px={52}>{l === 'blender' ? 'Blender' : p.nombre}</Texto>
        <div style={{position: 'absolute', left: MARGEN, top: y, width: w, height: 130, background: l === 'blender' ? TINTA : FUEGO}} />
        <div style={{position: 'absolute', left: MARGEN + 28, top: y + 14, color: l === 'blender' ? BLANCO : TINTA, ...titulo(98), lineHeight: 1}}>{miles(m[l].tokens * s)}</div>
      </React.Fragment>
    );
  };
  return (
    <>
      <Titulo texto="Los tokens" color={TINTA} />
      {barra(540, 'blender', sube(6, 20, 90))}{barra(800, 'sculta', sube(12, 20, 90))}
      <div style={{position: 'absolute', right: 60, top: 1000, background: TINTA, color: BLANCO, padding: '18px 44px 34px', ...titulo(210), lineHeight: 1, transform: `scale(${k}) rotate(${-4 - (1 - k) * 18}deg)`}}>+{m.tokensExtra} %</div>
      <Texto y={1330} px={34}>{m.modelo}. Mediana de {m.corridas} corridas.</Texto>
      <Sonido que="golpe" en={en + 1} vol={0.6} />
    </>
  );
};
