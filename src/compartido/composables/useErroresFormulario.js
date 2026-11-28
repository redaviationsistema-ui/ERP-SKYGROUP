import { computed, shallowRef } from 'vue'
import { normalizarErrorApi } from '@/servicios/api/errores'
import { rutasRelacionadas, segmentosCampo } from '../utilidades/valores-formulario'

function normalizar(errores) {
  const entradas = Object.entries(errores ?? {}).flatMap(([ruta, valor]) => {
    if (ruta) {
      try { segmentosCampo(ruta) } catch { return [] }
    }
    const mensajes = (Array.isArray(valor) ? valor : [valor]).filter((mensaje) => typeof mensaje === 'string' && mensaje.trim())
    return mensajes.length ? [[ruta, Object.freeze(mensajes)]] : []
  })
  return Object.fromEntries(entradas)
}

export function useErroresFormulario() {
  const fuentes = { local: shallowRef({}), servidor: shallowRef({}), general: shallowRef({}) }
  const errores = computed(() => {
    const combinado = new Map()
    for (const fuente of Object.values(fuentes)) {
      for (const [ruta, mensajes] of Object.entries(fuente.value)) {
        combinado.set(ruta, Object.freeze([...(combinado.get(ruta) ?? []), ...mensajes]))
      }
    }
    return Object.freeze(Object.fromEntries(combinado))
  })

  function establecerErrores(mapa, origen = 'local') {
    fuentes[origen].value = normalizar(mapa)
  }

  function establecerErrorCampo(ruta, mensajes, origen = 'local') {
    limpiarErrorCampo(ruta, origen)
    establecerErrores({ ...fuentes[origen].value, [ruta]: mensajes }, origen)
  }

  function limpiarErrorCampo(ruta, origen, relacionados = false) {
    const destinos = origen ? [fuentes[origen]] : Object.values(fuentes)
    for (const destino of destinos) {
      destino.value = Object.fromEntries(Object.entries(destino.value)
        .filter(([campo]) => campo !== ruta && !(relacionados && campo && ruta && rutasRelacionadas(campo, ruta))))
    }
  }

  function aplicarErroresServidor(error) {
    const normalizado = typeof error?.estado === 'number' ? error : normalizarErrorApi(error)
    if (normalizado.estado !== 422 || normalizado.tipo === 'contrato') return false
    establecerErrores(normalizado.erroresCampos, 'servidor')
    return true
  }

  return {
    errores,
    erroresGenerales: computed(() => errores.value[''] ?? []),
    establecerErrores,
    establecerErrorCampo,
    obtenerErroresCampo: (ruta) => Object.hasOwn(errores.value, ruta) ? errores.value[ruta] : [],
    obtenerPrimerError: () => Object.values(errores.value)[0]?.[0],
    limpiarErrorCampo,
    limpiarErrores: (origen) => {
      for (const destino of origen ? [fuentes[origen]] : Object.values(fuentes)) destino.value = {}
    },
    aplicarErroresServidor,
  }
}
