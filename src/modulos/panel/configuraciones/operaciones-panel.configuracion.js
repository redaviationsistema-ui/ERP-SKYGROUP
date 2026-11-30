import { widgetsPanel } from './panel.configuracion'

const definiciones = [
  { identificador: 'operacion-actividad-reciente', claveRespuesta: 'actividades', alcance: 'periodo' },
  { identificador: 'operacion-tareas', claveRespuesta: 'tareas', alcance: 'actual' },
  { identificador: 'operacion-alertas', claveRespuesta: 'alertas', alcance: 'actual' },
]
const widgets = new Map(widgetsPanel.map((widget) => [widget.id, widget]))

export const operacionesPanel = Object.freeze(definiciones.map((definicion) => {
  const widget = widgets.get(definicion.identificador)
  if (!widget) throw new Error(`No existe la configuración operativa ${definicion.identificador}.`)
  return Object.freeze({
    ...definicion,
    widgetId: widget.id,
    claveTitulo: widget.claveTitulo,
    claveDescripcion: widget.claveDescripcion,
    icono: widget.icono,
    dimensiones: widget.dimensiones,
    requisitosAutorizacion: widget.requisitosAutorizacion,
    requiereContextoEmpresarial: widget.requiereContextoEmpresarial,
    disponibilidad: widget.disponibilidad,
  })
}))

export const operacionesPorIdentificador = Object.freeze(Object.fromEntries(
  operacionesPanel.map((operacion) => [operacion.identificador, operacion]),
))
