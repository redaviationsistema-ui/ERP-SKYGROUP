import { leerCampo } from '../utilidades/valores-formulario'

export const TIPOS_CAMPO_DETALLE = Object.freeze([
  'texto', 'textoLargo', 'numero', 'decimal', 'moneda', 'porcentaje',
  'fecha', 'fechaHora', 'hora', 'booleano', 'estado', 'identificador',
  'multiple', 'personalizado',
])

export function obtenerValorDetalle(registro, configuracion) {
  if (typeof configuracion?.obtenerValor === 'function') return configuracion.obtenerValor(registro)
  const campo = configuracion?.campo ?? configuracion?.ruta
  return campo ? leerCampo(registro, campo) : undefined
}

export function prepararConfiguracionDetalle(entrada) {
  const objeto = Array.isArray(entrada) ? { campos: entrada } : (entrada ?? {})
  const camposEntrada = objeto.campos
  if (!Array.isArray(camposEntrada)) throw new TypeError('Configuración de detalles inválida.')

  const ids = new Set()
  const campos = camposEntrada.map((campo, indice) => {
    const id = campo.id ?? campo.identificador
    const campoRuta = campo.campo ?? campo.ruta
    const tipo = campo.tipo ?? 'texto'
    if (typeof id !== 'string' || !id.trim() || ids.has(id)
      || typeof tipo !== 'string' || !TIPOS_CAMPO_DETALLE.includes(tipo)
      || (campoRuta !== undefined && (typeof campoRuta !== 'string' || !campoRuta.trim()))
      || (campo.seccion !== undefined && (typeof campo.seccion !== 'string' || !campo.seccion.trim()))
      || (campo.visible !== undefined && typeof campo.visible !== 'function' && typeof campo.visible !== 'boolean')
      || (campo.columnas !== undefined && (!Number.isInteger(campo.columnas) || campo.columnas < 1 || campo.columnas > 4))
      || (campo.orden !== undefined && !Number.isFinite(campo.orden))) {
      throw new TypeError('Configuración de campo de detalle inválida.')
    }
    ids.add(id)
    return {
      ...campo,
      id,
      campo: campoRuta,
      tipo,
      visible: campo.visible ?? true,
      seccion: campo.seccion ?? 'general',
      orden: campo.orden ?? indice,
      columnas: campo.columnas ?? 1,
      valorAusente: campo.valorAusente ?? '—',
    }
  }).filter((campo) => campo.visible !== false)
    .sort((a, b) => a.orden - b.orden)

  const idsSecciones = new Set()
  const seccionesEntrada = Array.isArray(objeto.secciones) ? objeto.secciones : []
  const secciones = seccionesEntrada.map((seccion, indice) => {
    const id = seccion.id ?? seccion.identificador
    if (typeof id !== 'string' || !id.trim() || idsSecciones.has(id)
      || (seccion.columnas !== undefined && (!Number.isInteger(seccion.columnas) || seccion.columnas < 1 || seccion.columnas > 4))
      || (seccion.orden !== undefined && !Number.isFinite(seccion.orden))) {
      throw new TypeError('Configuración de sección de detalle inválida.')
    }
    idsSecciones.add(id)
    return { ...seccion, id, columnas: seccion.columnas ?? objeto.columnas ?? 2, orden: seccion.orden ?? indice }
  }).sort((a, b) => a.orden - b.orden)

  if (campos.some((campo) => !idsSecciones.has(campo.seccion)
    && campo.seccion !== 'general')) {
    throw new TypeError('La sección del detalle no existe.')
  }

  const columnas = objeto.columnas ?? 2
  if (!Number.isInteger(columnas) || columnas < 1 || columnas > 4) {
    throw new TypeError('Distribución de columnas de detalle inválida.')
  }
  return { campos, secciones, columnas }
}
