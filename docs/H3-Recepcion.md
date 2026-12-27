# Recepción liminal · M01

Sobre 4238dcc1 (7f8b31722c). Solo distrito inicial de la variante 1. Mantener entrada, cámara, HUD, combate, duración y seis candidatos de cofre. Mover un candidato al ramal norte, sin garantizar su aparición. Conservar salida este, rodeo por norte y servicio al sur del mostrador. Usar huellas del atlas escaladas junto a sus piezas, iluminación local, reflejos cortados al suelo húmedo, niebla del sistema vigente y partículas de fase independiente.

Orden de validación: probar primero geometría y terminal, integrar piezas y superficies, verificar lectura en dos encuadres, regresión de rutas y render offline. Sin despliegue.

## Resultado

Build local 905bee4aac. 58 pruebas correctas. En 16 semillas, paso directo, norte y servicio a radios 12, 18 y 30. Terminal determinada con WeaponTerminal.reset, fuera de niebla. M02–M04 idénticos en la comparación serializada. En M01 persisten entrada, anclajes estratégicos, jefe, salida y salas 2–8. En el ensayo de 80 perseguidores frente al mostrador, 79 avanzaron más de 50 unidades en 20 pasos y los 80 quedaron fuera de sólidos.

Los PNG de h3-qa son renders offline del código mediante un adaptador Canvas a SVG y Sharp. Usan suelo, mobiliario, muros, luces, niebla, polvo, cámara y sprite de referencia. No reproducen la composición completa de pantalla, los controles, la interfaz, el WebGL ni el combate. Quedan pendientes Safari y rendimiento físico.
