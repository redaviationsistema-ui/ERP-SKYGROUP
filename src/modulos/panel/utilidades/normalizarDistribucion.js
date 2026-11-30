import { DistribucionPanelSchema, VERSION_DISTRIBUCION_PANEL } from '../contratos/personalizacion-panel.contratos'
import { distribucionPredeterminadaPanel } from '../configuraciones/distribucion-panel.configuracion'

function entradaPredeterminada(widget, indice) {
  return {
    identificador: widget.id,
    orden: indice + 1,
    visible: widget.visible !== false,
    dimensiones: {
      columnas: widget.dimensiones?.columnas ?? 12,
      filas: 1,
    },
  }
}

/** Une preferencias visuales válidas con el registro vigente; los IDs obsoletos se descartan. */
export function normalizarDistribucion(distribucion, widgetsDisponibles) {
  const valoresPredeterminados = new Map(distribucionPredeterminadaPanel.widgets.map((widget) => [widget.identificador, widget]))
  const predeterminada = widgetsDisponibles.map((widget, indice) => ({
    ...entradaPredeterminada(widget, indice),
    ...(valoresPredeterminados.get(widget.id) ?? {}),
    identificador: widget.id,
    dimensiones: { ...(valoresPredeterminados.get(widget.id)?.dimensiones ?? widget.dimensiones) },
  }))
  const validacion = DistribucionPanelSchema.safeParse(distribucion)
  if (!validacion.success) return { version: VERSION_DISTRIBUCION_PANEL, widgets: predeterminada }

  const configuraciones = new Map(validacion.data.widgets.map((widget) => [widget.identificador, widget]))
  const combinada = widgetsDisponibles.map((widget, indice) => {
    const guardada = configuraciones.get(widget.id)
    if (!guardada) return entradaPredeterminada(widget, indice)
    return {
      identificador: widget.id,
      orden: guardada.orden,
      visible: guardada.visible,
      dimensiones: { ...guardada.dimensiones },
    }
  })

  combinada.sort((primero, segundo) => primero.orden - segundo.orden)
  combinada.forEach((widget, indice) => { widget.orden = indice + 1 })
  return { version: VERSION_DISTRIBUCION_PANEL, widgets: combinada }
}
