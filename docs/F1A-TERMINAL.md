# F1A — Terminal de contención
Base publicada: 604b19902df0a00fe4f2b1db75b0e397350a8fb6 / árbol de5b4f3c46dc28d42a7773ef203bc8c1eda80fef / build fe39691063.
Candidato local: build 6220947a95. No publicación.
- Ajustes del lanzador Archivo: Gráficos, Sonido, Controles, Accesibilidad; acciones fijas y estado accesible.
- Guardar aplica y persiste en una sola escritura de scp-survivor.preferences.v1. Lectura compatible con las cuatro claves anteriores, sin borrarlas. Los controles clásicos conservan su UI y escriben a la nueva fuente.
- Cancelar y salir descartando revierten la preescucha. Restablecer modifica solo el borrador hasta guardar. Resolución se aplica con la recarga existente después del guardado satisfactorio; si el almacenamiento falla no recarga.
- Vista de Bastión/Sticker mediante el dibujado actual (muestra 32×32, no preview de resolución 16), joystick y mezcla. Sin modificar el rig de portada ni las mecánicas.
- 73/73 regresiones Node (incluye 10 pruebas F1A con adaptador DOM), 5/5 grupos Bastión. Repetición focal después de retoques: 10/10 y 2/2 ArchivoLive. Build 163 scripts. No se ejecutó navegador/servidor ni telemetría bloqueada. iPhone, orientación real, captura y 60 FPS pendientes.
