# M01 · Cohesión
Base local 74ae9dc6. Build único 8d40bc9898. La decoración de cada escenario M01 se calcula en memoria fuera de la geometría serializada. Las caras de muro, luces y sombras se resuelven con los orígenes existentes. El suelo mezcla tintes durante cuatro baldosas y reduce microdetalle en 16 px. Sin archivos gráficos nuevos.

| Zona | Lectura visual |
|---|---|
| Recepción | Mostrador y numeración original, lámparas del vestíbulo |
| Administración | Vitrinas de avisos, mesas y archivos, tono cálido |
| Oficinas | Tabiques y pantallas, conector Red de Oficinas conservado aparte |
| Laberinto | Contraste más marcado y placas de tres barras |
| Servicios | Rejillas de piso y ventilación, tinte verdoso |
| Talleres | Bancos, banda de mantenimiento interrumpida y metal cálido |
| Núcleo | Rejillas y testigos de panel, tinte frío |
| Plaza | Suelo más claro, doble línea en los bordes y zonas abiertas |
| Cruces y uniones | Placas dobles, transición neutra, visibilidad de muros largos y niebla existente |

La cámara, las colisiones y la intensidad mecánica de la niebla se conservan. Los reflejos visuales se recortan contra las cajas. Las luces sobre mobiliario producen reflejos más cortos. Se conservan los espacios abiertos sin añadir bancos de niebla ni lámparas de juego.

## Verificación local
67 pruebas. Comparación JSON completa de las 16 semillas de cada mapa contra el árbol de base. Recorrido adicional de M01 con 16 semillas mediante la prueba de rutas ampliada, incluidos terminal, seis cofres candidatos, jefe, salida y cierre simulado de cada cruce. Límites máximos de recorrido sin combatir ni recoger objetos de 45,97 s hasta el jefe, 3,88 s a la salida desde el jefe y 51,01 s con desvío. Grupos de 80 simulados en semilla 71. No se simularon expediciones completas en tiempo real.

Plano global de huellas y rutas calculadas con holgura de 30 unidades. Los colores del plano delimitan zonas de tratamiento y no son un mapa de luz. En cada tríptico se muestran base a 1 s y candidato a 1 y 2,7 s. Semilla 7, misma cámara. Adaptador SVG/Sharp de las órdenes de dibujo, suelo de 32 px, luces por software en modo 16, Guardia de referencia, sin HUD ni combate. No comprueba la mezcla gráfica exacta de Canvas, WebGL, Safari, rendimiento ni dispositivo. Los cambios de píxeles indican variación temporal, no FPS. La comprobación visual es muestral.
