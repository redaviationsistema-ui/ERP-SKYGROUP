# Luxury Midnight Dark Mode

El modo anterior compartía superficies oscuras genéricas entre fondos, campos y tarjetas. Ahora el tema efectivo de `html` distingue fondo medianoche `#050D19`, navegación marino `#08182C`, tarjetas acero `#10243A`, superficie secundaria `#132C45` y campos `#091827`. El texto principal usa `#F8FAFC`, el secundario usa plata `#CBD5E1` y los acentos usan dorado `#C9A45C`. Los botones de acción conservan fondo blanco, texto marino `#0A2342` y borde dorado. Los estados de peligro, advertencia y éxito conservan su semántica.

`temas.css` define la paleta y `luxury-midnight.css` adapta la presentación compartida y los tokens de PrimeVue Aura, incluidos los overlays teletransportados. `EncabezadoPagina` aporta el detalle aeronáutico opcional. Los indicadores del CRM reutilizan los iconos Lucide y los gráficos conservan Chart.js, sus tablas accesibles y sus datos. Las transiciones siguen el sistema de movimiento existente. Claro y Automático siguen gestionados por el almacén de preferencias.

## Evidencia

La matriz registra 103 rutas nombradas sin redirección. En 103 se observó el destino en Oscuro. «Heredado» indica integración por el tema global. «Compartido» indica que la vista usa el layout y las transiciones comunes. El recorrido estático comprueba navegación y renderizado del contenedor, mientras que los escenarios específicos comprueban controles, interacciones y cambios de apariencia. Las rutas parametrizadas se abrieron con datos de demostración existentes. Las filas con estado «Implementada» reflejan una comprobación de navegación en Oscuro y mantienen pendiente la validación individual de todos los modos, tamaños e interacciones. Las pantallas de módulos en desarrollo conservan su contenido actual.

El desplazamiento vertical del CRM pertenece a `#contenido-principal`. En Playwright se alcanzó el último gráfico en Claro y Oscuro en las siete resoluciones. La tabla recoge la medición adicional del recorrido en Oscuro.

| Resolución | Desplazamiento al último gráfico | Último gráfico visible | Sin desborde horizontal |
|---|---|---|---|
| 1920 × 1080 | 2163 px | Sí | Sí |
| 1440 × 900 | 2548 px | Sí | Sí |
| 1366 × 768 | 2915 px | Sí | Sí |
| 1024 × 768 | 4055 px | Sí | Sí |
| 768 × 1024 | 6670 px | Sí | Sí |
| 390 × 844 | 8009 px | Sí | Sí |
| 360 × 800 | 8182 px | Sí | Sí |

Capturas reales en `test-results/luxury-midnight/`. La imagen conceptual no estaba disponible como archivo adjunto. Se contrastaron las capturas de Claro y Oscuro con los requisitos escritos. Queda pendiente la comparación directa con la imagen conceptual.

Se aprobaron 672 pruebas unitarias y 196 pruebas Playwright en la última ejecución de cada escenario. ESLint, paridad de 1668 claves por idioma, build de producción y ambas comprobaciones del diff terminaron correctamente.

### Aviso de PrimeUI

- `[PrimeUI] PrimeUI license is not configured.`

La advertencia permanece visible. El proyecto no contiene una configuración de licencia válida para el recurso que emite el aviso. Su resolución queda pendiente de una licencia autorizada o de una sustitución autorizada del recurso.

### Incidencias del recorrido

El recorrido estático no registró incidencias.

## Matriz de cobertura

