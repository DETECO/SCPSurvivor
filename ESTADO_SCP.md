# SCP Survivor · Desarrollo del juego principal

**23 de diciembre de 2026 · Operación Umbral**

Usar este archivo para retomar el trabajo en cualquier área. El [historial de entregas](docs/gestion/REGISTRO_IMPLEMENTACION.md) y el [roadmap](RoadmapSCP.md) conservan las decisiones de sus fechas. Para el estado del ejecutable, verificar el código y las pruebas de este corte.

## Una sola expedición

En Windows, abrir [Jugar.cmd](Jugar.cmd) desde la carpeta del repositorio con Node.js instalado. El lanzador sirve el juego local en 127.0.0.1 y abre el navegador. Cerrar la consola al terminar. Para jugar, elegir soldado y arma en el menú y pulsar **Iniciar expedición**.

El primer ciclo comienza en el Complejo Liminal. Después se recorren una vez la Dársena de Transferencia, el Invernadero de Contención y el Archivo de Cuarentena en orden variable. El Custodio aparece a los cuatro minutos. La puerta permite cruzar a partir de los cinco minutos, tras vencer al jefe y resolver los premios. Las grietas son encuentros dentro de la misma expedición. La guía del menú explica el recorrido sin lanzar partidas aparte.

| Versión | Qué incluye | Dónde está |
|---|---|---|
| [6d203eb](https://github.com/DETECO/SCPSurvivor/commit/6d203eb4f111a8c5f2dc40cbbbf60f4077115306) | Base con doce armas, armería y Gacha de ensayo | Punto de partida del corte. [Entrada pública](https://deteco.github.io/SCPSurvivor/) |
| 9f0a9a5 | Cuatro escenarios P1 revisados y agua interactiva en M02 | Integrado en la expedición |
| a6d6dd1 | HUD con retrato, anillos, munición, recarga y poderes | Integrado en la partida |
| 9e32dac | Lanzador, menú de expedición, guía y compatibilidad con marcadores antiguos | Entrada principal |
| Umbral | Niebla táctica y partículas de los cuatro mapas y de las doce armas | Integrado en la partida. Ajustes de balance pendientes |

## Revisión visual del 23 de diciembre

En el corte anterior, el arranque sustituía el texto de «Iniciar expedición» por «Probar cuatro mapas P1». El botón queda a cargo del menú. La [portada de escritorio](docs/gestion/evidencias/umbral-02/menu-1440.png) y la [portada móvil](docs/gestion/evidencias/umbral-02/menu-390.png) muestran el operador equipado. Los retratos también aparecen en el indicador de vida.

La [entrada en M01](docs/gestion/evidencias/umbral-02/m01-1440.png) y la [vista móvil](docs/gestion/evidencias/umbral-02/m01-390.png) muestran el suelo, las sombras, la luz direccional y el ambiente desde el comienzo. Las capturas se hicieron sobre la compilación local con el recorrido normal. La hora de inicio del apagón progresivo sigue a los dos minutos. La luz ambiental se calcula con un shader WebGL de baja resolución o en Canvas 2D si WebGL no está disponible. El modo de 16 px usa Canvas 2D.

## Umbral en la partida

Al entrar en un banco de [niebla](js/world/scene-fog.js), el radar pasa de 900 a 300 unidades para enemigos comunes. Los perseguidores comunes que atraviesan la niebla pierden un 30 % de velocidad. Se puede rodear el banco y atraerlos hacia él sin perder alcance. El HUD marca cuándo se activa la reducción de radar. Los ataques siguen avisando y los biológicos, élites y jefes conservan su velocidad. [Captura de la Dársena](docs/gestion/evidencias/umbral/niebla-m02-390.png).

En detalle alto, los seis [operadores](js/ui/operadores-umbral.js) combinan torso, casco y piernas de 48 px con los brazos, manos, armas y caídas del montaje previo. [El Rezagado y El Farol Ciego](docs/areas/ENTIDADES_UMBRAL.md) son conceptos de diseño. El [análisis de la expedición](docs/areas/ESTRUCTURA_ROGUELIKE.md) describe los encuentros activos y el riesgo de repetición.

## Linterna y movimiento

El haz usa la lente del arma principal desde el inicio y durante el apagón. Cada modelo tiene un soporte ajustado al agarre. En equipo doble se emite un solo haz. [Captura de M01](docs/gestion/evidencias/combate-umbral/m01-luz.png) y [montajes](docs/gestion/evidencias/combate-umbral/montajes-luz.png).

Los diez comunes usan ciclos de movimiento por distancia y caída en etapas con las poses existentes. Faltan secuencias independientes dibujadas. En Chromium se comprobaron cuatro sectores en ambas resoluciones y 224 montajes. Pasaron 20 pruebas específicas. La batería completa de 368 corresponde al corte anterior. En tres simulaciones con Guardia inmóvil y disparo automático la supervivencia fue de 19 a 21 segundos. Falta evaluar esquivas, rutas y progresión antes de ajustar dificultad.

## Trabajo por área

### Combate — corrección de proporciones y enemigos comunes (23 de diciembre)

Se ajustó el montaje individual de las doce armas equipables y del apoyo: la pistola AF01 ocupa aproximadamente un tercio de la altura del operador vista de lado. Las armas largas y pesadas conservan una silueta mayor. El agarre, la mano de apoyo, la boca de fuego y las partículas comparten la nueva escala. El arte de armería y Gacha se conserva.

Los diez monstruos aprobados en EST-MON-NOR-001 se incorporan a las oleadas ordinarias de la expedición, junto con el perseguidor y el biológico anteriores. Cada mapa tiene cuatro nuevos modelos propios en rotación. Los cuatro aparecen al completar las primeras siete apariciones ordinarias, si hay espacio para generarlas. Cada uno tiene aviso y ataque diferenciado. El jefe, las grietas, la presión y la salida conservan sus reglas.

| Mapa | Nuevos comunes de la rotación |
|---|---|
| M01 Complejo Liminal | Rastrero de Moqueta, Marco Ciego, Señalero Torcido, Ascensor Sin Puertas |
| M02 Dársena | Caja de Carga, Válvula Respirante, Polilla de Tubo, Señalero Torcido |
| M03 Invernadero | Polilla de Tubo, Babosa de Cobre, Válvula Respirante, Rastrero de Moqueta |
| M04 Archivo | Archivista de Grapas, Casillero Cazador, Marco Ciego, Ascensor Sin Puertas |

Las hojas de ataque aprobadas tienen cinco poses por dirección en 16 y 32 px. El desplazamiento y la caída se representan con transformaciones de esas poses mientras se completan sus animaciones específicas. El balance de las nuevas amenazas y la fidelidad en teléfono físico requieren revisión de juego.

Evidencia: [M01 en móvil](docs/gestion/evidencias/combate-umbral/m01-390.png), [M02 en móvil](docs/gestion/evidencias/combate-umbral/m02-390.png), [montajes de 32 px](docs/gestion/evidencias/combate-umbral/montajes-32.png).

Pruebas: [montajes en ocho direcciones](tests/carried-weapon-browser.py), [apariciones reales en la expedición](tests/monstruos-umbral-browser.py). Las pruebas de navegador usan Chromium sin ventana, reloj adelantado, invulnerabilidad temporal y derrotas de jefe simuladas para comprobar ambos modos y los cuatro sectores. Se prueban 112 montajes por resolución (incluido doble equipo y apoyo).

| Área | Base verificable | Siguiente entrega |
|---|---|---|
| ESTRUCTURA | [Reglas](docs/ESTRUCTURA_REGLAS_APROBADAS.md) y [combate](js/systems/field-combat.js) | Mantener la partida infinita, dos armas simultáneas y hasta tres poderes. Conciliar las escalas de rareza de armería y Gacha antes de cruzar premios. |
| PROGRAMACIÓN | [Entrada](js/core/expedition-entry.js), [expedición](js/systems/expedition.js) y [prueba de continuidad](tests/expedition-entry-browser.py) | Integrar cada cambio en este mismo juego. Conservar el progreso al cruzar puertas y volver de grietas. Verificar el arte en teléfono antes de cerrar fidelidad. |
| MENÚS | [HUD](js/ui/corner-hud.js) y [armería](js/ui/armory-014.js) | Comparar con Anillos Operativos MEN-008-C. Reducir la ocupación de los avisos en horizontal pequeño y comprobar lectores de pantalla. |
| PERSONAJES | [Montaje](js/ui/personajes-art.js) y [variantes de apoyo](js/data/companion-characters.js) | Terminar brazos, manos y caídas según [Umbral](docs/areas/PERSONAJES_20261222.md). Revisar después enemigos, anomalías y jefes. |
| NIVELES | [Escenarios](js/world/scene-p1-maps.js), [agua](js/world/scene-darsena-water.js) y [rutas](tests/mapas-p1-semillas-20261028.test.js) | Evaluar cruces con niebla y atajos en las salas existentes. Probar reflejos y vegetación móvil en M03. Comprobar línea de visión y rutas de hordas. |
| ARMAS | [Doce perfiles y F24](js/data/playable-arsenal.js) y [efectos por arma](docs/areas/ARMAS_UMBRAL.md) | Validar proporciones en móvil y ajustar retroceso. F24 sigue bloqueada por sala y pose sin verificar. |
| GACHA | [Simulación en memoria](js/systems/gacha-trial.js) | Usar la silueta del arma en la cápsula y su resultado. Mantener premios ficticios hasta acordar las rarezas. |
| SONIDO | [Pauta](docs/PAUTA_SONIDO.md) y [motor](js/core/audio.js) | Coordinar disparo, emisor, pulso y goteo con los efectos visuales. Revisar las tres opciones de pulsación de Gacha. |
| ICONO APP | [Diseño 3 aprobado](docs/areas/ICONO_APP.md) y [manifiesto](manifest.webmanifest) | Mantener el icono y comprobar que el acceso instalado abre la misma expedición en móvil. |

## Orden de la siguiente integración

1. **Personajes y compañeros.** Validar las siluetas de los seis operadores en un teléfono físico. Revisar el agarre de armas pesadas y el retroceso.
2. **Armas y entorno.** Validar las proporciones y los efectos en combate en el corredor de M02. Evaluar el coste de perder alcance de radar frente a la ventaja de frenar la persecución.
3. **Interfaz y recompensas.** Compartir identidad visual entre combate, HUD, armería y Gacha. Las [ultimates](docs/PRUEBA_ULTIMATES_V2.md) siguen como trabajo separado de los cinco poderes de grieta.
4. **Verificación y entrega.** Repetir pruebas con hordas, giros y teléfono físico. Registrar por separado la publicación y la aceptación de Iván. Cuentas, guardado en servidor y pagos permanecen fuera de este corte.

## Evidencia reproducible

- Compilación de 145 scripts. Se ejecutaron 368 pruebas Node del juego, todas correctas. Se excluyeron las suites de cuentas P05 y del inventario histórico P06.
- [Prueba de inicio](tests/umbral-inicio-browser.py) en Chromium sobre la compilación local. Comprueba el título, el botón, el retrato y el primer mapa en escritorio y móvil, incluyendo un inicio con WebGL desactivado.
- Pruebas de [niebla](tests/scene-fog.test.js) y [efectos de armas](tests/weapon-particles.test.js). En Chromium se desplazó al jugador al centro de un banco para verificar el HUD y capturar la escena.
- [Prueba de HUD](tests/hud-008-browser.py) en Chromium con 16 y 32 px, cuatro mapas, doce armas, dos personajes, pausa, habilidad, recarga y tres poderes. Tamaños móviles de 320 × 568, 375 × 667, 390 × 844 y 430 × 932 y sus giros, más escritorio de 1280 × 720. La prueba prepara equipo y poderes para aislar el diseño.
- Capturas de la integración del HUD en [M01](docs/gestion/evidencias/hud-008/m01-1280.png), [M02 vertical](docs/gestion/evidencias/hud-008/equipo-390.png), [M02 horizontal](docs/gestion/evidencias/hud-008/giro-932.png), [M03 horizontal pequeño](docs/gestion/evidencias/hud-008/giro-568.png) y [M04](docs/gestion/evidencias/hud-008/m04-375.png).
- La prueba de continuidad recorrió M01 → M03 → M04 → M02 en una sola carga local. Adelantó el reloj y simuló la derrota de cada jefe. Pasó por el código real de puerta y premios, verificó la identidad del jugador y su primera arma. El marcador antiguo se comprobó contra archivos locales simulando el origen público. El balance y el rendimiento en iPhone siguen pendientes.
- Para reproducir, ejecutar desde la raíz con las dependencias de desarrollo instaladas y Python con Playwright y Chromium.

```powershell
node tools/build.js --local --check
$pruebas = Get-ChildItem tests -Filter '*.test.js' | Where-Object Name -NotMatch '^p0[56]-' | ForEach-Object FullName
node --test $pruebas
python tests/expedition-entry-browser.py
python tests/umbral-inicio-browser.py
python tests/hud-008-browser.py
```

## Carpeta de trabajo

La copia de desarrollo actual está en `work/juego-principal` dentro del proyecto SCP. Editar las fuentes de `js/`, `css/`, `assets/` y `dev.html`. Regenerar `index.html` y `js/app.min.js` juntos. Registrar las pruebas en `tests/` y los acuerdos en `docs/`.

La carpeta documental SCP-SURVIVOR, las copias de migración, las propuestas, los pilotos antiguos, los ZIP y las fuentes sincronizadas quedan como consulta. Los parámetros de pruebas automatizadas se reservan al entorno local. Al cerrar un cambio, actualizar aquí la entrega, la evidencia y el siguiente responsable.
