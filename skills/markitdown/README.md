# MarkItDown con PDF: ¿ahorra tokens?

[MarkItDown](https://github.com/microsoft/markitdown) 0.1.10, de Microsoft. Es una herramienta de Python, no una skill de Claude. Se probó con Claude Opus 5.6 el 25/12/2026.

| PDF de 36 páginas | Claude solo | Con MarkItDown | Aciertos |
|---|---|---|---|
| Complejo: tablas, gráficos, hojas escaneadas | 52,549 tokens (5.3 %) | 66,609 tokens (6.7 %) | 25/25 y 17/25 |
| Con poco texto, tipo diapositivas | 42,705 tokens (4.3 %) | 8,490 tokens (0.8 %) | 10/10 y 10/10 |

El porcentaje es sobre el contexto de 1 millón de tokens. Tiempo (mediana): 13.4 s y 21.1 s en el complejo; 6.8 s y 9.7 s en el otro.

## Cómo se midió

- Tres corridas por lado, decididas de antemano. Cada una es un agente nuevo, sin contexto previo y con el mismo encargo; solo cambia cómo lee el PDF.
- Se usa la mediana del total de tokens que reporta cada agente, menos 59,692, que es lo que gasta uno que no hace nada. Incluye leer las preguntas y responder.
- Las respuestas correctas salen del mismo programa que genera el PDF. Quien respondió no las tenía.
- El segundo PDF se agregó después de ver el primer resultado, para comprobar la causa.

## Límites

- Vale para Claude Code, que en esta prueba recibió cada página como foto. Por la API, cada página llega como imagen y texto, así que leer el PDF directo puede costar más.
- Son dos PDF inventados. Con otra mezcla de texto, tablas y gráficos cambian los números.
- No mide el porcentaje del límite de uso del plan.
- MarkItDown se usó tal como viene, sin su plugin de OCR.

## Repetirla

`pdf/generar.py` y `pdf/generar_ligero.py` crean los documentos, `pdf/armar.mjs` los pasa a PDF, `corridas.json` guarda las 12 corridas y `medir.py` las corrige.
