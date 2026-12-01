import { PERMISOS_ASIGNACIONES_COTIZACION } from './asignaciones-cotizacion.configuracion'
import { PERMISOS_COTIZACIONES } from './cotizaciones-crm.configuracion'
import { PERMISOS_LINEAS_NEGOCIO } from './lineas-negocio.configuracion'
import { PERMISOS_SOLICITUDES_COMERCIALES } from './solicitudes-comerciales.configuracion'

export const PERMISO_REPORTES_ESPECIALIZADOS_CRM = 'crm.reportes.especializados.consultar'

const consultarSolicitudes = PERMISOS_SOLICITUDES_COMERCIALES.consultar
const consultarCotizaciones = PERMISOS_COTIZACIONES.consultar
const consultarAsignaciones = PERMISOS_ASIGNACIONES_COTIZACION.consultar
const consultarLineas = PERMISOS_LINEAS_NEGOCIO.consultar

const reporteEspecializado = (id, clave, permisos) => ({
  id, recurso: id, ruta: `crm-reporte-${id}`, clave: `crm.reportes.tipos.${clave}`, icono: 'modulos.reportes',
  requisitos: { permisos: [PERMISO_REPORTES_ESPECIALIZADOS_CRM, ...permisos], modo: 'todos', alcanceEmpresarial: 'sucursal', requiereContextoEmpresarial: true },
})

export const REPORTES_CRM = Object.freeze([
  { id: 'clientes', ruta: 'crm-reporte-clientes', clave: 'crm.reportes.tipos.clientes', icono: 'modulos.crm', recurso: 'clientes' },
  { id: 'prospectos', ruta: 'crm-reporte-prospectos', clave: 'crm.reportes.tipos.prospectos', icono: 'modulos.crm', recurso: 'prospectos' },
  { id: 'oportunidades', ruta: 'crm-reporte-oportunidades', clave: 'crm.reportes.tipos.oportunidades', icono: 'modulos.crm', recurso: 'oportunidades' },
  { id: 'conversion', ruta: 'crm-reporte-conversion', clave: 'crm.reportes.tipos.conversion', icono: 'modulos.reportes', recurso: 'oportunidades' },
  { id: 'llamadas', ruta: 'crm-reporte-llamadas', clave: 'crm.reportes.tipos.llamadas', icono: 'modulos.crm', recurso: 'llamadas' },
  { id: 'seguimientos', ruta: 'crm-reporte-seguimientos', clave: 'crm.reportes.tipos.seguimientos', icono: 'modulos.crm', recurso: 'seguimientos' },
  { id: 'tareas', ruta: 'crm-reporte-tareas', clave: 'crm.reportes.tipos.tareas', icono: 'modulos.crm', recurso: 'tareas' },
  { id: 'ejecutivos', ruta: 'crm-reporte-ejecutivos', clave: 'crm.reportes.tipos.ejecutivos', icono: 'modulos.crm', recurso: 'tareas' },
  reporteEspecializado('solicitudes-comerciales', 'solicitudesComerciales', [consultarSolicitudes]),
  reporteEspecializado('cotizaciones', 'cotizaciones', [consultarCotizaciones]),
  reporteEspecializado('asignaciones', 'asignaciones', [consultarCotizaciones, consultarAsignaciones]),
  reporteEspecializado('lineas-negocio', 'lineasNegocio', [consultarLineas, consultarSolicitudes, consultarCotizaciones]),
])

export const reporteCrmPorId = (id) => REPORTES_CRM.find((reporte) => reporte.id === id) ?? null
