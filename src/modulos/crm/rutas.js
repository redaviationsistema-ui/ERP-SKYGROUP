import { crearRutaModulo } from '@/rutas/crearRutaModulo'
import { moduloCrm } from './modulo'
import { SECCIONES_CRM } from './configuraciones/crm.configuracion'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { REPORTES_CRM } from './configuraciones/reportes-crm.configuracion'

function protegerEscrituraDemostracion() {
  const sesion = useAlmacenSesion()
  const habilitado = import.meta.env.DEV && !import.meta.env.PROD
    && import.meta.env.VITE_MODO_DEMOSTRACION === 'true'
  return habilitado && sesion.modoDemostracionActivo
    && sesion.roles?.includes('Administrador de demostración')
    ? true : { name: 'acceso-denegado' }
}

const componentesVistas = Object.freeze({
  empresas: () => import('./vistas/empresas/VistaEmpresas.vue'),
  prospectos: () => import('./vistas/VistaProspectos.vue'),
  llamadas: () => import('./vistas/VistaLlamadas.vue'),
  oportunidades: () => import('./vistas/oportunidades/VistaOportunidades.vue'),
  pipeline: () => import('./vistas/VistaPipeline.vue'),
  seguimientos: () => import('./vistas/VistaSeguimientos.vue'),
  actividades: () => import('./vistas/VistaActividades.vue'),
  tareas: () => import('./vistas/VistaTareas.vue'),
  historial: () => import('./vistas/historial/VistaHistorialComercial.vue'),
  reportes: () => import('./vistas/VistaReportesCrm.vue'),
})

const componentesReportes = Object.freeze({
  clientes: () => import('./vistas/reportes/VistaReporteClientes.vue'),
  prospectos: () => import('./vistas/reportes/VistaReporteProspectos.vue'),
  oportunidades: () => import('./vistas/reportes/VistaReporteOportunidades.vue'),
  conversion: () => import('./vistas/reportes/VistaReporteConversion.vue'),
  llamadas: () => import('./vistas/reportes/VistaReporteLlamadas.vue'),
  seguimientos: () => import('./vistas/reportes/VistaReporteSeguimientos.vue'),
  tareas: () => import('./vistas/reportes/VistaReporteTareas.vue'),
  ejecutivos: () => import('./vistas/reportes/VistaReporteEjecutivos.vue'),
})

const rutasEmpresas = [
  { path: 'empresas/nueva', name: 'crm-empresa-crear', component: () => import('./vistas/empresas/VistaCrearEmpresa.vue'), beforeEnter: protegerEscrituraDemostracion, meta: { claveTitulo: 'crm.empresas.crear.titulo', ...metaCrm('crm.empresas.crear.titulo', 'desarrollo') } },
  { path: 'empresas/:id/editar', name: 'crm-empresa-editar', component: () => import('./vistas/empresas/VistaEditarEmpresa.vue'), beforeEnter: protegerEscrituraDemostracion, meta: { claveTitulo: 'crm.empresas.editar.titulo', ...metaCrm('crm.empresas.editar.titulo', 'desarrollo') } },
  { path: 'empresas/:id', name: 'crm-empresa-detalle', component: () => import('./vistas/empresas/VistaDetalleEmpresa.vue'), meta: { claveTitulo: 'crm.empresas.detalle.titulo', ...metaCrm('crm.empresas.detalle.titulo', 'desarrollo') } },
]

