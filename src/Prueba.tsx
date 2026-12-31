import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {FUEGO, HUMO, TINTA} from './estilo';
import {Cierre, Comparar, Gancho, Proceso, Resultado, Reto, Rondas, Uso, Veredicto} from './escenas';
import {Comando, Duelo, Examen, GastoCon, GastoSin, Giro, Paginas} from './medicion';
import {Adivina, Carrera, Empate, Lineas, Pedido, Revela, Tokens} from './duelo3d';
import {Fondo, Humo, SUAVE, Sonido, Subtitulos} from './piezas';
import type {Escena, Props, Tipo} from './tipos';

const ESCENAS: Record<Tipo, React.FC<{p: Props; e: Escena}>> = {
  gancho: Gancho, reto: Reto, proceso: Proceso, uso: Uso, comparar: Comparar, rondas: Rondas, veredicto: Veredicto, cierre: Cierre,
  duelo: Duelo, paginas: Paginas, gastoSin: GastoSin, comando: Comando, gastoCon: GastoCon, examen: Examen, giro: Giro,
  adivina: Adivina, pedido: Pedido, empate: Empate, carrera: Carrera, lineas: Lineas, tokens: Tokens, revela: Revela,
  sin: (x) => <Resultado {...x} lado="sin" />,
  con: (x) => <Resultado {...x} lado="con" />,
};
const fondoDe = (e: Escena, p: Props) =>
  ({gancho: HUMO, reto: TINTA, sin: HUMO, proceso: TINTA, con: FUEGO, uso: FUEGO, comparar: TINTA, rondas: FUEGO, veredicto: p.veredicto === 'skill' ? FUEGO : HUMO, cierre: TINTA,
    duelo: HUMO, paginas: TINTA, gastoSin: HUMO, comando: TINTA, gastoCon: FUEGO, examen: TINTA, giro: FUEGO,
    adivina: HUMO, pedido: FUEGO, empate: TINTA, carrera: HUMO, lineas: TINTA, tokens: HUMO, revela: FUEGO})[e.tipo];

/** Lo que hay en pantalla se va hacia arriba antes del corte. */
const Salida: React.FC<{cuadros: number; ultima: boolean; children: React.ReactNode}> = ({cuadros, ultima, children}) => {
  const f = useCurrentFrame();
  const k = ultima ? 0 : interpolate(f, [cuadros - 6, cuadros], [0, 1], SUAVE);
  return <AbsoluteFill style={{transform: `translateY(${-k * 260}px) scale(${1 - k * 0.06})`, opacity: 1 - k}}>{children}</AbsoluteFill>;
};

const Voz: React.FC<{e: Escena}> = ({e}) => {
  const {fps} = useVideoConfig();
  return <Sequence from={Math.round((e.frases[0]?.desde ?? 0) * fps)} layout="none"><Audio src={staticFile(e.audio)} /></Sequence>;
};

export const Prueba: React.FC<Props> = (p) => {
  let desde = 0;
  return (
    <AbsoluteFill style={{background: TINTA}}>
      {p.escenas.map((e, i) => {
        const inicio = desde;
        desde += e.cuadros;
        const fondo = fondoDe(e, p);
        const previo = i ? fondoDe(p.escenas[i - 1], p) : fondo;
        const Escena = ESCENAS[e.tipo];
        return (
          <Sequence key={e.tipo} from={inicio} durationInFrames={e.cuadros}>
            <Fondo color={fondo} previo={previo} />
            {fondo === HUMO ? <Humo entra={i > 0} fuerza={e.tipo === 'veredicto' ? 1.2 : 1} /> : null}
            <Salida cuadros={e.cuadros} ultima={i === p.escenas.length - 1}>
              <Escena p={p} e={e} />
              <Subtitulos e={e} fondo={fondo} />
            </Salida>
            <Voz e={e} />
            {i ? <Sonido que="paso" en={0} vol={0.3} /> : null}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
