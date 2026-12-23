# Personajes y compañeros · Tres direcciones de arte

**22 de diciembre de 2026 · Iván eligió 02 Umbral**

[Volver al estado del juego](../../ESTADO_SCP.md)

El 23 de diciembre se incorporaron casco, torso, equipo, piernas y botas de 48 px en detalle alto. Los brazos, las manos, las armas y las poses de caída conservan el montaje de 32 px. El modo de 16 px está disponible en Ajustes. El suelo usa iluminación WebGL con alternativa Canvas. [Entidades propuestas](ENTIDADES_UMBRAL.md).

## Diagnóstico

El [montaje humano actual](../../js/ui/personajes-art.js) separa torso, piernas, manos y arma. Usa ocho orientaciones, cuatro fases de marcha y recursos de 16 o 32 píxeles, llevados a la misma escala del mundo. El brazo debe llegar al agarre y el efecto debe nacer en el cañón. La silueta pierde información cuando casco, hombro, brazo y arma tienen valores de luz parecidos. El Guardia destaca poco sobre un suelo oscuro y los compañeros se distinguen principalmente por el amarillo.

La prioridad es que sea posible reconocer al personaje desde atrás, en diagonal y a oscuras. Conservar el apoyo de los pies, la posición del jugador y su radio de colisión. Aumentar la resolución del dibujo sin ampliar automáticamente el espacio que ocupa en la partida. Las alturas siguientes son objetivos de producción para los sprites. Las láminas son ilustraciones ampliadas.

## 01 · Patrulla

**Objetivo de 32 px.** El Guardia lleva casco bajo, visor ámbar ancho y chaleco verde con tres placas muy legibles. El Médico cambia hombros y cuello, con casco blanco, visor turquesa y botiquín lateral. Los apoyos llevan amarillo mostaza, equipo de lona y mascarillas. Radios, capuchas y mochilas separan los perfiles.

El movimiento se marca con talón y puntera, una oscilación corta de la mochila y retroceso de hombro. Usar tres tonos por material y un píxel de borde en los planos iluminados. En la Dársena, lámparas cálidas en cruces, sombras de contacto, reflejos cortos por franjas y vapor de tuberías. El área de combate queda despejada. Es la alternativa de menor coste y la más fácil de leer entre muchos enemigos.

## 02 · Umbral

**Objetivo de 48 px.** El Guardia lleva visor naranja estrecho, linterna lateral, hombrera reforzada y una bufanda corta que sigue la inercia del cuerpo. El Médico usa chaqueta clara de cuello alto, bolso de rescate y luz verde agua. Los compañeros combinan tela amarilla, protectores negros y una luz de cinturón situada en el lado opuesto al arma.

La linterna sigue el apuntado. Las esquinas cortan el haz según los muros reales. Una luz fría recorta al personaje desde atrás y las lámparas ámbar iluminan el lado que mira a cada una. La niebla azul se concentra en el segundo recodo y se abre cerca del jugador. En el agua se refleja la figura con bandas que se rompen al pisar. La sombra proyectada cambia de dirección cerca de un foco.

Esta combinación permite anticipar una amenaza por su silueta al fondo. La salida, los ataques y el compañero deben seguir visibles. Recomendada como identidad general del juego.

## 03 · Resonancia

**Objetivo de 64 px.** El Guardia usa un arnés externo, cerámica sobre las articulaciones y un módulo dorsal cian. El Médico conserva el blanco y el verde con pequeñas celdas de energía. En los apoyos, las juntas mecánicas y los módulos ámbar distinguen las siluetas. El pulso luminoso se sincroniza con la actividad de la anomalía.

La grieta proyecta luz violeta, partículas cuadradas y reflejos largos en charcos. Limitar la deformación a la superficie de la grieta y su reflejo. Reservar el brillo más intenso para el instante de apertura. Las armas mantienen sus colores para distinguir un impacto de una señal de peligro. Es la opción más exigente en animación y efectos. Recomendada para momentos de anomalía.

## Modelado propuesto para Umbral

| Actor del juego | Silueta reconocible desde atrás | Movimiento y señal visual |
|---|---|---|
| Guardia | Casco angular, pañuelo corto y hombrera izquierda | El torso se inclina al correr. El pañuelo recupera la posición al detenerse. |
| Médico | Cuello blanco alto, bolsa lateral y emblema verde agua | Al curar, acerca la mano al botiquín y emite un brillo breve junto al torso. |
| Apoyo delgada | Gorra, radio vertical y capa asimétrica corta | Paso ágil y antena con oscilación de un píxel. |
| Apoyo fitness | Mangas recogidas y arnés diagonal | El hombro absorbe el retroceso y vuelve a la línea de mira. |
| Apoyo curvy | Chaqueta amarilla de rescate, cuello redondo y dos bolsas bajas | La chaqueta y las bolsas siguen al torso al cambiar de dirección. |
| Apoyo masculino | Hombros anchos, cuerda y mochila alta | La mochila termina de asentarse tras el último paso. |

Las láminas muestran tres ejemplos de compañeros por estilo. El plan conserva las [cuatro variantes existentes](../../js/data/companion-characters.js). La vestimenta no fija el arma asignada ni altera estadísticas. La velocidad de animación se adapta al desplazamiento real.

## Montaje y revisión en el juego principal

1. Modelar ocho vistas de torso, casco, piernas y manos. Usar como guía cuatro cuadros de reposo, ocho de marcha, tres de retroceso y seis de recarga. Anclar los pies en la misma coordenada en cada cuadro. Separar el movimiento de los brazos del avance de las piernas.
2. Mantener el arma intercambiable. Verificar AF01, TE01 y AN09 con la mano dominante, el apoyo, la salida del efecto y la oclusión al apuntar hacia el fondo. Revisar también a los compañeros con pistola, subfusil y escopeta.
3. Pintar una máscara para las zonas emisivas y otra para las zonas que reciben luz. El juego actual usa Canvas 2D. Primero se pueden componer las capas de luz y niebla en baja resolución. Para shaders reales, evaluar un paso WebGL de iluminación con alternativa Canvas 2D. No hay medición de rendimiento de estas propuestas.
4. Comprobar la lectura a la escala de cámara habitual en suelo claro y oscuro, con hordas y con los tres poderes activos. Reducir niebla y reflejos antes de sacrificar la silueta de un enemigo o la señal de ataque.
5. Integrar la dirección elegida directamente en la expedición. Comparar el mismo encuadre con los ajustes de 16 y 32 px existentes antes de sustituir recursos aprobados.
