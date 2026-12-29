# Operador de contención · Ajuste 03

Build de prueba fa28317b3e, basado en el audio F2 y los ajustes de pausa publicados en 6fc3957559282b4893e54fd822628951bc6e3c51. El Guardia incorpora el diseño aprobado en ocho direcciones, fases de reposo, marcha, carrera e impacto, bufanda independiente y contorno Sticker. El resto de actores y las reglas de juego se conservan. El atlas se limita a las piernas y botines procesados para este juego (59.648 bytes). Se mantiene la animación de respaldo.

## Recursos de terceros

El recurso de ejecución `assets/personajes-20261022/operador03/legs.webp` y los datos visuales de fase derivados de OpenGame en `js/ui/soldados-s1.js` y el bundle correspondiente se incluyen exclusivamente como parte de SCP Survivor. Este material de terceros no queda relicenciado bajo MIT ni se ofrece como biblioteca, plantilla o paquete de recursos. Los modelos, clips, poses esqueléticas y herramientas privadas de extracción originales no se distribuyen. Consultar los recursos y las condiciones originales en https://opengame.io/gcd y https://github.com/opengamehq/game-character-database/blob/main/LICENSE.md (vigentes desde el 26/12/2026). OpenGame no patrocina ni avala SCP Survivor.

## Verificación y límites

Los dos parches locales producen exactamente el árbol de trabajo 98aad032d5edaadffb517f74cb043a8cf04dfd6c. Se publica únicamente el diferencial de ejecución, las pruebas de operador y este aviso. Build reproducida byte a byte con Terser 5.51.2. 42/43 pruebas focalizadas; persiste el fallo conocido de linterna (combat-arsenal-integrated.test.js:104), también observado en la base. Diagnóstico anterior independiente 18/18; no se oculta el fallo. El apoyo de pies aún no tiene bloqueo IK completo. Queda pendiente probar partida real en iPhone, fluidez y rendimiento. No se incorporan pantalla de resultados ni parche de hordas.
