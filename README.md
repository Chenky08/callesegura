# CalleSegura

Landing page responsive del proyecto **CalleSegura**, del curso HCI for UX Design (1ASI0784, UPC, ciclo 2026-20, NRC 15414).

CalleSegura permite que estudiantes, docentes y personal operativo del campus UPC Monterrico consulten y reporten peligros en las calles cercanas: cierres u obras, tramos con poca iluminación, veredas dañadas, cruces sin semáforo, ciclovías obstruidas y vehículos mal estacionados. El personal de seguridad verifica, deriva y cierra esas incidencias desde un panel operativo.

**Versión publicada:** https://chenky08.github.io/callesegura/

**Repositorio:** https://github.com/Chenky08/callesegura

## Cómo se usa

Es una sola página en HTML, CSS y JavaScript sin dependencias de compilación. Se puede abrir con cualquier servidor estático, por ejemplo:

```bash
python -m http.server 8000
```

y luego visitar `http://localhost:8000`.

El mapa usa [Leaflet 1.9.4](https://leafletjs.com/) con teselas de OpenStreetMap. Como no hay servidor, los reportes, las confirmaciones y los cambios de estado se guardan en el navegador (`localStorage`). El enlace «Restablecer datos de demostración» del pie de página vuelve al estado inicial.

Para ver el modo del personal operativo, usa el botón **Personal operativo** de la cabecera.

## Estructura

```
index.html          Página única con todas las secciones (navegación por anclas)
css/estilos.css     Guía de estilos del capítulo IV, mobile first (375, 768, 1024 y 1440 px)
js/datos.js         Incidencias, referencias y capas de demostración (coordenadas de OpenStreetMap)
js/estado.js        Estado guardado en localStorage y utilidades
js/mapa.js          Mapa de peligros, filtros, capas y lista
js/reporte.js       Formulario de reporte, validación y aviso de duplicados
js/rutas-geo.js     Geometría de las rutas a pie
js/rutas.js         Comparación de rutas
js/panel.js         Panel operativo, gestión de incidencias y relevo de turno
js/app.js           Navegación, inicio, detalle de incidencia y mis reportes
img/                Ícono del sitio
pruebas/            Pruebas de aceptación, auditoría de accesibilidad y sus resultados
```

## Historias de usuario implementadas (30 HU core)

| Sección | Historias de usuario |
|---|---|
| Inicio | HU-01 Conocer el propósito · HU-02 Resumen de incidencias activas |
| Mapa de peligros | HU-06 Mapa con incidencias vigentes · HU-07 Filtrar por tipo · HU-08 Filtrar por estado y antigüedad · HU-09 Ver como lista · HU-11 Cruces con semáforo y ciclovías · HU-12 Tramos con poca iluminación |
| Detalle de incidencia | HU-13 Ver el detalle · HU-14 Estado y línea de tiempo · HU-15 Confirmar que sigue ahí · HU-16 Indicar que ya no está |
| Reportar un peligro | HU-17 Ubicación · HU-18 Tipo · HU-19 Fotografía · HU-20 Severidad y personas afectadas · HU-22 Aviso de posible duplicado · HU-23 Mensajes de validación · HU-24 Confirmación con código |
| Rutas | HU-25 Comparar dos rutas · HU-26 Por qué una ruta tiene más riesgo |
| Mis reportes | HU-33 Ver mis reportes y su estado · HU-34 Aviso cuando se resuelve |
| Panel operativo | HU-36 Bandeja de incidencias · HU-37 Ordenar por severidad y recurrencia |
| Gestión | HU-41 Verificar · HU-43 Derivar a un responsable · HU-44 Actualizar estado con nota · HU-45 Cerrar y notificar |
| Relevo de turno | HU-46 Reportes activos al iniciar turno |

También quedaron implementadas, fuera del conteo de las 30 HU core, la búsqueda de calles (HU-10), la descripción breve del reporte (HU-21) y la nota de relevo (HU-47).

## Historias pendientes

El Product Backlog del TB1 tiene 48 historias priorizadas con MoSCoW (172 Story Points). La landing implementa 33: las 26 *Must have*, que completan el ciclo del aviso (consultar, reportar, confirmar, gestionar, cerrar y relevar el turno), y 7 *Should have* (HU-08, HU-10, HU-16, HU-21, HU-25, HU-26 y HU-47). Las 15 restantes (55 SP) quedan para una versión posterior:

| Prioridad | ID | Historia | Épica | SP |
|---|---|---|---|---|
| Should have | HU-03 | Registrarme con mi correo institucional | EP01 Descubrimiento y acceso | 3 |
| Should have | HU-04 | Iniciar sesión | EP01 Descubrimiento y acceso | 2 |
| Should have | HU-27 | Ver el tiempo adicional del desvío | EP05 Rutas y desvíos | 3 |
| Should have | HU-29 | Activar alertas de mi zona | EP06 Alertas | 5 |
| Should have | HU-30 | Elegir el horario de las alertas | EP06 Alertas | 3 |
| Should have | HU-32 | Revisar mis alertas recientes | EP06 Alertas | 3 |
| Should have | HU-38 | Ver los puntos críticos | EP08 Panel operativo | 8 |
| Should have | HU-39 | Consultar el historial de un punto | EP08 Panel operativo | 5 |
| Should have | HU-42 | Unir reportes duplicados | EP09 Gestión de incidencias | 5 |
| Could have | HU-05 | Guardar mi ruta y horario habituales | EP01 Descubrimiento y acceso | 3 |
| Could have | HU-28 | Preferir ciclovías en la ruta | EP05 Rutas y desvíos | 5 |
| Could have | HU-31 | Elegir la severidad mínima de las alertas | EP06 Alertas | 2 |
| Could have | HU-35 | Añadir información a un reporte pendiente | EP07 Seguimiento de mis reportes | 3 |
| Could have | HU-40 | Ver los indicadores del turno | EP08 Panel operativo | 3 |
| Could have | HU-48 | Consultar cómo reportar de forma segura | EP11 Ayuda | 2 |

Las cuentas de usuario (HU-03, HU-04) y las alertas (HU-29 a HU-32) necesitan un servidor; la versión actual guarda los datos solo en el navegador. El resto amplía funciones que ya existen y no es necesario para probar el ciclo del aviso.

## Mejoras después de la validación

La validación con usuarios y la evaluación heurística mostraron dos problemas de prioridad alta, que se corrigieron en el commit 07006ad:

- El inicio muestra la tarjeta «Tus reportes», con el último reporte del dispositivo, su estado y un aviso si alguno se resolvió (tarea T5 y problema EH-01).
- El detalle de una incidencia derivada explica qué significa «Derivado» y a qué entidad se envió el caso. En la gestión, la opción se llama «Derivado (enviar a la entidad responsable)» (tarea O3 y problema EH-03).

## Accesibilidad

- Contraste AA en textos (≥ 4,5:1) y componentes (≥ 3:1), según la guía de estilos.
- La severidad se distingue por forma (triángulo, rombo, círculo) además del color.
- Enlace para saltar al contenido, estructura semántica con encabezados y regiones, y foco visible.
- Todos los campos tienen etiqueta. Los errores se anuncian con un resumen enlazado y mensajes junto a cada campo.
- Avisos en una región `aria-live`. La ubicación del reporte también se puede elegir con una lista, sin usar el mapa.
- Áreas táctiles de 48 px en móvil y 44 px en escritorio. Se respeta `prefers-reduced-motion`.
- Revisado con axe-core 4.10 (WCAG 2.2 AA).

## Equipo

| Integrante | Código | Rol |
|---|---|---|
| Lescano Luna, Jharinara Stefany | U202427114 | Líder del proyecto |
| Sotelo Armas, Diana Alejandra | U20251H587 | UX Researcher |
| García Sánchez, Daniel Miguel | U202511151 | Analista de producto |
| Astudillo Oliva, Matheo Fabian Anthony | U202517618 | Diseñador UX/UI |
| Silva Palomino, Jose Giomar | U20251B345 | Diseñador de interacción |
| Fabian Villegas, Luis Miguel | U20251E028 | QA y usabilidad |

Los datos de incidencias son ficticios y solo sirven para la demostración. Mapa © colaboradores de OpenStreetMap.

## Contribuciones

Cada integrante describe aquí su aporte al proyecto.

- Jharinara Lescano: Lideré el proyecto: coordiné al equipo y el reparto de tareas entre los seis integrantes, di seguimiento a los entregables del curso y revisé que la landing, el Product Backlog y la documentación se mantuvieran coherentes entre sí antes de cada entrega.
- Diana Sotelo: Organicé la investigación de usuarios, la segmentación y el análisis de hallazgos e insights que dieron origen a las historias de usuario. Validé que los flujos de reporte, confirmación comunitaria y consulta de rutas en la landing respondieran a las necesidades reales identificadas en las entrevistas y pruebas con usuarios.
- Daniel García: Analicé los requerimientos a partir de los hallazgos de las entrevistas y participé en la redacción de las historias de usuario con sus criterios de aceptación y escenarios Gherkin. Prioricé el Product Backlog y ayudé a seleccionar las 30 HU núcleo de la landing a partir del ciclo del aviso (consultar, reportar, confirmar, gestionar y cerrar una incidencia). Mantuve la trazabilidad entre oportunidades, historias de usuario y pantallas, y verifiqué que cada sección de la landing correspondiera a las HU de la tabla de este README.
- Matheo Astudillo: estructura HTML y estilos responsive según la guía de estilos, detalle de incidencia (HU-13 a HU-16) y modo del personal operativo (HU-36 a HU-46). Publiqué la landing en GitHub Pages, apliqué las correcciones de las pruebas de aceptación y las mejoras de la validación, y participé en la evaluación heurística.
- Jose Silva: Estructuré la lógica modular en JavaScript (gestión de estado, manipulación del DOM, flujos de interacción y validaciones), analicé los requisitos funcionales/Gherkin y ejecuté pruebas automatizadas de aceptación y accesibilidad para verificar el cumplimiento de las especificaciones.  
- Luis Fabian: Me encargué de la calidad y usabilidad de la landing. Ejecuté las rondas de pruebas de aceptación (60 casos, dos por cada HU) en escritorio y celular, revisé la accesibilidad con axe-core y coordiné la evaluación heurística con las diez heurísticas de Nielsen, registrando los problemas encontrados y su severidad para corregirlos.

## Pruebas

La carpeta `pruebas/` contiene las pruebas de aceptación y la auditoría de accesibilidad que se ejecutaron sobre la versión publicada:

- `pruebas_aceptacion.mjs`: 60 casos (PA-01 a PA-60), dos por cada una de las 30 HU núcleo, derivados de sus escenarios Gherkin. Cada caso se ejecuta en escritorio (1440 px) y en móvil (375 px) con Microsoft Edge sin interfaz. Uso: `node pruebas/pruebas_aceptacion.mjs r2`.
- `auditoria_axe.mjs`: auditoría con axe-core 4.10 (WCAG 2.2 A y AA) de diez vistas en escritorio y móvil.
- `resultados_r1.json` a `resultados_r4.json`: resultados de la primera ronda (33 de 60 casos cumplen), de la segunda, después de las correcciones (60 de 60), de la tercera, después de las mejoras de la validación (60 de 60), y de la cuarta, después de las correcciones del commit f963ae5 (60 de 60).
- `axe_resultados.json`: resultado de la auditoría de accesibilidad.
- `foto_2mb.jpg` y `documento.pdf`: archivos de prueba para la carga de fotos.
### Cómo ejecutarlas

Los scripts no necesitan instalar paquetes, pero sí:

- Node.js 22 o superior, que ya incluye `fetch` y `WebSocket`.
- Windows con Microsoft Edge en `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`. Esa ruta está fija en ambos scripts; en otro sistema hay que cambiar la constante `EDGE`.
- Conexión a internet, porque la auditoría carga axe-core 4.10.2 desde cdnjs.

Por defecto prueban la versión publicada. Para probar otra dirección, por ejemplo un servidor local, define la variable `BASE` (en PowerShell: `$env:BASE="http://localhost:8000/"`). Cada ejecución de `pruebas_aceptacion.mjs` guarda las capturas en `pruebas/evidencias_<ronda>/`.
