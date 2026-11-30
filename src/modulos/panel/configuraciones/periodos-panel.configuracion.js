import { COMPARATIVAS_PANEL, PERIODOS_PANEL } from '../contratos/periodos-panel.contratos'

export const PERIODO_PREDETERMINADO_PANEL = 'mes-actual'
export const COMPARATIVA_PREDETERMINADA_PANEL = 'periodo-anterior-equivalente'

export const opcionesPeriodoPanel = Object.freeze(PERIODOS_PANEL.map((valor) => Object.freeze({
  valor,
  claveEtiqueta: `panel.filtros.periodos.${valor}`,
})))

export const opcionesComparativaPanel = Object.freeze(COMPARATIVAS_PANEL.map((valor) => Object.freeze({
  valor,
  claveEtiqueta: `panel.filtros.comparativas.${valor}`,
})))

/** Conserva el parámetro `periodo` ya existente; el contrato concreto se configura en el despliegue Laravel. */
export function serializarFiltrosPanel(periodo) {
  return periodo ? { periodo: JSON.stringify(periodo) } : {}
}
