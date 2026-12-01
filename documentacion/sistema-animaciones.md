# Sistema de animaciones de Sky Group ERP

El sistema se integra en los componentes compartidos de Vue y en el CSS que carga la aplicación. La navegación anima la superficie principal al cambiar el registro de ruta en Vue Router. Los cambios de parámetros dentro de una misma vista conservan la instancia del componente. Pinia sigue resolviendo Claro, Oscuro y Automático. La animación de tema acompaña el cambio efectivo y omite la carga inicial.

## Tokens

`movimiento.css` contiene las duraciones 100, 150, 180, 220, 250, 280, 350, 500, 600, 700 y 1500 ms. Incluye las curvas estándar, de entrada, de salida y premium, desplazamientos de 4, 8 y 16 px, escala de presión 0.98, escala de entrada 0.96, inclinación máxima de 4°, escalonado de 40 ms y un máximo de 240 ms. Los colores se obtienen de los tokens de identidad y estados existentes.

## Incorporación en vistas

- `ContenedorAnimado` acepta `animacion`, `activo` y `etiqueta`. Emite `inicio`, `fin` y `cancelacion` para eventos nativos del elemento raíz. El contenido conserva la semántica HTML elegida.
- `GrupoAnimado` acepta `etiqueta` y `escalonado`. Se usa con claves estables. `data-indice-movimiento` permite escalonar grupos pequeños.
- `FilasAnimadas` usa un `tbody` con claves estables y la prop `activo`. Se aplica a tablas HTML propias cuya colección ya refleja la operación confirmada. Para DataTable se mantienen las filas que gestiona PrimeVue.
- `TarjetaBase` acepta `animacionEntrada`. `BotonBase` acepta `confirmado` y reutiliza `cargando`. El formulario solo activa una confirmación a partir de su estado confirmado.
- `ProgresoBase circular` admite un valor medible. La variante indeterminada conserva el componente de barra. `ValorIndicador animado` interpola decimales con enteros de precisión arbitraria y usa el formateador regional existente. Un valor inicial, ausente o con cambio de unidad monetaria se presenta directamente.
- `useMovimientoReducido` reacciona a la preferencia del navegador. `useMovimientoPagina` cancela la transición anterior al navegar o cambiar a movimiento reducido. `useContadorAnimado` cancela el cuadro anterior al cambiar de destino o desmontarse.
- Las directivas `v-inclinacion` y `v-ondulacion` eliminan sus listeners y cancelan el trabajo pendiente al desmontarse. La inclinación se reserva para presentaciones con ratón. La ondulación ignora botones deshabilitados y deja a PrimeVue actuar cuando hay Ripple nativo.

```vue
<ContenedorAnimado etiqueta="section" animacion="fade-in" :activo="disponible">
  <TarjetaBase :titulo="titulo" />
</ContenedorAnimado>
```

Usar entradas cortas y de baja distancia, y reservar la opacidad y las transformaciones para superficies concretas. Mantener las etiquetas, el foco y la confirmación funcional al desactivar movimiento. Evitar observadores o transiciones por fila en tablas de gran tamaño. En notificaciones con duración, el reloj de PrimeVue y la barra se pausan al pasar el puntero. Los errores quedan disponibles para revisión por defecto. Los gráficos conservan tablas accesibles y valores originales. Se comprueban las superficies reales mediante Playwright y los mecanismos de precisión mediante Vitest.

## Matriz del catálogo

Cada entrada hereda Claro, Oscuro y Automático de la superficie que la presenta. La columna de pruebas identifica el alcance de la comprobación. La interfaz se validó por flujos y no mediante una aserción individual para cada fotograma o efecto.

