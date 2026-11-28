import { toRaw } from 'vue'

const prohibidos = new Set(['__proto__', 'constructor', 'prototype'])
export const esObjetoFormulario = (valor) => valor !== null && typeof valor === 'object'
  && [Object.prototype, null].includes(Object.getPrototypeOf(valor))

export function segmentosCampo(ruta) {
  if (typeof ruta !== 'string') throw new TypeError('Ruta de campo inválida.')
  const segmentos = ruta.split('.')
  if (segmentos.some((parte) => !parte || parte.trim() !== parte || prohibidos.has(parte))) {
    throw new TypeError('Ruta de campo inválida.')
  }
  return segmentos
}

export function copiarValoresFormulario(valor, ancestros = new Set()) {
  const original = toRaw(valor)
  if (original === null || original === undefined || ['string', 'boolean'].includes(typeof original)) return original
  if (typeof original === 'number' && Number.isFinite(original)) return original
  if (original instanceof Date) return new Date(original.getTime())
  if (typeof Blob !== 'undefined' && original instanceof Blob) return original
  if (!Array.isArray(original) && !esObjetoFormulario(original)) throw new TypeError('Tipo de valor de formulario no admitido.')
  if (ancestros.has(original)) throw new TypeError('Los valores de formulario deben ser acíclicos.')
  ancestros.add(original)
  const copia = Array.isArray(original) ? new Array(original.length) : {}
  for (const clave of Object.keys(original)) {
    if (segmentosCampo(clave).length !== 1) throw new TypeError('Clave de valor de formulario inválida.')
    const propiedad = Object.getOwnPropertyDescriptor(original, clave)
    if (!Object.hasOwn(propiedad, 'value')) throw new TypeError('Propiedad de formulario inválida.')
    copia[clave] = copiarValoresFormulario(propiedad.value, ancestros)
  }
  ancestros.delete(original)
  return copia
}

function tieneCampo(objeto, clave) {
  const contenedor = Array.isArray(objeto) ? /^(0|[1-9]\d*)$/.test(clave) : esObjetoFormulario(objeto)
  return contenedor && Object.hasOwn(objeto, clave)
}

export function leerCampo(valores, ruta) {
  return segmentosCampo(ruta).reduce((objeto, clave) => {
    if (!tieneCampo(objeto, clave)) return undefined
    return objeto[clave]
  }, valores)
}

export function escribirCampo(valores, ruta, valor) {
  const partes = segmentosCampo(ruta)
  const clave = partes.pop()
  const padre = partes.length ? leerCampo(valores, partes.join('.')) : valores
  if (!tieneCampo(padre, clave)) {
    throw new TypeError('El campo debe existir en los valores del formulario.')
  }
  padre[clave] = copiarValoresFormulario(valor)
}

export const rutasRelacionadas = (a, b) => a === b || a.startsWith(b + '.') || b.startsWith(a + '.')
