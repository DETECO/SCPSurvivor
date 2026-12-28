# F1 HOTFIX - Terminal responsive (local)
Base publicada: cf86d703208c5a0f50ec0c17c902d0aadc1c11da, bundle ff9ea47f97.
Ámbito: CSS de Ajustes exclusivamente; no cambios a JS, almacenamiento ni audio.
Causas: header genérico de HUD con posición/altura fija y pointer-events:none; límites de altura y scroll de paneles legados; safe-area duplicada.
Corrección: el main ya posee safe-area, el overlay se limita a su viewport; cadena flex con min-height:0, encabezado natural interactivo, título y Salir separados, estado en línea independiente, cuatro tabs y footer fuera de la única zona scrollable. 44px mínimos para botones. Estilos de fondo y transacción conservados. Versionado de CSS v6.
Pruebas: 15/15 funcionales F1A, inicio Archivo y navegación; 4/4 contratos de layout (incluye cálculo conservador para 390x844, 844x390 y 844x320, no ejecución visual de Safari). Build anterior regeneró index.html y mantiene bundle ff9ea47f97; últimos ajustes son CSS independiente, sin recompilar scripts. Los presupuestos de altura son estimaciones, no medidas DOM. Diagrama layout-budget.png, no captura.
Pendiente: validación visual/táctil en Safari/iPhone físico 13: entrar a Ajustes, rotar en las cuatro pestañas, desplazar cuerpo, Cancelar/Restablecer/Guardar/Salir y aviso de cambios; comprobar barras, safe areas y scroll. No se reintentaron procedimientos de preview/export bloqueados. No se midió FPS.
F2 permanece en su directorio aislado, sin aplicar. No publicar sin autorización.
