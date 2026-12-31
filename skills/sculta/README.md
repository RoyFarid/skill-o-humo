# Sculta contra Blender: ¿skill o humo?

[Sculta](https://github.com/wrong-nebula/sculta) 0.6.0 es un motor 3D hecho para que lo maneje una IA, y trae su propia skill. Se comparó con Blender 5.3.1 manejado desde Python (`bpy`). Modelo: Claude Opus 5.6, 30/12/2026.

El encargo fue el mismo: un engranaje, un soporte para celular y un pato de hule (`encargo.txt`).

| Mediana de 3 corridas | Blender | Sculta |
|---|---|---|
| Medidas correctas | 18/18 en las tres | 18/18 en las tres |
| Tiempo | 3:28 | 1:58 |
| Código escrito | 13,587 caracteres | 2,876 caracteres |
| Tokens | 30,186 | 34,237 (13 % más) |
| Tamaño instalado aquí | 919 MB | 3.4 MB |

## Cómo se midió

- Cada corrida es un agente nuevo, sin contexto previo. Solo cambia el motor. El lado de Sculta lee primero su skill; el de Blender no tuvo ninguna.
- `verificar.py` revisa 18 medidas y se escribió antes de las corridas. Del pato solo mide el largo: si es bonito lo juzgas tú.
- Tokens: total que reporta el agente al terminar, menos 69,954, que es lo que gasta uno que no hace nada.
- El video muestra la corrida 2 de cada lado, que es la mediana en tokens de ambos. Todas están en `corridas/`.

## Límites

- Son tres piezas. No prueba animación, personajes ni escenas, donde Blender hace mucho más.
- Los tokens variaron bastante: Blender gastó de 28,255 a 34,631 y Sculta de 31,976 a 38,113. La diferencia es chica frente a eso.
- El equipo tenía 2 núcleos y ninguna tarjeta gráfica, y las dos corridas de cada pareja iban a la vez. Las imágenes de revisión de Blender tardan más así; con tarjeta gráfica la ventaja de Sculta sería menor.
- El código de Blender incluye el que usó para revisar sus imágenes; Sculta trae eso hecho.

## Repetirla

`filmar.py` genera los cuadros del video (no están en el repo por peso) y `resumir.py` recalcula `resultados.json`.
