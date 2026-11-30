import { widgetsPanel } from './panel.configuracion'

const definiciones = [
  ['indicador-ventas', 'ventas', 'monetario', 'MXN'],
  ['indicador-compras', 'compras', 'monetario', 'MXN'],
  ['indicador-clientes', 'clientes', 'cantidad', 'personas'],
  ['indicador-inventario', 'inventario', 'cantidad', 'unidades'],
  ['indicador-cuentas-por-cobrar', 'cuentasPorCobrar', 'monetario', 'MXN'],
  ['indicador-cuentas-por-pagar', 'cuentasPorPagar', 'monetario', 'MXN'],
]

const widgets = new Map(widgetsPanel.map((widget) => [widget.id, widget]))
export const indicadoresPanel = Object.freeze(definiciones.map(([widgetId, clave, tipo, unidad]) => {
  const widget = widgets.get(widgetId)
  if (!widget) throw new Error(`No existe la configuración del widget ${widgetId}.`)
  return Object.freeze({
    identificador: widgetId,
    widgetId,
    claveTitulo: widget.claveTitulo,
    claveDescripcion: widget.claveDescripcion,
    tipo,
    unidad,
    icono: widget.icono,
    requisitosAutorizacion: widget.requisitosAutorizacion,
    requiereContextoEmpresarial: widget.requiereContextoEmpresarial,
    disponibilidad: widget.disponibilidad,
    interpretacionVariacion: 'neutral',
  })
}))

export const indicadoresPorIdentificador = Object.freeze(Object.fromEntries(indicadoresPanel.map((indicador) => [indicador.identificador, indicador])))

/** Ruta opcional acordable por despliegue; no presupone el endpoint final de Laravel. */
export function crearConfiguracionIndicadores(variables = import.meta.env) {
  const rutaResumen = typeof variables?.VITE_API_PANEL_RESUMEN === 'string' ? variables.VITE_API_PANEL_RESUMEN.trim() : ''
  return Object.freeze({ rutaResumen: rutaResumen || null })
}
