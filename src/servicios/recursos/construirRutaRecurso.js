import { esIdentificadorRecurso } from '@/compartido/contratos/recursos.contratos'
import { validarRutaApi } from '../api/solicitudes'

const marcador = /^:([a-zA-Z][\w]*)$/
const segmentoFijo = /^[a-zA-Z0-9._~-]+$/
function codificarIdentificador(valor) {
  if (!esIdentificadorRecurso(valor)) throw new TypeError('Identificador de recurso ausente o inválido.')
  return encodeURIComponent(valor)
}

export function compilarRutaRecurso(plantilla) {
  const segmentos = validarRutaApi(plantilla).split('/')
  if (plantilla.trim() !== plantilla || segmentos.some((valor) =>
    !marcador.test(valor) && (!segmentoFijo.test(valor) || valor === '.' || valor === '..'))) {
    throw new TypeError('Plantilla de recurso inválida.')
  }
  return segmentos.map((valor) => {
    const parametro = marcador.exec(valor)?.[1]
    return parametro ? { parametro } : { valor }
  })
}

export function construirRutaRecurso(plantilla, segmentos = {}) {
  return plantilla.map(({ parametro, valor }) => {
    if (!parametro) return valor
    if (!Object.hasOwn(segmentos, parametro)) throw new TypeError('Falta un segmento de la ruta de recurso.')
    return codificarIdentificador(segmentos[parametro])
  }).join('/')
}
