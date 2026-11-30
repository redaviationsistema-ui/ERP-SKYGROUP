import { widgetsPanel } from './panel.configuracion'

const definiciones = [
  { identificador: 'grafico-resumen-ventas', tipo: 'linea', titulo: 'resumenVentas', seriesEsperadas: ['ventas-periodo-actual', 'ventas-periodo-comparativo'], unidad: 'monetario', columnas: 6 },
  { identificador: 'grafico-ingresos-egresos', tipo: 'barras', titulo: 'ingresosEgresos', seriesEsperadas: ['ingresos', 'egresos'], unidad: 'monetario', columnas: 6 },
  { identificador: 'grafico-actividad-comercial', tipo: 'dona', titulo: 'actividadComercial', seriesEsperadas: ['actividad-comercial'], unidad: 'cantidad', columnas: 12 },
]

const widgets = new Map(widgetsPanel.map((widget) => [widget.id, widget]))
export const graficosPanel = Object.freeze(definiciones.map((definicion) => {
  const widget = widgets.get(definicion.identificador)
  if (!widget) throw new Error(`No existe la configuración del gráfico ${definicion.identificador}.`)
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

export const graficosPorIdentificador = Object.freeze(Object.fromEntries(graficosPanel.map((grafico) => [grafico.identificador, grafico])))