const rutasComerciales = [
  { path: 'historial/entidad/:tipo/:id', name: 'crm-historial-entidad', component: () => import('./vistas/historial/VistaHistorialEntidad.vue'), meta: metaCrm('crm.historial.entidad.titulo', 'desarrollo') },
  { path: 'historial/:id', name: 'crm-historial-evento', component: () => import('./vistas/historial/VistaDetalleEvento.vue'), meta: metaCrm('crm.historial.detalle.titulo', 'desarrollo') },
  { path: 'historial', name: 'crm-historial', component: () => import('./vistas/historial/VistaHistorialComercial.vue'), meta: metaCrm('crm.historial.titulo', 'desarrollo') },
  { path: 'tareas/nueva', name: 'crm-tarea-crear', component: () => import('./vistas/tareas/VistaCrearTarea.vue'), beforeEnter: protegerEscrituraDemostracion, meta: metaCrm('crm.tareas.crear.titulo', 'desarrollo') },
  { path: 'tareas/:id/editar', name: 'crm-tarea-editar', component: () => import('./vistas/tareas/VistaEditarTarea.vue'), beforeEnter: protegerEscrituraDemostracion, meta: metaCrm('crm.tareas.editar.titulo', 'desarrollo') },
  { path: 'tareas/mis-tareas', name: 'crm-tareas-mias', component: () => import('./vistas/VistaMisTareas.vue'), meta: metaCrm('crm.tareas.misTareas.titulo', 'desarrollo') },
  { path: 'tareas/asignaciones', name: 'crm-tareas-asignaciones', component: () => import('./vistas/VistaAsignacionesComerciales.vue'), beforeEnter: protegerEscrituraDemostracion, meta: metaCrm('crm.tareas.asignaciones.titulo', 'desarrollo') },
  { path: 'tareas/:id', name: 'crm-tarea-detalle', component: () => import('./vistas/tareas/VistaDetalleTarea.vue'), meta: metaCrm('crm.tareas.detalle.titulo', 'desarrollo') },
  { path: 'seguimientos/nuevo', name: 'crm-seguimiento-crear', component: () => import('./vistas/seguimientos/VistaCrearSeguimiento.vue'), beforeEnter: protegerEscrituraDemostracion, meta: metaCrm('crm.seguimientos.crear.titulo', 'desarrollo') },
  { path: 'seguimientos/agenda', name: 'crm-seguimientos-agenda', component: () => import('./vistas/VistaAgendaComercial.vue'), meta: metaCrm('crm.seguimientos.agenda.titulo', 'desarrollo') },
  { path: 'seguimientos/:id/editar', name: 'crm-seguimiento-editar', component: () => import('./vistas/seguimientos/VistaEditarSeguimiento.vue'), beforeEnter: protegerEscrituraDemostracion, meta: metaCrm('crm.seguimientos.editar.titulo', 'desarrollo') },
  { path: 'seguimientos/:id', name: 'crm-seguimiento-detalle', component: () => import('./vistas/seguimientos/VistaDetalleSeguimiento.vue'), meta: metaCrm('crm.seguimientos.detalle.titulo', 'desarrollo') },
  { path: 'actividades/nueva', name: 'crm-actividad-crear', component: () => import('./vistas/actividades/VistaCrearActividad.vue'), beforeEnter: protegerEscrituraDemostracion, meta: metaCrm('crm.actividades.crear.titulo', 'desarrollo') },
  { path: 'actividades/:id/editar', name: 'crm-actividad-editar', component: () => import('./vistas/actividades/VistaEditarActividad.vue'), beforeEnter: protegerEscrituraDemostracion, meta: metaCrm('crm.actividades.editar.titulo', 'desarrollo') },
  { path: 'actividades/:id', name: 'crm-actividad-detalle', component: () => import('./vistas/actividades/VistaDetalleActividad.vue'), meta: metaCrm('crm.actividades.detalle.titulo', 'desarrollo') },
  { path: 'llamadas/nueva', name: 'crm-llamada-crear', component: () => import('./vistas/llamadas/VistaCrearLlamada.vue'), beforeEnter: protegerEscrituraDemostracion, meta: metaCrm('crm.llamadas.crear.titulo', 'desarrollo') },
  { path: 'llamadas/:id/editar', name: 'crm-llamada-editar', component: () => import('./vistas/llamadas/VistaEditarLlamada.vue'), beforeEnter: protegerEscrituraDemostracion, meta: metaCrm('crm.llamadas.editar.titulo', 'desarrollo') },
  { path: 'llamadas/:id/registro', name: 'crm-llamada-registro', component: () => import('./vistas/llamadas/VistaLlamadaActiva.vue'), beforeEnter: protegerEscrituraDemostracion, meta: metaCrm('crm.llamadas.registro.titulo', 'desarrollo') },
  { path: 'llamadas/:id', name: 'crm-llamada-detalle', component: () => import('./vistas/llamadas/VistaDetalleLlamada.vue'), meta: metaCrm('crm.llamadas.detalle.titulo', 'desarrollo') },
  { path: 'oportunidades/nueva', name: 'crm-oportunidad-crear', component: () => import('./vistas/oportunidades/VistaCrearOportunidad.vue'), beforeEnter: protegerEscrituraDemostracion, meta: metaCrm('crm.oportunidades.crear.titulo', 'desarrollo') },
  { path: 'oportunidades/:id/editar', name: 'crm-oportunidad-editar', component: () => import('./vistas/oportunidades/VistaEditarOportunidad.vue'), beforeEnter: protegerEscrituraDemostracion, meta: metaCrm('crm.oportunidades.editar.titulo', 'desarrollo') },
  { path: 'oportunidades/:id', name: 'crm-oportunidad-detalle', component: () => import('./vistas/oportunidades/VistaDetalleOportunidad.vue'), meta: metaCrm('crm.oportunidades.detalle.titulo', 'desarrollo') },
  { path: 'prospectos/nuevo', name: 'crm-prospecto-crear', component: () => import('./vistas/prospectos/VistaCrearProspecto.vue'), beforeEnter: protegerEscrituraDemostracion, meta: metaCrm('crm.prospectos.crear.titulo', 'desarrollo') },
  { path: 'prospectos/:id/editar', name: 'crm-prospecto-editar', component: () => import('./vistas/prospectos/VistaEditarProspecto.vue'), beforeEnter: protegerEscrituraDemostracion, meta: metaCrm('crm.prospectos.editar.titulo', 'desarrollo') },
  { path: 'prospectos/:id', name: 'crm-prospecto-detalle', component: () => import('./vistas/prospectos/VistaDetalleProspecto.vue'), meta: metaCrm('crm.prospectos.detalle.titulo', 'desarrollo') },
  { path: 'clientes/nuevo', name: 'crm-cliente-crear', component: () => import('./vistas/clientes/VistaCrearCliente.vue'), beforeEnter: protegerEscrituraDemostracion, meta: metaCrm('crm.clientes.crear.titulo', 'desarrollo') },
  { path: 'clientes/:id/editar', name: 'crm-cliente-editar', component: () => import('./vistas/clientes/VistaEditarCliente.vue'), beforeEnter: protegerEscrituraDemostracion, meta: metaCrm('crm.clientes.editar.titulo', 'desarrollo') },
  { path: 'clientes/:id', name: 'crm-cliente-detalle', component: () => import('./vistas/clientes/VistaDetalleCliente.vue'), meta: metaCrm('crm.clientes.detalle.titulo', 'desarrollo') },
  { path: 'contactos/nuevo', name: 'crm-contacto-crear', component: () => import('./vistas/contactos/VistaCrearContacto.vue'), beforeEnter: protegerEscrituraDemostracion, meta: metaCrm('crm.contactos.crear.titulo', 'desarrollo') },
  { path: 'contactos/:id/editar', name: 'crm-contacto-editar', component: () => import('./vistas/contactos/VistaEditarContacto.vue'), beforeEnter: protegerEscrituraDemostracion, meta: metaCrm('crm.contactos.editar.titulo', 'desarrollo') },
  { path: 'contactos/:id', name: 'crm-contacto-detalle', component: () => import('./vistas/contactos/VistaDetalleContacto.vue'), meta: metaCrm('crm.contactos.detalle.titulo', 'desarrollo') },
]

