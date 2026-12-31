<img src="marca/logo.svg" width="120" alt="Logo de ¿Skill o humo?">

# ¿Skill o humo?

Todos te dicen para qué sirve una skill de Claude. Aquí se usa: el mismo prompt, una vez sin la skill y otra con ella, y los dos resultados quedan completos en este repo.

## Pruebas

<!-- pruebas -->
| Prueba | Skill original | Sin skill | Con skill | Veredicto |
|---|---|---|---|---|
| [archify](skills/archify) (piloto) | [tt-a1i/archify](https://github.com/tt-a1i/archify) | [captura](skills/archify/sin/captura.png) · [archivo](skills/archify/sin/resultado.html) | [captura](skills/archify/con/captura.png) · [archivo](skills/archify/con/resultado.html) | Skill |
| [markitdown](skills/markitdown) | [microsoft/markitdown](https://github.com/microsoft/markitdown) | 5.3 % del contexto, 25/25 | 6.7 % del contexto, 17/25 | Humo |
| [sculta](skills/sculta) | [wrong-nebula/sculta](https://github.com/wrong-nebula/sculta) | Blender: 209 s, 18/18 medidas | Sculta: 118 s, 18/18 medidas | Skill |
<!-- /pruebas -->

Cada carpeta de `skills/` trae el prompt (`reto.json`), los dos resultados tal como salieron (`sin/` y `con/`), los pasos que dio Claude (`registro.json`) y el guion del video. Las marcadas como *piloto* se hicieron a mano para probar el formato y no son una comparación aislada.

## Cómo se prueba

- Las dos corridas usan el mismo prompt. La única diferencia es la frase "Usa la skill X".
- Cada una corre en una carpeta temporal vacía, sin las skills, reglas ni MCP personales.
- Si Claude no llega a usar la skill, no hay video.
- Se guarda la primera corrida. No se repite hasta que salga bonito.
- Es una sola corrida por lado: muestra un caso, no es un benchmark.

## Hacer un video

Necesitas Node 20 o más, git, [Claude Code](https://code.claude.com/docs) con tu sesión iniciada y [VoiceStudio](https://github.com/debpalash/VoiceStudio) abierto.

```bash
npm install
npm run revisar                      # dice qué falta
npm run tiktok -- tt-a1i/archify     # de la skill al video
```

O abre esta carpeta en Claude Code y escribe `/skill-o-humo archify`: busca el repo y corre todo.

Sale en `out/<skill>/`: `video.mp4` (1080×1920), `portada.png` y `descripcion.txt`.

| Paso | Qué hace | Queda en |
|---|---|---|
| 1. Reto | Lee el SKILL.md y propone un prompt justo; si la skill hace varios tipos de resultado, hasta 2 pruebas extra | `skills/<skill>/reto.json` |
| 2. Prueba | Corre cada prompt sin y con la skill, y captura ambos | `sin/`, `con/`, `extra-*/` |
| 3. Guion | Mira las dos capturas y escribe voz, encuadres, clics y veredicto. Luego usa el resultado con esos clics y fotografía cada cambio | `guion.json`, `con/uso-*.png` |
| 4. Voz | La genera con la API local de VoiceStudio | `out/<skill>/voz/` |
| 5. Video | Lo arma con Remotion, con la duración real de cada audio | `out/<skill>/video.mp4` |

Si algo se corta, repite con el nombre corto (`npm run tiktok -- archify`) y sigue donde quedó.

```bash
npm run tiktok -- archify --desde guion            # otro guion, mismas pruebas
npm run tiktok -- tt-a1i/archify --prompt "..."    # tu propio reto
npm run tiktok -- --cola                           # todo lo que esté en cola.txt
npm run tiktok -- archify --subir                  # además publica la prueba y sube el video original (enlace en out/archify/enlace.txt)
npm run enlace -- archify                          # solo sube el video original y da el enlace para Metricool
npm run medicion -- markitdown                     # video de una prueba que se mide con números
```

Para corregir una frase o el veredicto, edita `guion.json` y vuelve a correr: solo se regenera la voz de lo que cambió.

## Voz

Cada escena del guion lleva una `emocion` (sorpresa, frustracion, intriga, alegria, complicidad o calma) que cambia el ritmo y las pausas. De cada frase se graban 8 tomas: se queda la que más entonación tiene entre las que un transcriptor entiende bien, y avisa si alguna sigue sonando mal.

Hay dos formas de usarla:

**Lista para usar, sin tarjeta gráfica: Supertonic 3.** Es la configuración que trae el repo. En VoiceStudio, instala *Model Catalogue → Supertonic-3*, acepta su licencia e instala un modelo Whisper para el control de pronunciación. No acepta indicaciones de emoción: la expresividad sale del guion, las pausas y la elección de tomas.

**La más humana, con tarjeta NVIDIA: VoxCPM2 con tu voz, en Docker.** Copia tu forma de hablar y recibe la emoción de cada escena como indicación.

1. Abre Docker Desktop.
2. Grábate de 15 a 30 segundos contando algo que te emocione, sin ruido ni música, y guárdalo como `voz/muestra.m4a` (o mp3, wav...). La voz copia cómo hablas ahí: si lees plano, saldrá plano.
3. Corre `npm run voz` (en Windows también sirve doble clic en `Encender voz.cmd`).

Descarga VoiceStudio, revisa la tarjeta, instala el motor, crea tu voz y ajusta `config.json`. La primera vez baja más de 10 GB. Para apagarla: `npm run voz -- --apagar`. Para cambiar la muestra: `npm run voz -- --rehacer`. En Docker no choca con el Control inteligente de aplicaciones de Windows.

Clona solo tu voz o una que tengas permiso de usar.

Otros ajustes de `voz`: `pausas` (1.3 las alarga todas), `velocidad`, `verificar` (control de pronunciación) y `comandoInicio` (para abrir VoiceStudio si está cerrado). `pronunciacion` dice cómo leer una palabra que el motor diga mal; cambia la voz, no los subtítulos, y conviene revisarla al cambiar de motor.

Licencias: Supertonic 3 es OpenRAIL-M, con restricciones de uso que debes leer. VoxCPM2 es Apache 2.0 según su ficha. OmniVoice, el motor por defecto de VoiceStudio, es **no comercial** (CC-BY-NC).

## Seguridad

Una skill es código de otra persona. En la prueba, Claude puede escribir archivos y ejecutar `node`, `npx` y `python` sin preguntar, con los permisos de tu usuario; la carpeta temporal no es una jaula. Revisa el repo antes de probarlo, o corre todo en una máquina virtual. La lista está en `claude.herramientas` de `config.json`.

Antes de guardar se borran rutas personales y formatos comunes de tokens, pero mira los archivos antes de usar `--subir`.

## Licencias

El código de este repo es MIT. Los archivos de `skills/*/con/` pueden incluir código de cada skill, que conserva su licencia; el visor de Archify es Apache-2.0. La letra es Gabarito (OFL) y los efectos de sonido se generan en el propio repo. Remotion tiene su [propia licencia](https://www.remotion.dev/docs/license), gratis para personas y equipos de hasta 3.
