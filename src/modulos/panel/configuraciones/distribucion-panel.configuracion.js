import { widgetsPanel } from './panel.configuracion'
import { VERSION_DISTRIBUCION_PANEL } from '../contratos/personalizacion-panel.contratos'

export const distribucionPredeterminadaPanel = Object.freeze({
  version: VERSION_DISTRIBUCION_PANEL,
  widgets: Object.freeze(widgetsPanel.map((widget, indice) => Object.freeze({
    identificador: widget.id,
    orden: indice + 1,
    visible: widget.visible,
    dimensiones: Object.freeze({ ...widget.dimensiones }),
  }))),
})
