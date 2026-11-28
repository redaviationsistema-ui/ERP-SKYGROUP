import { computed, useId } from 'vue'

function convertirMensajes(error, nombreCampo) {
  if (typeof error === 'string') return error.trim() ? [error] : []
  if (Array.isArray(error)) return error.flatMap((mensaje) => convertirMensajes(mensaje, nombreCampo))
  if (!error || typeof error !== 'object') return []

  const erroresCampos = error.erroresCampos ?? error.errors ?? error
  if (erroresCampos && typeof erroresCampos === 'object' && !Array.isArray(erroresCampos)) {
    if (!nombreCampo || !Object.hasOwn(erroresCampos, nombreCampo)) return []
    return convertirMensajes(erroresCampos[nombreCampo], nombreCampo)
  }

  return []
}

/** Centraliza identidad y asociaciones accesibles de un campo sin duplicar su modelValue. */
export function useCampoFormulario(propiedades = {}) {
  const identificadorInterno = `campo-${useId()}`
  const identificador = computed(() => {
    const id = propiedades.id
    return typeof id === 'string' && id.trim() ? id.trim() : identificadorInterno
  })
  const mensajesError = computed(() => convertirMensajes(propiedades.error, propiedades.nombreCampo))
  const identificadorEtiqueta = computed(() => `${identificador.value}-etiqueta`)
  const identificadorAyuda = computed(() => `${identificador.value}-ayuda`)
  const identificadorError = computed(() => `${identificador.value}-error`)

  function obtenerDescripciones({ ayudaVisible, errorVisible } = {}) {
    const ids = []
    if (ayudaVisible) ids.push(identificadorAyuda.value)
    if (errorVisible) ids.push(identificadorError.value)
    return ids.length ? ids.join(' ') : undefined
  }

  return {
    identificador,
    identificadorEtiqueta,
    identificadorAyuda,
    identificadorError,
    mensajesError,
    invalido: computed(() => mensajesError.value.length > 0),
    obtenerDescripciones,
  }
}