function metaCrm(claveTitulo, estadoImplementacion) {
  return {
    moduloId: moduloCrm.id,
    claveTitulo,
    requiereAutenticacion: true,
    clasificacionAcceso: 'privada',
    requisitosAutorizacion: moduloCrm.requisitosAutorizacion,
    requiereEmpresa: true,
    alcanceEmpresarial: 'empresa',
    estadoImplementacion,
  }
}

const rutaBaseCrm = crearRutaModulo(moduloCrm)

/** Ruta principal nominal estable; las vistas se resuelven mediante rutas hijas diferidas. */
export const rutaCrm = Object.freeze({
  ...rutaBaseCrm,
  component: () => import('./vistas/VistaCrm.vue'),
  children: [
    ...rutasEmpresas,
    ...rutasComerciales,
    ...SECCIONES_CRM.filter((seccion) => seccion.id !== 'historial').map((seccion) => ({
      path: seccion.ruta,
      name: seccion.nombreRuta,
      component: seccion.id === 'clientes'
        ? () => import('./vistas/clientes/VistaClientes.vue')
        : seccion.id === 'contactos'
          ? () => import('./vistas/contactos/VistaContactos.vue')
          : componentesVistas[seccion.id],
      meta: metaCrm(`${seccion.clave}.titulo`, seccion.estadoImplementacion),
    })),
    ...REPORTES_CRM.map((reporte) => ({
      path: `reportes/${reporte.id}`,
      name: reporte.ruta,
      component: componentesReportes[reporte.id],
      meta: { ...metaCrm(`${reporte.clave}.titulo`, 'desarrollo'), requisitosAutorizacion: Object.freeze({ permiso: reporte.permiso, alcanceEmpresarial: 'empresa', requiereContextoEmpresarial: true }) },
    })),
  ],
})
