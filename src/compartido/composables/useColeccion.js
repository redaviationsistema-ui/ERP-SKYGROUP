import { computed, readonly, shallowRef } from 'vue'
import { useSolicitud } from './useSolicitud'
import { copiarParametros, interpretarErrorRecurso } from '../contratos/colecciones.contratos'

const vacia = Object.freeze([])

export function useColeccion(servicio, {
  parametrosIniciales = {},
  conservarDatosDuranteCarga = true,
  opcionesSolicitud = {},
  alcanceSolicitud = 'contexto',
} = {}) {
  const iniciales = copiarParametros(parametrosIniciales)
  const parametros = shallowRef(copiarParametros(iniciales))
  let opcionesVigentes = {}
  const solicitud = useSolicitud((consulta, opciones, { signal }) => {
    if (typeof servicio.listar !== 'function') throw new TypeError('La operación listar no está habilitada.')
    return servicio.listar(consulta, { ...opciones, signal })
  }, { signal: (_, opciones) => opciones.signal, interpretarError: interpretarErrorRecurso, alcanceSolicitud, tipoOperacion: 'lectura' })

  const resultadoVisible = computed(() => conservarDatosDuranteCarga || solicitud.estado.value === 'exitoso'
    ? solicitud.datos.value : null)
  const registros = computed(() => resultadoVisible.value?.datos ?? vacia)

  function cambiarParametros(nuevos, { parcial = false } = {}) {
    const copia = copiarParametros(nuevos)
    if (parcial && (parametros.value instanceof URLSearchParams || copia instanceof URLSearchParams)) {
      throw new TypeError('La actualización parcial requiere parámetros de tipo objeto.')
    }
    solicitud.restablecer({ conservarDatos: conservarDatosDuranteCarga })
    parametros.value = parcial ? { ...parametros.value, ...copia } : copia
  }

  function cargar(opciones = {}) {
    const configuracion = { ...opcionesSolicitud, ...opciones }
    const { signal, ...vigentes } = configuracion
    opcionesVigentes = vigentes
    return solicitud.ejecutar(copiarParametros(parametros.value), { ...vigentes, signal })
  }

  function recargar(opciones = {}) {
    return cargar({ ...opcionesVigentes, ...opciones })
  }

  function restablecer() {
    solicitud.restablecer()
    parametros.value = copiarParametros(iniciales)
    opcionesVigentes = {}
  }

  return {
    registros,
    parametros: readonly(parametros),
    paginacion: computed(() => resultadoVisible.value?.paginacion),
    metadatos: computed(() => resultadoVisible.value?.metadatos),
    datos: readonly(solicitud.datos),
    cargando: readonly(solicitud.cargando),
    estado: readonly(solicitud.estado),
    error: readonly(solicitud.error),
    estaVacia: computed(() => solicitud.estado.value === 'exitoso' && registros.value.length === 0),
    cargar,
    recargar,
    cambiarParametros,
    cancelar: solicitud.cancelar,
    limpiarError: solicitud.limpiarError,
    restablecer,
  }
}
