# Umbral — armas

Se añadieron partículas de dibujo vinculadas a la punta o boca del montaje aprobado. La pistola usa chispas cálidas, TE01 partículas cian y AN09 doce marcas. Las demás familias emplean abanicos, destellos, humo o partículas pequeñas según el modelo.

El reloj existente `flash` determina movimiento y desvanecimiento. No se modificaron daño, azar, cadencia ni recursos gráficos. Se conserva el dibujo anterior si el módulo no está disponible. Se verificaron escalas 16 y 32 con pruebas de dibujo determinista. En Chromium se verificó que el montaje de las doce armas emitiera partículas en ocho direcciones, con el destello activado para la comprobación. F24 continúa fuera de la selección. Queda pendiente valorar la lectura de los efectos simultáneos en un teléfono físico.

## Corrección del montaje en combate

Se ajusta la escala visible por arma y resolución en [PersonajesArt](../../js/ui/personajes-art.js). La AF01 conserva cerca del 48 % de su tamaño anterior en 32 px y 56 % en 16 px, para una silueta lateral de aproximadamente un tercio de la altura del operador. Las largas, pesadas y cuerpo a cuerpo mantienen tamaños distintos. El agarre primario queda fijo y las manos, la boca, punta y efectos se recalculan respecto a él. La armería y el Gacha mantienen sus ilustraciones completas.

La [prueba del montaje](../../tests/carried-weapon-browser.py) verifica los doce modelos en ocho direcciones, más doble equipo y aliado, en ambas resoluciones. Falta aprobación visual de Iván en teléfono físico.
