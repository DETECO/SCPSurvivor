# Entidades para Umbral

**Estado de ambas propuestas: pendientes de aprobación.** Ficha de diseño para programación y arte. Sin integración ni balance validados.

## Punto de partida

Las oleadas ordinarias de la [expedición](../../js/systems/expedition.js) incluyen doce especies comunes: los dos enemigos anteriores y los diez [monstruos Umbral](../../js/data/monstruos-umbral.js) aprobados. Cada mapa tiene cuatro diseños nuevos en rotación. Las [cinco anomalías de grieta](../../js/systems/rift-anomalies.js) conservan sus encuentros especiales.

Iván aprobó diez conceptos para las oleadas comunes según el acta EST-MON-NOR-001 del 28 de octubre, conservada en la carpeta documental SCP-SURVIVOR. Sus hojas de ataque de 16 y 32 px están integradas y los [comportamientos](../../js/systems/monstruos-umbral-ai.js) incluyen carga, vuelo rasante, barrido lateral, proyectil, pulso, doble golpe, cierre frontal, arco y empuje. Se reutilizan poses para la marcha y caída; faltan secuencias específicas completas. Ajustar frecuencia y dificultad con juego real. Los dos diseños siguientes se reservan para añadir decisiones que aún falten y no se han añadido al reparto jugable.

## Prioridad 1 — El Rezagado

**Pendiente.** Entidad normal especial de control de ruta. Reproduce con retraso un tramo del recorrido del jugador y obliga a decidir cuándo volver sobre los propios pasos.

- **Silueta** Un cuerpo vertical estrecho, como dos placas de porcelana desalineadas con un hueco entre ellas. Base ancha de un solo pie y una franja cian apagada en el interior. Contraste claro en borde superior y pie sobre suelo oscuro.
- **Movimiento** Desliza el pie con una pausa breve entre pasos. Se acerca por rutas transitables hasta una posición lateral visible y se detiene antes de actuar. No atraviesa muros ni aparece delante del jugador.
- **Conducta** Registrar posiciones transitables del jugador durante hasta 2 s. Tras una preparación de 1 s, fijar una sección reciente de hasta 120 unidades de recorrido y proyectarla en el suelo. Avisar durante 0,8 s y después hacer avanzar un eco por esa ruta durante 1,2 s. Solo el eco activo causa daño de contacto, una vez por paso. No persigue al jugador durante la reproducción. Recuperación de 3 s antes de repetir. Si falta recorrido válido, espera. Las cifras son iniciales y requieren ajuste.
- **Señales y contrajuego** La placa interior se abre, emite dos notas cortas y marca la ruta con puntos conectados y una flecha móvil. El eco tiene borde continuo durante su fase activa. Salir de la ruta, continuar hacia una bifurcación o esperar a que pase permite evitarlo. El sonido acompaña la señal visual. Una interrupción al recibir daño durante la preparación puede probarse si el balance lo necesita.
- **Implementación** Estados de acercamiento, preparación, aviso, reproducción y recuperación. Muestrear a intervalos fijos, limitar el historial y congelar la ruta al avisar. Recortar segmentos contra geometría actual y cancelar si dejan de ser transitables. Aplicar colisión al eco, con identificador por reproducción para evitar daño repetido. No crear entidades adicionales por cada punto.
- **En niebla** Mantener legibles el pie, la abertura, la ruta y la posición del eco. Atenuar partículas y reflejos sobre las marcas. Si el emisor queda fuera de vista, aplazar el ataque hasta que exista aviso visible suficiente. Nunca dibujar la ruta a través de paredes.

## Reserva — El Farol Ciego

**Pendiente.** Entidad especial de apoyo ambiental. Crea un área luminosa temporal que atrae a normales cercanos hacia un punto fijo y altera el flujo del laberinto.

- **Silueta** Arco ovalado de cerámica suspendido sobre una base compacta, con un núcleo oscuro y dos muescas ámbar. Altura moderada y borde discontinuo reconocible desde atrás.
- **Movimiento** Se desplaza despacio por el suelo entre activaciones. Se inmoviliza para emitir y luego recupera movilidad.
- **Conducta** Selecciona un punto libre cercano y accesible, muestra un círculo durante 1,2 s y lo ilumina durante 3 s. Los normales compatibles dentro de un radio limitado pueden dirigirse al punto por rutas válidas. No modifica jefes, compañeros ni objetivos. Una emisión a la vez y pausa inicial de 5 s. Sin daño propio del círculo.
- **Señales y contrajuego** Dos destellos, sonido grave y borde segmentado en el suelo indican dónde aparecerá el foco. El jugador puede rodear la zona, esperar o alejarse antes de que lleguen los normales. Interrumpir la preparación al neutralizar la entidad cancela la emisión. No desplazar enemigos instantáneamente.
- **En niebla** Mostrar borde y núcleo del foco sin blanquear la pantalla. Conservar siluetas de normales, salidas y avisos de ataques simultáneos. Si no hay ruta válida, no emitir.

## Reparto y comprobación

**Pendiente.** No se recomienda otro jugable ni otro apoyo por ahora. Guardia, Médico y variantes de compañeros ya cubren identidad y acompañamiento. Reutilizar sus voces y siluetas evita aumentar la carga de animación y diálogo. Revisar esta decisión si las pruebas muestran una función de equipo sin cubrir.

Entre estos dos conceptos nuevos, priorizar el Rezagado. Reservar el Farol para una prueba posterior si falta variación espacial. Comprobar en un pasillo, un cruce y un callejón sin salida, con niebla y varios normales. Verificar aviso desde ocho orientaciones, rutas cortadas por paredes, ausencia de daño doble y salida siempre practicable. Ajustar frecuencia antes de aumentar la cantidad simultánea.