| Ruta | Vista | Modo oscuro | Modo claro | Automático | Scroll | Animaciones | Responsive | Pruebas | Estado |
|---|---|---|---|---|---|---|---|---|---|
| `/` | VistaInicio.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/:rutaNoEncontrada(.*)*` | VistaNoEncontrada.vue | Observado | Comprobado | Comprobado | Compartido | Compartidas | Compartido | Playwright y captura de apariencia | Validada |
| `/acceso-denegado` | VistaAccesoDenegado.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/activos` | VistaModuloPendiente.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/administracion` | VistaModuloPendiente.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/autenticacion/iniciar-sesion` | VistaInicioSesion | Observado | Comprobado | Comprobado | Compartido | Compartidas | Compartido | Playwright y captura de apariencia | Validada |
| `/autenticacion/recuperar-contrasena` | VistaRecuperarContrasena.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/autenticacion/restablecer-contrasena` | VistaRestablecerContrasena.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/autenticacion/seleccionar-empresa` | VistaSeleccionEmpresa.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/autenticacion/sesion-no-disponible` | VistaSesionNoDisponible.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/compras` | VistaModuloPendiente.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/configuracion` | VistaModuloPendiente.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm` | VistaCrm.vue | Observado | Comprobado | Heredado | Verificado hasta última gráfica | Compartidas | 7 resoluciones, ambos temas | Playwright y capturas | Validada |
| `/crm/actividades` | VistaActividades.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/actividades/:id` | VistaDetalleActividad.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/actividades/:id/editar` | VistaEditarActividad.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/actividades/nueva` | VistaCrearActividad.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/clientes` | VistaClientes.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/clientes/:id` | VistaDetalleCliente.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/clientes/:id/editar` | VistaEditarCliente.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/clientes/nuevo` | VistaCrearCliente.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/contactos` | VistaContactos.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/contactos/:id` | VistaDetalleContacto.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/contactos/:id/editar` | VistaEditarContacto.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/contactos/nuevo` | VistaCrearContacto.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/cotizaciones` | VistaCotizaciones.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/cotizaciones/:id` | VistaDetalleCotizacion.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/cotizaciones/:id/asignaciones` | VistaHistorialAsignacionesCotizacion.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/cotizaciones/:id/asignar` | VistaAsignarCotizacion.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/cotizaciones/:id/historial` | VistaHistorialCotizacion.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/cotizaciones/:id/llamadas` | VistaLlamadasCotizacion.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/cotizaciones/:id/partidas` | VistaPartidasCotizacion.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/cotizaciones/:id/reasignar` | VistaReasignarCotizacion.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/cotizaciones/:id/seguimientos` | VistaCompromisosCotizacion.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/cotizaciones/:id/tareas` | VistaCompromisosCotizacion.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/cotizaciones/:id/vincular` | VistaVincularCotizacion.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/cotizaciones/asignaciones` | VistaGestionAsignacionesCotizacion.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/cotizaciones/mis-cotizaciones` | VistaMisCotizaciones.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/empresas` | VistaEmpresas.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/empresas/:id` | VistaDetalleEmpresa.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/empresas/:id/editar` | VistaEditarEmpresa.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/empresas/nueva` | VistaCrearEmpresa.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/historial` | VistaHistorialComercial.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/historial/:id` | VistaDetalleEvento.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/historial/entidad/:tipo/:id` | VistaHistorialEntidad.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/lineas-negocio` | VistaLineasNegocio.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/lineas-negocio/:id` | VistaDetalleLineaNegocio.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/lineas-negocio/:id/editar` | VistaEditarLineaNegocio.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/lineas-negocio/nueva` | VistaCrearLineaNegocio.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/llamadas` | VistaLlamadas.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/llamadas/:id` | VistaDetalleLlamada.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/llamadas/:id/editar` | VistaEditarLlamada.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/llamadas/:id/registro` | VistaLlamadaActiva.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/llamadas/nueva` | VistaCrearLlamada.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/oportunidades` | VistaOportunidades.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/oportunidades/:id` | VistaDetalleOportunidad.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/oportunidades/:id/editar` | VistaEditarOportunidad.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/oportunidades/nueva` | VistaCrearOportunidad.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/pipeline` | VistaPipeline.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/prospectos` | VistaProspectos.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/prospectos/:id` | VistaDetalleProspecto.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/prospectos/:id/editar` | VistaEditarProspecto.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/prospectos/nuevo` | VistaCrearProspecto.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/reportes` | VistaReportesCrm.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/reportes/asignaciones` | VistaReporteAsignaciones.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/reportes/clientes` | VistaReporteClientes.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/reportes/conversion` | VistaReporteConversion.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/reportes/cotizaciones` | VistaReporteCotizaciones.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/reportes/ejecutivos` | VistaReporteEjecutivos.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/reportes/lineas-negocio` | VistaReporteLineasNegocio.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/reportes/llamadas` | VistaReporteLlamadas.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/reportes/oportunidades` | VistaReporteOportunidades.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/reportes/prospectos` | VistaReporteProspectos.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/reportes/seguimientos` | VistaReporteSeguimientos.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/reportes/solicitudes-comerciales` | VistaReporteSolicitudesComerciales.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/reportes/tareas` | VistaReporteTareas.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/seguimientos` | VistaSeguimientos.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/seguimientos/:id` | VistaDetalleSeguimiento.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/seguimientos/:id/editar` | VistaEditarSeguimiento.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/seguimientos/agenda` | VistaAgendaComercial.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/seguimientos/nuevo` | VistaCrearSeguimiento.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/solicitudes-comerciales` | VistaSolicitudesComerciales.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/solicitudes-comerciales/:id` | VistaDetalleSolicitudComercial.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/solicitudes-comerciales/:id/editar` | VistaEditarSolicitudComercial.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/solicitudes-comerciales/nueva` | VistaCrearSolicitudComercial.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/solicitudes-web` | VistaSolicitudesWeb.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/tareas` | VistaTareas.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/tareas/:id` | VistaDetalleTarea.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/tareas/:id/editar` | VistaEditarTarea.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/tareas/asignaciones` | VistaAsignacionesComerciales.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/tareas/mis-tareas` | VistaMisTareas.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/crm/tareas/nueva` | VistaCrearTarea.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/documentacion` | VistaModuloPendiente.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/facturacion` | VistaModuloPendiente.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/finanzas` | VistaModuloPendiente.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/inventario` | VistaModuloPendiente.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/mi-cuenta` | VistaMiCuenta.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/panel` | VistaPanel | Observado | Comprobado | Comprobado | Compartido | Compartidas | Compartido | Playwright y captura de apariencia | Validada |
| `/plataforma` | VistaModuloPendiente.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/proyectos` | VistaModuloPendiente.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/recursos-humanos` | VistaModuloPendiente.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/reportes` | VistaModuloPendiente.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
| `/ventas` | VistaModuloPendiente.vue | Observado | Heredado | Heredado | Compartido | Compartidas | Compartido | Navegación en oscuro a 1440 × 900 | Implementada |
