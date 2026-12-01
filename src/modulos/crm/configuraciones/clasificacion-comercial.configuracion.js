export const filtroLineaNegocio = Object.freeze({
  identificador: 'lineaNegocioId', campo: 'lineaNegocioId', tipo: 'seleccion', operador: 'igual',
})
export const SIN_LINEA_NEGOCIO = '__sin_linea__'
export const TODAS_LINEAS_NEGOCIO = '__todas_lineas__'

export function configurarFiltroLinea(lineas) {
  return {
    claveTitulo: 'crm.clasificacion.linea',
    opciones: [
      { valor: TODAS_LINEAS_NEGOCIO, claveTitulo: 'crm.clasificacion.todas' },
      { valor: SIN_LINEA_NEGOCIO, claveTitulo: 'crm.clasificacion.sinLinea' },
      ...lineas.map(({ id, nombre }) => ({ valor: id, etiqueta: nombre })),
    ],
  }
}