| N.º | Animación | Componente o mecanismo | Aplicación | Accesibilidad | Pruebas y estado |
|---:|---|---|---|---|---|
| 01 | Fade In | CSS y ContenedorAnimado | Superficies y contenido | Aparece de inmediato con reducción | Implementada |
| 02 | Slide Up | CSS | Panel e indicadores | Entrada estática con reducción | Playwright panel |
| 03 | Slide Left | ContenedorAnimado | Entrada opcional de superficie | Entrada estática con reducción | Recurso global |
| 04 | Scale In | ContenedorAnimado | Tarjetas destacadas bajo demanda | Entrada estática con reducción | Recurso global |
| 05 | Hover Elevation | AccesoRapido | Accesos interactivos | Ratón preciso y movimiento normal | Implementada |
| 06 | Gold Border Glow | AccesoRapido y BotonBase | Accesos y teclado | Mantiene contorno de foco | Implementada |
| 07 | Stagger | GrupoAnimado y cuadrícula | Accesos y KPI | Retraso cero con reducción | Playwright panel |
| 08 | 3D Tilt | Directiva inclinacion | Identidad de bienvenida | Solo ratón, límite de 4° | Implementada |
| 09 | Toast Slide In | Toast y CSS | Notificaciones del ERP | Mantiene anuncios y cierre | Suite retroalimentación |
| 10 | Progress Countdown | Toast | Mensajes temporales | Pausa con puntero y barra decorativa | Implementada |
| 11 | Success Check | Toast de éxito | Operaciones confirmadas | Icono decorativo y mensaje completo | Suite retroalimentación |
| 12 | Fade Out | Toast y ContenedorAnimado | Mensajes temporales | Salida inmediata con reducción | Implementada |
| 13 | Scale Modal | Dialog y CSS | Confirmaciones y formularios | Foco y Escape de la superficie | Suite interacciones |
| 14 | Error Highlight | CSS | Error de solicitud o campo | Mensaje legible en todo momento | Suite interacciones |
| 15 | Text Fade | CSS | Descripciones de cabecera | Texto completo | Implementada |
| 16 | Text Slide Up | CSS | Títulos | Texto completo | Playwright movimiento |
| 17 | Typewriter | ContenedorAnimado | Texto institucional de bienvenida | Mismo nodo, revelación visual | Implementada |
| 18 | Gold Underline | CSS | Bienvenida y panel | Trazo visible con reducción | Implementada |
| 19 | Metallic Shine | ContenedorAnimado | Texto institucional | Color de texto normal con reducción | Implementada |
| 20 | Text Reveal | ContenedorAnimado | Encabezados optativos | Texto disponible desde el inicio | Vitest del contenedor |
| 21 | Hover Lift | BotonBase | Acciones compartidas | Ratón preciso | Implementada |
| 22 | Golden Glow | BotonBase | Acciones con foco | Mantiene contorno de foco | Implementada |
| 23 | Press Scale | BotonBase | Presión de botón habilitado | Escala normal con reducción | Implementada |
| 24 | Arrow Motion | BotonBase | Acciones siguientes | Sin desplazamiento con reducción | Implementada |
| 25 | Gold Shimmer | BotonBase | Acciones primarias al recibir foco visible | Reflejo omitido con reducción | Implementada |
| 26 | Ripple Effect | Directiva ondulacion | Botones compartidos | Capa decorativa y cancelable | Implementada |
| 27 | Loading Button | BotonBase y PrimeVue | Operación en curso | Indicador y aria-busy | Suite interacciones |
| 28 | Success Morph | AccionesFormulario | Guardado confirmado | Mensaje traducido y confirmación estática | Suite CRUD |
| 29 | Floating Label | CampoBase | Campos con foco o valor compatible | Conserva etiqueta y relación con campo | Implementada |
| 30 | Focus Glow | CampoBase | Campo enfocado | Contorno visible | Implementada |
| 31 | Error Shake | CampoBase | Aparición de mensaje de error | Reducción y texto de error | Suite interacciones |
| 32 | Animated Switch | ToggleSwitch de PrimeVue | Interruptores existentes | Conserva estado y teclado | Implementada |
| 33 | Validación positiva | CampoBase | Validación nativa del campo | Mantiene mensaje y etiquetas | Implementada |
| 34 | Select Focus | CampoBase y PrimeVue | Selectores | Foco, apertura y teclas nativas | Suite interacciones |
| 35 | Sidebar Collapse | LayoutEmpresarial | Escritorio | Reduce duración sin perder estado | Playwright movimiento y layout |
| 36 | Accordion Transition | GrupoMenu | Grupos del menú | Inerte al cerrar y foco estable | Vitest y Playwright movimiento |
| 37 | Active Indicator | ElementoMenu y CSS | Ruta activa | Mantiene aria-current | Suite navegación |
| 38 | Page Transition | useMovimientoPagina | Registro de Vue Router | Cancelación y reducción dinámica | Playwright movimiento |
| 39 | Slide Drawer | Drawer y CSS | Menú móvil y paneles | Escape y ciclo de foco | Suite interacciones |
| 40 | Count Up | useContadorAnimado | KPI con valor previo comparable | Valor final disponible desde el inicio | Vitest de precisión |
| 41 | Bar Growth | GraficoBase y Chart.js | Barras con datos | Conserva valores y tabla | Suites panel y CRM |
| 42 | Circular Progress | ProgresoBase | Variante determinada optativa | Etiqueta y valor accesible | Recurso global |
| 43 | Line Drawing | GraficoBase | Revelación del lienzo de líneas | Series exactas y tabla accesible | Suite panel |
| 44 | Golden Spinner | CargandoBase | Cargas existentes | Estado accesible y trazo estático | Suite retroalimentación |
| 45 | Loading Dots | CSS | Actualizaciones compactas | Puntos decorativos y sin bucle con reducción | Recurso global |
| 46 | Skeleton Shimmer | EsqueletoBase | Cargas con forma conocida | Esqueleto estático con reducción | Suite retroalimentación |
| 47 | Table Skeleton | TablaDatos | Carga inicial de tablas | Respeta columnas y estado de carga | Suite CRUD |
| 48 | Progress Bar | ProgresoBase | Progreso existente | Valores reales y variante indeterminada | Suite CRUD |
| 49 | Aviation Pulse | Selección de empresa | Consulta real de empresas | Visual estático con reducción | Implementada |
| 50 | Row Hover | TablaDatos y CSS | DataTable | Solo cuando hay puntero | Suite CRUD |
| 51 | Row Selection | TablaDatos y CSS | Selección múltiple o individual | Conserva checkbox y selección | Suite CRUD |
| 52 | Row Insert | FilasAnimadas | Tablas HTML controladas | Claves estables y reducción | Recurso global |
| 53 | Row Remove | FilasAnimadas | Tablas HTML con mutación confirmada | No altera la fuente de datos | Recurso global |
| 54 | Row Expand | CSS | Detalle en tabla alternativa de gráficos | Conserva details y teclado | Adaptación al detalle existente |
| 55 | Theme Transition | Sincronización visual y CSS | Claro, Oscuro y Automático | Resolución inmediata con reducción | Vitest y Playwright apariencia |

