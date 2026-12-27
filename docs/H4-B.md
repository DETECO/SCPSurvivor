# H4-B · Supervivientes 03

Base local 65618f1f77863fb988751bc4cbf7617b665bf680. Build 8ae027f442. Solo apoyo masculino de grieta en 16 y 32. La referencia de 1.989.581 bytes se inspeccionó por separado. No se incluye en el juego.

La celda conserva 56 unidades y el ancla (24,47) en el dibujo interno de 48. Tres capas cacheadas, 16 fases de marcha por dirección sobre el progreso de Animator. La respiración usa la edad del NPC. Los gestos de disparo, carga y daño leen flash, reload e invuln. La muerte tiene una pose final plegada, sin animación de caída. El arma, los brazos y las manos mantienen el montaje anterior. Sin reloj paralelo ni aleatoriedad. Se conservan los diálogos V2, nombres y ventana con protección del HUD.

## Verificación local

- 119/119 en regression.log, incluidos H3, H4-A, grietas, compañeros y HUD. Repetir lo específico con node --test tests/h4-survivor.test.js desde el candidato.
- 1.152 combinaciones frente a la base en compare.cjs. Compara las operaciones gráficas de las otras tres apariencias y, en el masculino, rectángulos de armas de respaldo y llamadas a piezas de brazos y manos. Sin comparación de píxeles en navegador.
- poses.cjs utiliza drawAlly, Animator, las piezas reales y los PNG AF01. Adaptador de ráster por software en Node. Estados preparados para inspección, sin escena ni HUD. Filas de reposo, marcha, disparo, recarga, daño y pose final. Columnas S, SE, E, NE, N, NO, O, SO. Láminas al doble. GIF sureste a media velocidad, 16 muestras a intervalos de 35 ms reproducidas cada 70 ms.
- Sin prueba en Safari, iPhone ni medición de FPS. Queda por valorar en dispositivo la lectura del rostro y los pequeños gestos de recarga y daño. El test de diálogo comprueba el código 11 inactivo con reserva infinita.
- Reversión local desde este árbol mediante git apply -R H4-B.patch o recuperación de la referencia h4/fisura. No desplegado.
