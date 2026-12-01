import { RecursosHistorialComercial, TipoEventoComercialSchema } from '../contratos/historial-comercial.contratos'
import { PERMISOS_COTIZACIONES } from './cotizaciones-crm.configuracion'

export const PERMISO_HISTORIAL_COTIZACION = 'crm.cotizaciones.historial.consultar'
export const requisitosHistorialCotizacion = Object.freeze({
  permisos: ['crm.consultar', PERMISOS_COTIZACIONES.consultar, PERMISO_HISTORIAL_COTIZACION],
  alcanceEmpresarial: 'sucursal', requiereContextoEmpresarial: true,
})
export const tiposEventoHistorial = Object.freeze(TipoEventoComercialSchema.options)
export const recursosHistorial = RecursosHistorialComercial
export const rutasRecursosHistorial = Object.freeze({
  empresas: 'crm-empresa-detalle', clientes: 'crm-cliente-detalle', contactos: 'crm-contacto-detalle',
  prospectos: 'crm-prospecto-detalle', oportunidades: 'crm-oportunidad-detalle',
  llamadas: 'crm-llamada-detalle', seguimientos: 'crm-seguimiento-detalle', actividades: 'crm-actividad-detalle',
  tareas: 'crm-tarea-detalle', cotizaciones: 'crm-cotizacion-detalle',
  solicitudesComerciales: 'crm-solicitud-comercial-detalle', lineasNegocio: 'crm-linea-negocio-detalle',
})
export const etiquetaRecursoHistorial = (tipo) => ({
  cotizaciones: 'crm.secciones.cotizaciones.titulo',
  solicitudesComerciales: 'crm.secciones.solicitudesComerciales.titulo',
  lineasNegocio: 'crm.secciones.lineasNegocio.titulo',
})[tipo] ?? `crm.recursos.${tipo}`

export const camposHistorial = Object.freeze([
  { identificador: 'tipo', claveTitulo: 'crm.historial.campos.tipo' },
  { identificador: 'recurso', claveTitulo: 'crm.historial.campos.recurso' },
  { identificador: 'responsable', claveTitulo: 'crm.historial.campos.responsable' },
  { identificador: 'estadoAnterior', claveTitulo: 'crm.historial.campos.estadoAnterior' },
  { identificador: 'estadoPosterior', claveTitulo: 'crm.historial.campos.estadoPosterior' },
  { identificador: 'resultado', claveTitulo: 'crm.historial.campos.resultado' },
])
