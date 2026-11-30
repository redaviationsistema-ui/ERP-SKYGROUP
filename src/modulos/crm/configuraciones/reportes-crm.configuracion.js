export const REPORTES_CRM = Object.freeze([
  { id: 'clientes', ruta: 'crm-reporte-clientes', clave: 'crm.reportes.tipos.clientes', icono: 'modulos.crm', permiso: 'crm.consultar', recurso: 'clientes' },
  { id: 'prospectos', ruta: 'crm-reporte-prospectos', clave: 'crm.reportes.tipos.prospectos', icono: 'modulos.crm', permiso: 'crm.consultar', recurso: 'prospectos' },
  { id: 'oportunidades', ruta: 'crm-reporte-oportunidades', clave: 'crm.reportes.tipos.oportunidades', icono: 'modulos.crm', permiso: 'crm.consultar', recurso: 'oportunidades' },
  { id: 'conversion', ruta: 'crm-reporte-conversion', clave: 'crm.reportes.tipos.conversion', icono: 'modulos.reportes', permiso: 'crm.consultar', recurso: 'oportunidades' },
  { id: 'llamadas', ruta: 'crm-reporte-llamadas', clave: 'crm.reportes.tipos.llamadas', icono: 'modulos.crm', permiso: 'crm.consultar', recurso: 'llamadas' },
  { id: 'seguimientos', ruta: 'crm-reporte-seguimientos', clave: 'crm.reportes.tipos.seguimientos', icono: 'modulos.crm', permiso: 'crm.consultar', recurso: 'seguimientos' },
  { id: 'tareas', ruta: 'crm-reporte-tareas', clave: 'crm.reportes.tipos.tareas', icono: 'modulos.crm', permiso: 'crm.consultar', recurso: 'tareas' },
  { id: 'ejecutivos', ruta: 'crm-reporte-ejecutivos', clave: 'crm.reportes.tipos.ejecutivos', icono: 'modulos.crm', permiso: 'crm.consultar', recurso: 'tareas', filtroResponsableRequerido: true },
])

export const reporteCrmPorId = (id) => REPORTES_CRM.find((reporte) => reporte.id === id) ?? null
