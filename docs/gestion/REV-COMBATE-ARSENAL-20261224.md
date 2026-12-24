# Combate y arsenal — revisión 2026-12-24

Base publicada: a0e2a38b15f98eadca93c4c06681bf96632d6840. Fuente única del juego habitual; sin nuevos mapas de prueba.

## Correcciones
- Terminal: el acceso cercano anuncia el cambio de un arma y cómo obtener la segunda. Solo se pausa al abrir; no habilita reemplazo de una ranura inexistente. La decisión de progresión (cofre de armamento) se conserva.
- P1: movimiento del jugador por subpasos y contacto por bisección; el pie físico no atraviesa una huella fina y se desliza por el borde. Atenuación localizada del mobiliario delante del personaje, incluida la pieza individual.
- Disparo: orientación de cada copia retenida durante su fogonazo. El cuerpo se monta a partir del arma primaria; el segundo disparo no gira el montaje del primero. El disparo adicional de AF01 MAX también tiene fogonazo y sonido. Se mantiene el plano de colisión de suelo y el ancla visual del cañón original. El último tramo de los proyectiles de campo se resuelve antes de caducar.
- Se conservan las escalas y PNG aprobados, luces por arma, estadísticas, rarezas, carga, menú animado, emblema, audio y guardados. No se activa F24 ni servicios reales.

## Evidencia
- tests/combat-arsenal-integrated.test.js: 18/18. Incluye los 12 modelos en rango 1 y MAX, daño real con resolución de proyectil, coste, espera, pausa, especiales, movimiento/ocultación y montajes PNG reales; 384 configuraciones (12 × 2 resoluciones × 8 direcciones × 1/2 armas) con ancla de efecto y linterna.
- tests/v2-expanded-terminal.test.js: 6 casos, incluido aviso de segunda ranura y pausa voluntaria.
- Suite Node completa: 467 comprobaciones, 458 aprobadas, 2 omitidas, 7 fallos preexistentes también registrados antes del cambio (448: 439 aprobadas, 2 omitidas, 7 fallos). Son P05 Worker auth/HTTP (resolución ESM de jose) y cinco casos P05 Worker runtime (esbuild: acceso denegado/resolución de accounts-object.mjs). No se atribuye una aceptación a servicios P05.
- Build local y validación de sintaxis: 148 scripts, bundle 92d14a61fb. index.html generado desde dev.html. 
- Falta validación visual interactiva en dispositivo real, ajuste fino de balance de encuentros, y aceptación de Iván. Esta revisión comprueba el funcionamiento mecánico, no sustituye animaciones/artes aprobadas ni certifica balance final.
