export type Medida = {ancho: number; alto: number};
export type Foco = {x: number; y: number; zoom: number; cuando?: string; w?: number; h?: number; t?: number | null};
export type Tipo = 'gancho' | 'reto' | 'sin' | 'proceso' | 'con' | 'uso' | 'comparar' | 'rondas' | 'veredicto' | 'cierre'
  | 'duelo' | 'paginas' | 'gastoSin' | 'comando' | 'gastoCon' | 'examen' | 'giro'
  | 'adivina' | 'pedido' | 'empate' | 'carrera' | 'lineas' | 'tokens' | 'revela';
type Lado = {tokens: number; porcentaje: number; porPagina: number; aciertos: number; total: number; porTipo: Record<string, [number, number]>};
/** Datos de una prueba que se mide con números, no con capturas. */
export type Medicion = {
  complejo: {sin: Lado; con: Lado}; ligero: {sin: Lado; con: Lado}; extraComplejo: number; vecesMenosLigero: number;
  modelo: string; corridas: number; md: string[]; preguntas: string[]; destacadas: number[];
};
type Motor = {tokens: number; segundos: number; bytesCodigo: number; medidas: number; total: number};
/** Mismo encargo 3D hecho con dos motores. */
export type Duelo3D = {
  blender: Motor; sculta: Motor; vecesMenosCodigo: number; tokensExtra: number; megas: {blender: number; sculta: number};
  modelo: string; corridas: number; codigoBlender: string; codigoSculta: string; engranaje: string;
};
export type Escena = {
  tipo: Tipo; voz: string; audio: string; cuadros: number; foco?: Foco[];
  frases: {texto: string; desde: number; hasta: number}[];
  subtitulos: {desde: number; hasta: number; palabras: {t: number; texto: string}[]}[];
};
export type Props = {
  nombre: string; canal: string; repoPublico: string; repoSkill: string; prompt: string; pasos: string[];
  clics: {nombre: string; x: number; y: number}[];
  rondas: {nombre: string; medidas: {sin: Medida; con: Medida}}[];
  medidas: {sin: Medida; con: Medida}; titular: string; veredicto: 'skill' | 'humo';
  aFavor: string; enContra: string; escenas: Escena[];
  medicion?: Medicion;
  duelo3d?: Duelo3D;
};
