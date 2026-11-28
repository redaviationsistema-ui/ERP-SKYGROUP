import { computed, getCurrentScope, onScopeDispose, readonly, shallowRef } from 'vue'
import { copiarIdentificadoresSeleccionados, normalizarResultadoMasivo } from '../contratos/acciones.contratos'

export function useAccionesMasivas(opciones = {}) {
  const ejecutando = shallowRef(false)
  const detenido = shallowRef(false)
  const procesando = shallowRef(null)
  const resultado = shallowRef(normalizarResultadoMasivo(0))
  let liberado = false
  let revision = 0

  function agregarResultado(tipo, identificador, detalle) {
    if (!resultado.value[tipo].some((item) => item.identificador === identificador)) {
      resultado.value[tipo].push({ identificador, ...detalle })
    }
  }

  async function ejecutar(identificadores, accion) {
    if (ejecutando.value || liberado) return undefined
    const ids = copiarIdentificadoresSeleccionados(identificadores)
    if (!ids.length) return undefined

    const turno = ++revision
    const operacionMasiva = opciones.operacionMasiva
    const ejecutarIndividual = opciones.ejecutarIndividual
    ejecutando.value = true
    detenido.value = false
    resultado.value = normalizarResultadoMasivo(ids.length)

    if (typeof operacionMasiva === 'function') {
      try {
        const respuesta = await operacionMasiva(ids, accion)
        if (turno !== revision || liberado) return undefined
        if (respuesta && ['confirmados', 'fallidos', 'inciertos', 'noEjecutados'].some((clave) => Array.isArray(respuesta[clave]))) {
          for (const clave of ['confirmados', 'fallidos', 'inciertos', 'noEjecutados']) {
            resultado.value[clave] = (Array.isArray(respuesta[clave]) ? respuesta[clave] : []).map((item) =>
              typeof item === 'object' && item !== null
                ? item
                : { identificador: item })
          }
        } else if (respuesta?.confirmados) {
          resultado.value.confirmados = ids
            .filter((id) => respuesta.confirmados.includes(id))
            .map((identificador) => ({ identificador }))
          resultado.value.fallidos = ids
            .filter((id) => !respuesta.confirmados.includes(id))
            .map((identificador) => ({ identificador }))
        } else if (respuesta) {
          resultado.value.confirmados = ids.map((identificador) => ({ identificador }))
        } else {
          resultado.value.fallidos = ids.map((identificador) => ({ identificador }))
        }
      } catch (error) {
        if (turno !== revision || liberado) return undefined
        resultado.value.fallidos = ids.map((identificador) => ({ identificador, error }))
      }
    } else if (typeof ejecutarIndividual === 'function' && opciones.individualesExplicitas === true) {
      for (let indice = 0; indice < ids.length; indice += 1) {
        if (turno !== revision || liberado || detenido.value) break
        const identificador = ids[indice]
        procesando.value = identificador
        try {
          const respuesta = await ejecutarIndividual(identificador, accion)
          if (turno !== revision || liberado) break
          if (!respuesta) {
            agregarResultado('fallidos', identificador, {})
            break
          }
          if (respuesta.incierto || respuesta.incertidumbre) {
            agregarResultado('inciertos', identificador, {})
            break
          }
          agregarResultado('confirmados', identificador, {})
        } catch (error) {
          if (turno !== revision || liberado) break
          agregarResultado('fallidos', identificador, { error })
          break
        }
      }
    } else {
      resultado.value.noEjecutados = ids.map((identificador) => ({ identificador }))
    }

    const procesados = new Set([
      ...resultado.value.confirmados,
      ...resultado.value.fallidos,
      ...resultado.value.inciertos,
    ].map(({ identificador }) => typeof identificador + ':' + identificador))
    resultado.value.noEjecutados = ids
      .filter((id) => !procesados.has(typeof id + ':' + id))
      .map((identificador) => ({ identificador }))
    resultado.value.ejecutados = resultado.value.confirmados.length + resultado.value.fallidos.length
      + resultado.value.inciertos.length

    ejecutando.value = false
    procesando.value = null
    if (!detenido.value && resultado.value.confirmados.length) await opciones.recargar?.()
    return resultado.value
  }

  function detener() {
    if (!ejecutando.value) return false
    detenido.value = true
    revision += 1
    ejecutando.value = false
    procesando.value = null
    return true
  }

  function restablecer() {
    revision += 1
    ejecutando.value = false
    detenido.value = false
    procesando.value = null
    resultado.value = normalizarResultadoMasivo(0)
  }

  if (getCurrentScope()) onScopeDispose(() => { liberado = true; revision += 1 })

  const progreso = computed(() => resultado.value.confirmados.length + resultado.value.fallidos.length
    + resultado.value.inciertos.length + resultado.value.noEjecutados.length)

  return {
    ejecutando: readonly(ejecutando),
    detenido: readonly(detenido),
    procesando: readonly(procesando),
    resultado: readonly(resultado),
    progreso,
    ejecutar,
    detener,
    restablecer,
  }
}
