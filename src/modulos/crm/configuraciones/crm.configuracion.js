import { PERMISOS_COTIZACIONES, requisitosCotizacion } from './cotizaciones-crm.configuracion'
import { PERMISOS_SOLICITUDES_COMERCIALES } from './solicitudes-comerciales.configuracion'

/**
 * Catálogo navegable del CRM. Las categorías comerciales de Sky Group se
 * mantendrán configurables por empresa; no son un catálogo fijo del frontend.
 */
export const GRUPOS_CRM = Object.freeze(
  ['gestionComercial', 'captacion', 'oportunidades', 'cotizaciones', 'actividades', 'analisis'],
)

export const SECCIONES_CRM = Object.freeze([
  Object.freeze({ id: 'empresas', clave: 'crm.secciones.empresas', nombreRuta: 'crm-empresas', ruta: 'empresas', grupo: 'gestionComercial', orden: 10, icono: 'modulos.activos', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'lineasNegocio', clave: 'crm.secciones.lineasNegocio', nombreRuta: 'crm-lineas-negocio', ruta: 'lineas-negocio', grupo: 'gestionComercial', orden: 40, icono: 'modulos.crm', requisitosAutorizacion: Object.freeze({ permiso: 'crm.lineas-negocio.consultar', alcanceEmpresarial: 'empresa', requiereContextoEmpresarial: true }), requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'solicitudesComerciales', clave: 'crm.secciones.solicitudesComerciales', nombreRuta: 'crm-solicitudes-comerciales', ruta: 'solicitudes-comerciales', grupo: 'captacion', orden: 10, icono: 'modulos.crm', requisitosAutorizacion: Object.freeze({ permiso: PERMISOS_SOLICITUDES_COMERCIALES.consultar, alcanceEmpresarial: 'empresa', requiereContextoEmpresarial: true }), requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'solicitudesWeb', clave: 'crm.secciones.solicitudesWeb', nombreRuta: 'crm-solicitudes-web', ruta: 'solicitudes-web', grupo: 'captacion', orden: 20, icono: 'modulos.crm', requisitosAutorizacion: Object.freeze({ permiso: PERMISOS_SOLICITUDES_COMERCIALES.consultar, alcanceEmpresarial: 'empresa', requiereContextoEmpresarial: true }), requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'clientes', clave: 'crm.secciones.clientes', nombreRuta: 'crm-clientes', ruta: 'clientes', grupo: 'gestionComercial', orden: 20, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'contactos', clave: 'crm.secciones.contactos', nombreRuta: 'crm-contactos', ruta: 'contactos', grupo: 'gestionComercial', orden: 30, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'prospectos', clave: 'crm.secciones.prospectos', nombreRuta: 'crm-prospectos', ruta: 'prospectos', grupo: 'captacion', orden: 30, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'oportunidades', clave: 'crm.secciones.oportunidades', nombreRuta: 'crm-oportunidades', ruta: 'oportunidades', grupo: 'oportunidades', orden: 10, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'cotizaciones', clave: 'crm.secciones.cotizaciones', nombreRuta: 'crm-cotizaciones', ruta: 'cotizaciones', grupo: 'cotizaciones', orden: 10, icono: 'modulos.crm', requisitosAutorizacion: requisitosCotizacion(PERMISOS_COTIZACIONES.consultar), requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'pipeline', clave: 'crm.secciones.pipeline', nombreRuta: 'crm-pipeline', ruta: 'pipeline', grupo: 'oportunidades', orden: 20, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'llamadas', clave: 'crm.secciones.llamadas', nombreRuta: 'crm-llamadas', ruta: 'llamadas', grupo: 'actividades', orden: 10, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'seguimientos', clave: 'crm.secciones.seguimientos', nombreRuta: 'crm-seguimientos', ruta: 'seguimientos', grupo: 'actividades', orden: 20, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'actividades', clave: 'crm.secciones.actividades', nombreRuta: 'crm-actividades', ruta: 'actividades', grupo: 'actividades', orden: 40, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'tareas', clave: 'crm.secciones.tareas', nombreRuta: 'crm-tareas', ruta: 'tareas', grupo: 'actividades', orden: 50, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'historial', clave: 'crm.secciones.historial', nombreRuta: 'crm-historial', ruta: 'historial', grupo: 'analisis', orden: 10, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'reportes', clave: 'crm.secciones.reportes', nombreRuta: 'crm-reportes', ruta: 'reportes', grupo: 'analisis', orden: 20, icono: 'modulos.reportes', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
])

export const seccionCrmPorId = (id) => SECCIONES_CRM.find((seccion) => seccion.id === id)

// Estas entradas apuntan a rutas que el CRM ya registra independientemente.
export const ACCESOS_CRM = Object.freeze([
  { nombreRuta: 'crm-cotizaciones-mias', claveTitulo: 'crm.asignacionesCotizacion.mias', grupo: 'cotizaciones', orden: 20 },
  { nombreRuta: 'crm-cotizaciones-asignaciones', claveTitulo: 'crm.asignacionesCotizacion.asignaciones', grupo: 'cotizaciones', orden: 30 },
  { nombreRuta: 'crm-seguimientos-agenda', claveTitulo: 'crm.seguimientos.agenda.titulo', grupo: 'actividades', orden: 30 },
  { nombreRuta: 'crm-tareas-mias', claveTitulo: 'crm.tareas.misTareas.titulo', grupo: 'actividades', orden: 60 },
  { nombreRuta: 'crm-tareas-asignaciones', claveTitulo: 'crm.tareas.asignaciones.titulo', grupo: 'actividades', orden: 70, soloDemostracion: true },
])
