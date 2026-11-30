/**
 * Catálogo navegable del CRM. Las categorías comerciales de Sky Group se
 * mantendrán configurables por empresa; no son un catálogo fijo del frontend.
 */
export const GRUPOS_CRM = Object.freeze([
  Object.freeze({ id: 'gestionComercial', clave: 'crm.grupos.gestionComercial', orden: 10 }),
  Object.freeze({ id: 'oportunidades', clave: 'crm.grupos.oportunidades', orden: 20 }),
  Object.freeze({ id: 'actividades', clave: 'crm.grupos.actividades', orden: 30 }),
  Object.freeze({ id: 'analisis', clave: 'crm.grupos.analisis', orden: 40 }),
])

export const SECCIONES_CRM = Object.freeze([
  Object.freeze({ id: 'empresas', clave: 'crm.secciones.empresas', nombreRuta: 'crm-empresas', ruta: 'empresas', grupo: 'gestionComercial', orden: 10, icono: 'modulos.activos', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'clientes', clave: 'crm.secciones.clientes', nombreRuta: 'crm-clientes', ruta: 'clientes', grupo: 'gestionComercial', orden: 20, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'contactos', clave: 'crm.secciones.contactos', nombreRuta: 'crm-contactos', ruta: 'contactos', grupo: 'gestionComercial', orden: 30, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'prospectos', clave: 'crm.secciones.prospectos', nombreRuta: 'crm-prospectos', ruta: 'prospectos', grupo: 'gestionComercial', orden: 40, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'oportunidades', clave: 'crm.secciones.oportunidades', nombreRuta: 'crm-oportunidades', ruta: 'oportunidades', grupo: 'oportunidades', orden: 10, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'pipeline', clave: 'crm.secciones.pipeline', nombreRuta: 'crm-pipeline', ruta: 'pipeline', grupo: 'oportunidades', orden: 20, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'llamadas', clave: 'crm.secciones.llamadas', nombreRuta: 'crm-llamadas', ruta: 'llamadas', grupo: 'actividades', orden: 10, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'seguimientos', clave: 'crm.secciones.seguimientos', nombreRuta: 'crm-seguimientos', ruta: 'seguimientos', grupo: 'actividades', orden: 20, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'actividades', clave: 'crm.secciones.actividades', nombreRuta: 'crm-actividades', ruta: 'actividades', grupo: 'actividades', orden: 30, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'tareas', clave: 'crm.secciones.tareas', nombreRuta: 'crm-tareas', ruta: 'tareas', grupo: 'actividades', orden: 40, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'historial', clave: 'crm.secciones.historial', nombreRuta: 'crm-historial', ruta: 'historial', grupo: 'analisis', orden: 10, icono: 'modulos.crm', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
  Object.freeze({ id: 'reportes', clave: 'crm.secciones.reportes', nombreRuta: 'crm-reportes', ruta: 'reportes', grupo: 'analisis', orden: 20, icono: 'modulos.reportes', requisitosAutorizacion: null, requiereEmpresa: true, estadoImplementacion: 'desarrollo' }),
])

export const seccionCrmPorId = (id) => SECCIONES_CRM.find((seccion) => seccion.id === id)
