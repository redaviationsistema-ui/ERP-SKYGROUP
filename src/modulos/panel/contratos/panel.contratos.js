import { validarRequisitosAutorizacion } from '@/compartido/contratos/autorizacion.contratos'

export const TIPOS_WIDGET_PANEL = Object.freeze([
  'indicador',
  'grafico',
  'actividad',
  'tarea',
  'alerta',
  'accesoRapido',
  'resumen',
])

export const AREAS_PANEL = Object.freeze(['indicadores', 'accesos', 'graficos', 'operaciones', 'resumenes'])
export const ESTADOS_DISPONIBILIDAD_PANEL = Object.freeze(['disponible', 'pendiente', 'noDisponible'])

/**
 * @typedef {object} WidgetPanel
 * @property {string} id Identificador estable del widget.
 * @property {string} area Área del dashboard a la que pertenece.
 * @property {string} claveTitulo Clave de traducción del título.
 * @property {string} claveDescripcion Clave de traducción de la descripción.
 * @property {string} tipo Tipo semántico del widget.
 * @property {number} orden Orden estable dentro del área.
 * @property {{columnas:number, filas:number}} dimensiones Espacio que ocupa en la cuadrícula.
 * @property {boolean} visible Indica si el widget forma parte de la distribución.
 * @property {object|null} requisitosAutorizacion Requisitos existentes o null si no se definieron.
 * @property {boolean} requiereContextoEmpresarial Indica si depende del contexto activo.
 * @property {'disponible'|'pendiente'|'noDisponible'} disponibilidad Estado de su fuente de datos.
 */

/** Valida un widget sin imponer permisos empresariales que aún no están definidos. */
export function validarWidgetPanel(widget) {
  const errores = []
  if (!widget || typeof widget !== 'object' || Array.isArray(widget)) {
    return { success: false, errores: ['El widget debe ser un objeto.'] }
  }

  if (typeof widget.id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(widget.id)) errores.push('El identificador del widget no es válido.')
  if (!AREAS_PANEL.includes(widget.area)) errores.push('El área del widget no es válida.')
  if (!TIPOS_WIDGET_PANEL.includes(widget.tipo)) errores.push('El tipo del widget no es válido.')
  if (typeof widget.claveTitulo !== 'string' || !widget.claveTitulo.trim()) errores.push('El widget requiere una clave de título.')
  if (typeof widget.claveDescripcion !== 'string' || !widget.claveDescripcion.trim()) errores.push('El widget requiere una clave de descripción.')
  if (!Number.isSafeInteger(widget.orden) || widget.orden < 0) errores.push('El orden del widget debe ser un entero no negativo.')
  if (typeof widget.visible !== 'boolean') errores.push('La visibilidad del widget debe ser booleana.')
  if (typeof widget.requiereContextoEmpresarial !== 'boolean') errores.push('La dependencia del contexto debe ser booleana.')
  if (!ESTADOS_DISPONIBILIDAD_PANEL.includes(widget.disponibilidad)) errores.push('La disponibilidad del widget no es válida.')

  const dimensiones = widget.dimensiones
  if (!dimensiones || !Number.isSafeInteger(dimensiones.columnas) || dimensiones.columnas < 1 || dimensiones.columnas > 12
    || !Number.isSafeInteger(dimensiones.filas) || dimensiones.filas < 1) {
    errores.push('Las dimensiones del widget no son válidas.')
  }

  if (widget.requisitosAutorizacion !== null && widget.requisitosAutorizacion !== undefined
    && !validarRequisitosAutorizacion(widget.requisitosAutorizacion).success) {
    errores.push('Los requisitos de autorización del widget no son válidos.')
  }

  return { success: errores.length === 0, errores: Object.freeze(errores) }
}

/** @param {WidgetPanel[]} widgets */
export function validarConfiguracionPanel(widgets) {
  if (!Array.isArray(widgets)) return { success: false, errores: ['La configuración debe ser una lista de widgets.'] }
  const errores = []
  const identificadores = new Set()

  widgets.forEach((widget, indice) => {
    const resultado = validarWidgetPanel(widget)
    resultado.errores.forEach((error) => errores.push(`widgets[${indice}]: ${error}`))
    if (widget?.id && identificadores.has(widget.id)) errores.push(`Identificador de widget duplicado: ${widget.id}.`)
    if (widget?.id) identificadores.add(widget.id)
  })

  return { success: errores.length === 0, errores: Object.freeze(errores) }
}
