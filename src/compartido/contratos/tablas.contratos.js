import { leerCampo } from '../utilidades/valores-formulario'

export const TIPOS_COLUMNA = Object.freeze([
  'texto', 'numero', 'decimal', 'moneda', 'porcentaje', 'fecha', 'fechaHora', 'hora', 'booleano', 'estado', 'personalizado',
])

export function prepararColumnas(columnas) {
  const identificadores = new Set()
  return columnas.map((columna) => {
    const {
      identificador, campo, claveTitulo, tipo = 'texto', visible = true, ordenable = false,
      alineacion = ['numero', 'decimal', 'moneda', 'porcentaje'].includes(tipo) ? 'fin' : 'inicio',
    } = columna
    if (typeof identificador !== 'string' || !identificador.trim() || identificadores.has(identificador)
      || typeof claveTitulo !== 'string' || !claveTitulo.trim() || !TIPOS_COLUMNA.includes(tipo)
      || !['inicio', 'centro', 'fin'].includes(alineacion)
      || (ordenable && (typeof campo !== 'string' || !campo.trim()))) {
      throw new TypeError('Configuración de columna inválida.')
    }
    identificadores.add(identificador)
    return { ...columna, identificador, campo, claveTitulo, tipo, visible, ordenable, alineacion }
  }).filter(({ visible }) => visible)
}

export function obtenerValorColumna(registro, { campo, obtenerValor }) {
  if (typeof obtenerValor === 'function') return obtenerValor(registro)
  return campo ? leerCampo(registro, campo) : undefined
}
