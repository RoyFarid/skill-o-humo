import React from 'react';
import {Composition} from 'remotion';
import {Prueba} from './Prueba';
import type {Props} from './tipos';

const vacio: Props = {
  nombre: '', canal: '', repoPublico: '', repoSkill: '', prompt: '', pasos: [], clics: [], rondas: [],
  medidas: {sin: {ancho: 1280, alto: 900}, con: {ancho: 1280, alto: 900}},
  titular: '', veredicto: 'skill', aFavor: '', enContra: '', escenas: [],
};

export const Raiz: React.FC = () => (
  <Composition
    id="Prueba" component={Prueba} width={1080} height={1920} fps={30} durationInFrames={30} defaultProps={vacio}
    calculateMetadata={({props}) => ({durationInFrames: Math.max(1, props.escenas.reduce((n, e) => n + e.cuadros, 0))})}
  />
);
