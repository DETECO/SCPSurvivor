# Recepción liminal · acabado de materiales

Candidato local derivado de ead4cd0f (905bee4aac). Build 631f7fd773. Solo la recepción de M01 activa el tratamiento. Los componentes compartidos conservan las rutas de render de los otros mapas.

El atlas procedural de 512 × 480 ocupa 112 087 bytes. El atlas y la copia sombreada del mobiliario a media resolución suman unos 2,44 MiB RGBA, sin contar otras copias que pueda crear la GPU. En calidad 16 se usan dos capas de vapor, cinco motas por luz visible y una pasada de reflejo. En calidad alta se usan tres capas, doce motas y una segunda pasada. El modo tranquilo fija los nuevos pulsos y el vapor y apaga las motas locales.

Pruebas locales: 61 correctas. Misma generación serializada en las 16 semillas de cada uno de los cuatro mapas. Frente al mostrador 79 de 80 perseguidores avanzan más de 50 unidades, sin entrar en sólidos. No se midió frecuencia de cuadros ni se validó WebGL, Safari o iPhone. No se usaron servicios de previsualización.

Los renders de qa-h3p comparan ead4cd0f con este lote a 1 s y los estados del lote a 1 y 2,7 s. Semilla 7, encuadre en entrada. Adaptador offline de Canvas a SVG/Sharp con las medidas de Camera.resize en expedición. Terreno a resolución 32 y atmósfera Canvas de calidad 16. Aproxima el color y las mezclas y omite HUD, combate y el pase completo de sombras. No son capturas de una partida. El adaptador previo usaba 768 unidades en vertical. Las dos versiones se volvieron a renderizar con 512.
