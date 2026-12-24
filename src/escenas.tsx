import React from 'react';
import {AbsoluteFill, Img, Sequence, interpolate, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {BLANCO, FUEGO, HUMO, LETRA, MONO, TINTA, cabe, titulo} from './estilo';
import {Barrido, Cursor, LINEAL, MARGEN, PANEL, Panel, SUAVE, Sonido, Titulo, Toma, encuadre, useResorte, viajar} from './piezas';
import type {Escena, Props} from './tipos';

type P = {p: Props; e: Escena};

export const Gancho: React.FC<P> = ({p, e}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  // El primer cuadro ya muestra el contraste: es lo que decide si alguien se queda.
  const fin = Math.max(30, (e.frases.at(-1)?.desde ?? 1) * fps - 4);
  const x = interpolate(f, [0, 12, 22, fin, fin + 20], [60, 74, 84, 84, -8], SUAVE);
  // Dos líneas como máximo, para no pisar las capturas.
  const px = Math.min(cabe(p.titular, 950, 130), (2 * 950 * 0.86) / (0.54 * p.titular.length));
  return (
    <>
      <Titulo texto={p.titular} color={TINTA} en={-40} max={px} dosLineas top={150} />
      <div style={{position: 'absolute', top: PANEL.top, width: 1080, height: PANEL.alto, overflow: 'hidden'}}><Barrido medidas={p.medidas} x={x} /></div>
      <Sonido que="paso" en={0} /><Sonido que="paso" en={fin} vol={0.45} />
    </>
  );
};

export const Reto: React.FC<P> = ({p, e}) => {
  const f = useCurrentFrame();
  const fin = e.cuadros * 0.66;
  const n = Math.floor(interpolate(f, [8, fin], [0, p.prompt.length], LINEAL));
  const k = interpolate(f, [fin + 6, fin + 22], [0, 1], SUAVE);
  const px = p.prompt.length > 220 ? 40 : 45;
  const alto = Math.ceil(p.prompt.length / (830 / (px * 0.6))) * px * 1.4 + 230;
  // Al terminar de escribirse, el mismo prompt se separa en las dos pruebas.
  const tarjeta = (lado: -1 | 1, color: string, tinta: string, nombre: string) => (
    <div style={{position: 'absolute', left: MARGEN, top: 580, width: 920, height: alto, background: color, color: tinta, padding: 44, boxSizing: 'border-box', borderRadius: 28, transform: `translate(${lado * k * 232}px, ${k * 60}px) scale(${1 - k * 0.52}) rotate(${lado * k * 5}deg)`}}>
      <div style={{fontFamily: MONO, fontWeight: 500, fontSize: px, lineHeight: 1.4}}>
        {p.prompt.slice(0, n)}{k < 0.05 ? <span style={{color: FUEGO, opacity: n < p.prompt.length || f % 16 < 9 ? 1 : 0}}>█</span> : null}
      </div>
      <div style={{position: 'absolute', right: 40, bottom: 34, ...titulo(150), opacity: k}}>{nombre}</div>
    </div>
  );
  const s = useResorte(3, 15, 160);
  return (
    <>
      <Titulo texto="El mismo prompt" color={BLANCO} dosLineas />
      <div style={{transform: `translateY(${(1 - s) * 900}px)`}}>
        {tarjeta(1, k > 0 ? FUEGO : BLANCO, TINTA, 'Con')}
        {tarjeta(-1, k > 0.4 ? HUMO : BLANCO, TINTA, 'Sin')}
      </div>
      {Array.from({length: Math.floor((fin - 8) / 4)}, (_, i) => <Sonido key={i} que="tecla" en={8 + i * 4 + Math.floor(random(`t${i}`) * 2)} vol={0.12 + random(`k${i}`) * 0.1} />)}
      <Sonido que="paso" en={fin + 6} />
    </>
  );
};

export const Resultado: React.FC<P & {lado: 'sin' | 'con'}> = ({p, e, lado}) => (
  <>
    <Titulo texto={lado === 'sin' ? 'Sin skill' : `Con ${p.nombre}`} color={TINTA} acento={lado === 'con' ? BLANCO : undefined} en={6} />
    <Panel en={5}><Toma lado={lado} m={p.medidas[lado]} e={e} /></Panel>
  </>
);

const GIRO = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏';
export const Proceso: React.FC<P> = ({p, e}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pasos = p.pasos.slice(0, 20);
  const ini = 16;
  const fin = e.cuadros * 0.86;
  const cada = (fin - ini) / Math.max(1, pasos.length);
  const van = Math.min(pasos.length, Math.max(0, Math.floor((f - ini) / cada) + 1));
  const s = useResorte(3, 15, 140);
  const desde = Math.max(0, van - 7);
  return (
    <>
      <Titulo texto={`Usando ${p.nombre}`} color={BLANCO} dosLineas acento={FUEGO} />
      <div style={{position: 'absolute', left: MARGEN - 10, top: 575, width: 980, height: 800, background: '#22262B', borderRadius: 28, overflow: 'hidden', transform: `translateY(${(1 - s) * 900}px) rotate(${(1 - s) * 5}deg)`}}>
        <div style={{height: 12, width: `${interpolate(f, [ini, fin], [0, 100], LINEAL)}%`, background: FUEGO}} />
        <div style={{padding: 40, display: 'flex', flexDirection: 'column', gap: 24, fontFamily: MONO, fontSize: 35, lineHeight: 1.32}}>
          <div style={{color: FUEGO, fontWeight: 700}}>&gt; Usa la skill {p.nombre}. {p.prompt.slice(0, 34)}...</div>
          {pasos.slice(desde, van).map((t, i) => {
            const n = desde + i;
            const k = interpolate(f, [ini + n * cada, ini + n * cada + 7], [0, 1], SUAVE);
            const hecho = f > ini + (n + 1) * cada - 2;
            return (
              <div key={n} style={{color: BLANCO, fontWeight: 500, display: 'flex', gap: 20, opacity: k, transform: `translateX(${(1 - k) * 90}px)`}}>
                <span style={{color: hecho ? '#5BD68A' : FUEGO, width: 26, flexShrink: 0}}>{hecho ? '✓' : GIRO[Math.floor(f / 2) % GIRO.length]}</span>
                <span style={{overflowWrap: 'anywhere', opacity: hecho ? 0.72 : 1}}>{t}</span>
              </div>
            );
          })}
        </div>
      </div>
      {pasos.map((_, i) => (i > 0 && i * cada > (i - 1) * cada + fps / 12 ? <Sonido key={i} que="tecla" en={ini + i * cada} vol={0.3} /> : null))}
      <Sonido que="listo" en={fin} vol={0.4} />
    </>
  );
};

/** Alguien usa el resultado: cada clic y cada cambio de pantalla son reales. */
export const Uso: React.FC<P> = ({p, e}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = {ancho: 1280, alto: 900};
  const n = p.clics.length;
  const fr = e.frases.length > n ? e.frases.slice(1) : e.frases;
  // Con más frases que clics, cada clic cae en su tramo de la voz.
  const en = p.clics.map((_, i) => Math.round((fr[Math.floor((i * fr.length) / n)]?.desde ?? 1 + i * 1.5) * fps) + 12);
  const actual = en.filter((x) => f >= x).length;
  const cam = viajar(f, [{x: 0.5, y: 0.3, zoom: 1.32, en: 0}, ...p.clics.flatMap((c, i) => [{x: 0.5 + (c.x - 0.5) * 0.85, y: Math.max(0.24, c.y), zoom: 1.75, en: en[i] - 20}, {x: 0.5 + (c.x - 0.5) * 0.5, y: Math.max(0.3, c.y), zoom: 1.42, en: en[i] + 6}])], 16);
  const c = encuadre(m, cam, 1080, PANEL.alto);
  const punta = viajar(f, [{x: 0.62, y: 0.75, zoom: 1, en: 0}, ...p.clics.map((x, i) => ({x: x.x, y: x.y, zoom: 1, en: en[i] - 20}))], 17);
  const [px, py] = [c.left + punta.x * c.w, c.top + punta.y * c.h];
  const ult = en[actual - 1] ?? -99;
  const k = interpolate(f - ult, [0, 5], [0, 1], LINEAL);
  const onda = interpolate(f - ult, [0, 14], [0, 1], SUAVE);
  const capa = (i: number, o: number) => <Img key={i} src={staticFile(`uso-${i}.png`)} style={{position: 'absolute', width: c.w, height: c.h, left: c.left, top: c.top, opacity: o}} />;
  const cerca = Math.min(...en.map((x) => Math.abs(f - x)));
  return (
    <>
      <Titulo texto="Y se usa así" color={TINTA} acento={BLANCO} en={4} />
      <Panel en={3}>
        {capa(Math.max(0, actual - 1), 1)}{actual ? capa(actual, k) : null}
        {onda < 1 && actual ? <div style={{position: 'absolute', left: px - 130 * onda, top: py - 130 * onda, width: 260 * onda, height: 260 * onda, borderRadius: '50%', border: `${14 * (1 - onda)}px solid ${FUEGO}`, boxSizing: 'border-box'}} /> : null}
        <Cursor x={px} y={py} apretado={Math.max(0, 1 - cerca / 4)} />
      </Panel>
      {en.map((x, i) => <Sonido key={i} que="clic" en={x} vol={0.7} />)}
    </>
  );
};

export const Comparar: React.FC<P> = ({p, e}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = (e.frases[1]?.desde ?? (e.cuadros * 0.4) / fps) * fps - 8;
  const x = interpolate(f, [0, t, t + 18, t + 34, t + 52], [108, 108, -8, 50, -8], SUAVE);
  return (
    <>
      <Titulo texto="Antes y después" color={BLANCO} acento={FUEGO} />
      <Panel fondo={TINTA}><Barrido medidas={p.medidas} x={x} /></Panel>
      <Sonido que="paso" en={t} vol={0.5} />
    </>
  );
};

/** Otros tipos de resultado de la misma skill, uno por frase, a ritmo rápido. */
export const Rondas: React.FC<P> = ({p, e}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const n = p.rondas.length;
  const fr = e.frases.slice(-n);
  const en = p.rondas.map((_, i) => (i === 0 ? 0 : Math.round((fr[i]?.desde ?? (e.cuadros / fps) * (i / n)) * fps) - 6));
  const i = Math.max(0, en.filter((x) => f >= x).length - 1);
  const r = p.rondas[i];
  const t = Math.max(en[i] + 14, Math.round((fr[i]?.desde ?? 0) * fps) + (i ? 18 : 6));
  const x = interpolate(f, [t, t + 16], [108, -8], SUAVE);
  if (!r) return null;
  return (
    <>
      <Sequence key={i} from={en[i]} layout="none">
        <Titulo texto={r.nombre} color={TINTA} en={2} max={170} />
        <Panel en={i ? 0 : 3}><Barrido medidas={r.medidas} x={x} pre={`r${i}-`} /></Panel>
      </Sequence>
      {en.map((q, j) => <Sonido key={j} que="paso" en={Math.max(q + 14, Math.round((fr[j]?.desde ?? 0) * fps) + (j ? 18 : 6))} vol={0.45} />)}
    </>
  );
};

export const Veredicto: React.FC<P> = ({p, e}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const esSkill = p.veredicto === 'skill';
  // El sello cae con la frase del veredicto, no antes: primero la pregunta.
  const dicho = e.frases.findIndex((x) => /skill|humo/i.test(x.texto) && !/[?…]$|\.\.\.$/.test(x.texto));
  const cual = dicho < 0 ? Math.min(1, e.frases.length - 1) : dicho;
  const golpe = Math.round((e.frases[cual]?.desde ?? 1) * fps) + 14;
  const g = useResorte(golpe - 4, 19, 340);
  const cae = f >= golpe - 4;
  const tiembla = interpolate(f, [golpe, golpe + 14], [1, 0], LINEAL) * (f >= golpe ? 1 : 0);
  const dx = Math.sin(f * 2.9) * 26 * tiembla;
  const dy = Math.cos(f * 3.7) * 20 * tiembla;
  const duda = Math.floor(f / 5) % 2 === 0;
  const palabra = (t: string, o: number) => <span style={{gridArea: '1/1', opacity: o}}>{t}</span>;
  const fila = (signo: string, t: string, en: number) => {
    const s = interpolate(f, [en, en + 12], [0, 1], SUAVE);
    return (
      <div style={{display: 'flex', gap: 26, alignItems: 'flex-start', opacity: s, transform: `translateX(${(1 - s) * -160}px)`, fontFamily: LETRA, fontWeight: 700, fontSize: 64, lineHeight: 1.08, letterSpacing: '-0.015em', width: 930}}>
        <span style={{...titulo(72), width: 76, height: 76, flexShrink: 0, borderRadius: 38, background: TINTA, color: BLANCO, display: 'grid', placeItems: 'center', lineHeight: 1}}>{signo}</span><span>{t}</span>
      </div>
    );
  };
  const r = f - golpe;
  return (
    <AbsoluteFill style={{transform: `translate(${dx}px, ${dy}px)`}}>
      <Titulo texto="¿Skill o humo?" color={TINTA} max={124} top={175} />
      {r >= 0 && r < 26 ? (
        <svg width={1080} height={1920} style={{position: 'absolute'}}>
          {Array.from({length: 26}, (_, i) => {
            const a = (i / 26) * Math.PI * 2 + random(`a${i}`) * 0.2;
            const v = 26 + random(`q${i}`) * 34;
            const d0 = 260 + r * v * (1 - r / 60);
            const l = (90 + random(`l${i}`) * 110) * (1 - r / 26);
            return <line key={i} x1={500 + Math.cos(a) * d0} y1={600 + Math.sin(a) * d0 * 0.75} x2={500 + Math.cos(a) * (d0 + l)} y2={600 + Math.sin(a) * (d0 + l) * 0.75} stroke={i % 3 ? BLANCO : TINTA} strokeWidth={13} strokeLinecap="round" />;
          })}
        </svg>
      ) : null}
      <div style={{position: 'absolute', left: MARGEN - 10, top: 375, display: 'grid', ...titulo(esSkill ? 470 : 390), lineHeight: 0.94, color: cae ? (esSkill ? BLANCO : TINTA) : TINTA, transformOrigin: '45% 60%', transform: cae ? `scale(${2.6 - 1.6 * g}) rotate(${-6 * g}deg)` : `scale(.62) translate(-28%, 0)`, opacity: cae ? 1 : 0.9}}>
        {cae ? palabra(esSkill ? 'Skill' : 'Humo', 1) : <>{palabra('Skill', duda ? 1 : 0)}{palabra('Humo', duda ? 0 : 1)}</>}
      </div>
      <div style={{position: 'absolute', left: MARGEN, top: 950, display: 'flex', flexDirection: 'column', gap: 46, color: TINTA}}>
        {fila('+', p.aFavor, golpe + 16)}
        {fila('−', p.enContra, Math.max(golpe + 32, (e.frases[cual + 1]?.desde ?? 0) * fps))}
      </div>
      <Sonido que="golpe" en={golpe - 1} vol={0.85} />
    </AbsoluteFill>
  );
};

export const Cierre: React.FC<P> = ({p}) => {
  const f = useCurrentFrame();
  const url = p.repoPublico.slice(0, Math.floor(interpolate(f, [12, 42], [0, p.repoPublico.length], LINEAL)));
  const [a, b, c] = [useResorte(6, 13, 130), useResorte(11, 13, 130), useResorte(34, 11, 220)];
  const foto = (lado: 'sin' | 'con', s: number, x: number, giro: number) => {
    const m = p.medidas[lado];
    const q = encuadre(m, {x: 0.5, y: 0, zoom: Math.max(1, (400 / m.alto) / Math.min(560 / m.ancho, 400 / m.alto))}, 560, 400);
    return (
      <div style={{position: 'absolute', left: x, top: 900, width: 560, height: 400, overflow: 'hidden', border: `12px solid ${lado === 'sin' ? HUMO : FUEGO}`, background: BLANCO, transform: `translateY(${(1 - s) * 900 + Math.sin(f / 18 + x) * 9}px) rotate(${giro * s}deg)`}}>
        <Img src={staticFile(`${lado}.png`)} style={{position: 'absolute', width: q.w, height: q.h, left: q.left, top: q.top}} />
      </div>
    );
  };
  return (
    <>
      <Titulo texto="Compruébalo tú" color={BLANCO} dosLineas acento={FUEGO} />
      <div style={{position: 'absolute', left: MARGEN, top: 590, fontFamily: MONO, fontWeight: 700, color: BLANCO, fontSize: Math.min(48, 950 / (0.61 * p.repoPublico.length))}}>{url}<span style={{color: FUEGO, opacity: f % 16 < 9 ? 1 : 0}}>█</span></div>
      <div style={{position: 'absolute', left: MARGEN, top: 680, display: 'flex', alignItems: 'center', gap: 30}}>
        <Img src={staticFile('logo.png')} style={{width: 176, height: 176, borderRadius: '50%', transform: `scale(${c}) rotate(${(1 - c) * -90}deg)`}} />
        <div style={{color: BLANCO, ...titulo(Math.min(112, 740 / (0.56 * p.canal.length))), opacity: Math.min(1, c * 1.5), transform: `translateX(${(1 - c) * -60}px)`}}>{p.canal}</div>
      </div>
      {foto('sin', a, 20, -5)}{foto('con', b, 480, 4)}
      <Sonido que="paso" en={6} vol={0.3} /><Sonido que="clic" en={36} vol={0.4} />
    </>
  );
};