## Matriz de rutas

El inventario proviene de los registros nombrados de Vue Router sin redirección. Cada ruta hereda la transición de la superficie principal. Las columnas de temas y reducción son comprobaciones transversales y no acreditan cada combinación individual en cada ruta. La navegación estática se recorrió en una sesión local. La matriz distingue la navegación observada de la integración heredada.

| Ruta | Vista o registro | Módulo | Acceso | Movimiento | Temas | Responsive y reducción | Estado |
|---|---|---|---|---|---|---|---|
| `/` | VistaInicio.vue | general | privada | Entrada de página | Compartido | Compartido | Integrada por el layout |
| `/:rutaNoEncontrada(.*)*` | VistaNoEncontrada.vue | general | publica | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/acceso-denegado` | VistaAccesoDenegado.vue | autenticacion | privada | Entrada de página | Compartido | Compartido | Integrada por el layout |
| `/activos` | VistaModuloPendiente.vue | activos | privada | Entrada de página | Compartido | Compartido | Módulo pendiente, navegación verificada |
| `/administracion` | VistaModuloPendiente.vue | administracion | privada | Entrada de página | Compartido | Compartido | Módulo pendiente, navegación verificada |
| `/autenticacion/iniciar-sesion` | VistaInicioSesion | autenticacion | publica | Entrada de página | Compartido | Compartido | Integrada por el layout |
| `/autenticacion/recuperar-contrasena` | VistaRecuperarContrasena.vue | autenticacion | publica | Entrada de página | Compartido | Compartido | Integrada por el layout |
| `/autenticacion/restablecer-contrasena` | VistaRestablecerContrasena.vue | autenticacion | publica | Entrada de página | Compartido | Compartido | Integrada por el layout |
| `/autenticacion/seleccionar-empresa` | VistaSeleccionEmpresa.vue | autenticacion | privada | Entrada de página | Compartido | Compartido | Integrada por el layout |
| `/autenticacion/sesion-no-disponible` | VistaSesionNoDisponible.vue | autenticacion | publica | Entrada de página | Compartido | Compartido | Integrada por el layout |
| `/compras` | VistaModuloPendiente.vue | compras | privada | Entrada de página | Compartido | Compartido | Módulo pendiente, navegación verificada |
| `/configuracion` | VistaModuloPendiente.vue | configuracion | privada | Entrada de página | Compartido | Compartido | Módulo pendiente, navegación verificada |
| `/crm` | VistaCrm.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/actividades` | VistaActividades.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/actividades/:id` | VistaDetalleActividad.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/actividades/:id/editar` | VistaEditarActividad.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/actividades/nueva` | VistaCrearActividad.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/clientes` | VistaClientes.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/clientes/:id` | VistaDetalleCliente.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/clientes/:id/editar` | VistaEditarCliente.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/clientes/nuevo` | VistaCrearCliente.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/contactos` | VistaContactos.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/contactos/:id` | VistaDetalleContacto.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/contactos/:id/editar` | VistaEditarContacto.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/contactos/nuevo` | VistaCrearContacto.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/cotizaciones` | VistaCotizaciones.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/cotizaciones/:id` | VistaDetalleCotizacion.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/cotizaciones/:id/asignaciones` | VistaHistorialAsignacionesCotizacion.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/cotizaciones/:id/asignar` | VistaAsignarCotizacion.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/cotizaciones/:id/historial` | VistaHistorialCotizacion.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/cotizaciones/:id/llamadas` | VistaLlamadasCotizacion.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/cotizaciones/:id/partidas` | VistaPartidasCotizacion.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/cotizaciones/:id/reasignar` | VistaReasignarCotizacion.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/cotizaciones/:id/seguimientos` | VistaCompromisosCotizacion.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/cotizaciones/:id/tareas` | VistaCompromisosCotizacion.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/cotizaciones/:id/vincular` | VistaVincularCotizacion.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/cotizaciones/asignaciones` | VistaGestionAsignacionesCotizacion.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/cotizaciones/mis-cotizaciones` | VistaMisCotizaciones.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/empresas` | VistaEmpresas.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/empresas/:id` | VistaDetalleEmpresa.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/empresas/:id/editar` | VistaEditarEmpresa.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/empresas/nueva` | VistaCrearEmpresa.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/historial` | VistaHistorialComercial.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/historial/:id` | VistaDetalleEvento.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/historial/entidad/:tipo/:id` | VistaHistorialEntidad.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/lineas-negocio` | VistaLineasNegocio.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/lineas-negocio/:id` | VistaDetalleLineaNegocio.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/lineas-negocio/:id/editar` | VistaEditarLineaNegocio.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/lineas-negocio/nueva` | VistaCrearLineaNegocio.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/llamadas` | VistaLlamadas.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/llamadas/:id` | VistaDetalleLlamada.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/llamadas/:id/editar` | VistaEditarLlamada.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/llamadas/:id/registro` | VistaLlamadaActiva.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/llamadas/nueva` | VistaCrearLlamada.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/oportunidades` | VistaOportunidades.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/oportunidades/:id` | VistaDetalleOportunidad.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/oportunidades/:id/editar` | VistaEditarOportunidad.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/oportunidades/nueva` | VistaCrearOportunidad.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/pipeline` | VistaPipeline.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/prospectos` | VistaProspectos.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/prospectos/:id` | VistaDetalleProspecto.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/prospectos/:id/editar` | VistaEditarProspecto.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/prospectos/nuevo` | VistaCrearProspecto.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/reportes` | VistaReportesCrm.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/reportes/asignaciones` | VistaReporteAsignaciones.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/reportes/clientes` | VistaReporteClientes.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/reportes/conversion` | VistaReporteConversion.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/reportes/cotizaciones` | VistaReporteCotizaciones.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/reportes/ejecutivos` | VistaReporteEjecutivos.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/reportes/lineas-negocio` | VistaReporteLineasNegocio.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/reportes/llamadas` | VistaReporteLlamadas.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/reportes/oportunidades` | VistaReporteOportunidades.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/reportes/prospectos` | VistaReporteProspectos.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/reportes/seguimientos` | VistaReporteSeguimientos.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/reportes/solicitudes-comerciales` | VistaReporteSolicitudesComerciales.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/reportes/tareas` | VistaReporteTareas.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/seguimientos` | VistaSeguimientos.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/seguimientos/:id` | VistaDetalleSeguimiento.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/seguimientos/:id/editar` | VistaEditarSeguimiento.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/seguimientos/agenda` | VistaAgendaComercial.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/seguimientos/nuevo` | VistaCrearSeguimiento.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/solicitudes-comerciales` | VistaSolicitudesComerciales.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/solicitudes-comerciales/:id` | VistaDetalleSolicitudComercial.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/solicitudes-comerciales/:id/editar` | VistaEditarSolicitudComercial.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/solicitudes-comerciales/nueva` | VistaCrearSolicitudComercial.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/solicitudes-web` | VistaSolicitudesWeb.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/tareas` | VistaTareas.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/tareas/:id` | VistaDetalleTarea.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/tareas/:id/editar` | VistaEditarTarea.vue | crm | privada | Entrada de página | Compartido | Compartido | Ruta con parámetros, cobertura por flujos |
| `/crm/tareas/asignaciones` | VistaAsignacionesComerciales.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/tareas/mis-tareas` | VistaMisTareas.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/crm/tareas/nueva` | VistaCrearTarea.vue | crm | privada | Entrada de página | Compartido | Compartido | Navegación local verificada |
| `/documentacion` | VistaModuloPendiente.vue | documentacion | privada | Entrada de página | Compartido | Compartido | Módulo pendiente, navegación verificada |
| `/facturacion` | VistaModuloPendiente.vue | facturacion | privada | Entrada de página | Compartido | Compartido | Módulo pendiente, navegación verificada |
| `/finanzas` | VistaModuloPendiente.vue | finanzas | privada | Entrada de página | Compartido | Compartido | Módulo pendiente, navegación verificada |
| `/inventario` | VistaModuloPendiente.vue | inventario | privada | Entrada de página | Compartido | Compartido | Módulo pendiente, navegación verificada |
| `/mi-cuenta` | VistaMiCuenta.vue | autenticacion | privada | Entrada de página | Compartido | Compartido | Integrada por el layout |
| `/panel` | VistaPanel | panel | privada | Entrada de página | Compartido | Compartido | Validada en la matriz visual |
| `/plataforma` | VistaModuloPendiente.vue | plataforma | privada | Entrada de página | Compartido | Compartido | Módulo pendiente, navegación verificada |
| `/proyectos` | VistaModuloPendiente.vue | proyectos | privada | Entrada de página | Compartido | Compartido | Módulo pendiente, navegación verificada |
| `/recursos-humanos` | VistaModuloPendiente.vue | recursos-humanos | privada | Entrada de página | Compartido | Compartido | Módulo pendiente, navegación verificada |
| `/reportes` | VistaModuloPendiente.vue | reportes | privada | Entrada de página | Compartido | Compartido | Módulo pendiente, navegación verificada |
| `/ventas` | VistaModuloPendiente.vue | ventas | privada | Entrada de página | Compartido | Compartido | Módulo pendiente, navegación verificada |

## Evidencia y rendimiento

En Chromium headless con Vite local se registró LCP de 432 ms, CLS de 0 y una tarea larga en el documento de entrada. El recorrido observó la superficie CRM a los 80 ms en la primera visita y a los 26 ms en la revisita. La vuelta al panel tardó 42 ms. La medición es de laboratorio, con una ejecución y sin limitación de red. El escenario anterior de CRM medía contenido más específico, así que los tiempos no constituyen una comparación controlada. Se verificaron siete resoluciones y los dos temas efectivos sin desbordamiento en el panel. La revisión estática recorrió 58 destinos con cero errores de aplicación y sin tráfico empresarial. La reproducción visual está en `test-results/movimiento`.

La medición de INP, memoria, estabilidad de fotogramas, tablas extensas y dispositivos físicos queda pendiente. PrimeVue 4.5.5 emite el aviso de licencia por falta de configuración. Hace falta una licencia válida para resolver ese aviso.

El JavaScript principal minificado pasó de 349 540 a 351 458 bytes. La diferencia es 1 918 bytes, cerca del 0.55 %. Se compararon las compilaciones normales antes y después de esta misión. La verificación táctil emulada probó el drawer y el acceso al CRM a 390 × 844 con movimiento reducido.

En las ejecuciones finales aprobaron 672 pruebas Vitest y 196 pruebas Playwright repartidas entre las suites general, seguridad, demostración, interacciones y retroalimentación. El verificador de idiomas aprobó 1668 claves por idioma. ESLint, las comprobaciones de diff y la compilación normal también aprobaron.
