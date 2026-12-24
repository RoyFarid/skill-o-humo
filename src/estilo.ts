import '@fontsource-variable/gabarito/index.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import {continueRender, delayRender} from 'remotion';

// Gris humo = sin skill. Naranja fuego = con skill. El cambio de color ES el antes y después.
export const HUMO = '#C3C8CE';
export const FUEGO = '#FF5A1F';
export const TINTA = '#15171A';
export const BLANCO = '#FFFFFF';

// Para cambiar de letra: instala su paquete @fontsource, impórtalo arriba y pon aquí su nombre.
export const LETRA = "'Gabarito Variable', sans-serif";
export const MONO = "'JetBrains Mono', monospace";

const espera = delayRender('fuentes');
Promise.all([
  document.fonts.load(`900 100px ${LETRA}`, 'ñáé¿'), document.fonts.load(`700 40px ${LETRA}`, 'ñáé¿'),
  document.fonts.load(`500 30px ${MONO}`, 'ñáé'), document.fonts.load(`700 30px ${MONO}`, 'ñáé'),
]).then(() => continueRender(espera));

export const titulo = (px: number): React.CSSProperties => ({
  fontFamily: LETRA, fontWeight: 900, fontSize: px, lineHeight: 0.98, letterSpacing: '-0.025em',
});
/** Tamaño para que el texto (o su palabra más larga, si puede partirse) entre en el ancho dado. */
export const cabe = (t: string, ancho: number, max: number, unaLinea = false) =>
  Math.min(max, ancho / (0.56 * Math.max(...(unaLinea ? [t] : t.split(/\s+/)).map((p) => p.length), 1)));
