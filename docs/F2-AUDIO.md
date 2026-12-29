# F2 — Audio de campo y ajustes unificados
Fecha: 28/12/2026 (Chile). Candidato local, no publicado.
Base pública: 77c5d6a633085e15b8bedd0db3af8aec92f45320. Base de trabajo: árbol Pausa 68f29840602f180fed0272ba3a48506ad561a187. Se preserva el candidato F2 anterior en work/f2-local y la corrección de pausa en work/pause-f1-local.

## Alcance
- Banco procedural original de efectos (52 perfiles, 13 perfiles de arma contando alias AF01), cinco ambientes M01–M04 y grieta; disparo, recarga, pasos, impactos, explosión, XP, ascenso, jefe, cofre, anomalías, radio NPC e interfaz/Gacha. Sin nueva música ni locución.
- Mezcla por bus, distancia, panorámica, oclusión, límites 10/14 voces, precalentamiento en menú, pausa/mute y transiciones. Las señales de rareza se reproducen una sola vez, también al omitir.
- Música aprobada conservada: compresión delta PCM + deflate sin pérdidas. Descarga preferida 2.749.571 B frente a WAV 10.584.044 B (-74,02% para esa pista); fallback WAV sigue en catálogo. Hash del pack dac1acb3e25a985e4d36d7a582ed05e46f6028ae14cda8ebb01367ddf27f082c; PCM d0ba5f652dc46e1672cfed91434f15f53203d2d4b1533892d4f309622d84fc4a. Se verificaron 5.292.000 muestras.
- Se conserva la misma interfaz Ajustes en menú y pausa; no se alteran sus hojas de estilo ni sus funciones. Sin cambio intencional de balance, inventario, Gacha, NPC, motores ni mapas.
 
## Verificación
Build a1b5464f16, 165 scripts. Suite focal consolidada 61/62; fallo preexistente de linterna (combat-arsenal-integrated.test.js:104, propiedad x ausente), reproducido también sobre la base Pausa. Dos pruebas nuevas de ruta compacta/fallback y bus/pausa completan 63/64 casos distintos. Registro field-routing 8/8; F2 field 5/5; Gacha 16/16; NPC 7/7; R3 contratos 8/8, jefe 4/4; R4A 9/9. Se conservan comprobaciones responsive de Pausa previas (17 funcionales, 5 responsive).
CPU Node, construcción en frío de perfiles: 156 mediciones, p50 1,918 ms, p95 5,455 ms, máximo 9,072 ms; ambientes 6,6–10,71 ms en frío. Esto no es frame time ni prueba GPU/móvil. Se precalientan perfiles fuera del combate. Objetivo 60 FPS (16,7 ms), no comprobado en Safari ni iPhone físico.
 
## QA pendiente antes de considerar estable
iPhone 13: inicio en frío, reproducción continua, transición menú/expedición, pausa y retorno, cambio de sector/grieta, llamadas de NPC, ráfaga con horda, jefe, cofre, Gacha, volumen independiente/mute y modo silencioso, orientación y rendimiento real. Verificar percepción y balance de mezcla; los tests de WebAudio usan contexto simulado. No se reejecutó método de preview/exportación rechazado ni se usó telemetría. No hay publicación autorizada.
