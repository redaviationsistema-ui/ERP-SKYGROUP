import { computed, getCurrentScope, onScopeDispose, readonly, shallowRef } from 'vue'
import { OPERACIONES_RECURSO, esIdentificadorRecurso } from '../contratos/recursos.contratos'
import { interpretarErrorRecurso } from '../contratos/colecciones.contratos'
import { useSolicitud } from './useSolicitud'

const escrituras = OPERACIONES_RECURSO.filter((operacion) => operacion !== 'listar' && operacion !== 'consultar')
const sinErrores = Object.freeze({})

export function useMutacionesRecurso(servicio, { opcionesSolicitud = {}, trasExito } = {}) {
  const operacionActual = shallowRef(null)
  const identificadorActual = shallowRef(null)
  const ocupado = shallowRef(false)
  const enviada = shallowRef(false)
  const incertidumbre = shallowRef(false)
  let liberada = false
  let revision = 0
  const solicitud = useSolicitud((operacion, argumentos, opciones, { signal }) => {
    const respuesta = servicio[operacion](...argumentos, { ...opciones, signal })
    enviada.value = true
    return respuesta
  }, { signal: (_, __, opciones) => opciones.signal, interpretarError: interpretarErrorRecurso })

  async function ejecutar(operacion, argumentos, opciones) {
    if (liberada || ocupado.value) return undefined
    const id = operacion === 'crear' ? null : argumentos[0]
    if (operacion !== 'crear' && !esIdentificadorRecurso(id)) throw new TypeError('Identificador de recurso ausente o inválido.')
    const turno = ++revision
    ocupado.value = true
    try {
      solicitud.restablecer()
      enviada.value = false
      incertidumbre.value = false
      operacionActual.value = operacion
      identificadorActual.value = id
      const resultado = await solicitud.ejecutar(operacion, argumentos, { ...opcionesSolicitud, ...opciones })
      if (liberada || turno !== revision) return undefined
      incertidumbre.value = enviada.value && (solicitud.estado.value === 'cancelado'
        || ['tiempo', 'conexion'].includes(solicitud.error.value?.tipo))
      if (solicitud.exitosa.value) await trasExito?.(resultado)
      return liberada || turno !== revision ? undefined : resultado
    } finally {
      if (!liberada) ocupado.value = false
    }
  }

  function restablecer() {
    revision += 1
    solicitud.restablecer()
    operacionActual.value = null
    identificadorActual.value = null
    incertidumbre.value = false
    enviada.value = false
  }

  if (getCurrentScope()) onScopeDispose(() => {
    liberada = true
    ocupado.value = false
  })

  const metodos = {
    crear: (datos, opciones) => ejecutar('crear', [datos], opciones),
    actualizar: (id, datos, opciones) => ejecutar('actualizar', [id, datos], opciones),
    actualizarParcial: (id, datos, opciones) => ejecutar('actualizarParcial', [id, datos], opciones),
    eliminar: (id, opciones) => ejecutar('eliminar', [id], opciones),
  }

  return {
    ...Object.fromEntries(escrituras.filter((operacion) => typeof servicio[operacion] === 'function')
      .map((operacion) => [operacion, metodos[operacion]])),
    resultado: readonly(solicitud.datos),
    operacionActual: readonly(operacionActual),
    identificadorActual: readonly(identificadorActual),
    estado: readonly(solicitud.estado),
    error: readonly(solicitud.error),
    erroresCampos: computed(() => solicitud.error.value?.estado === 422 && solicitud.error.value.erroresCampos
      ? readonly(solicitud.error.value.erroresCampos) : sinErrores),
    guardando: computed(() => solicitud.cargando.value && operacionActual.value !== 'eliminar'),
    eliminando: computed(() => solicitud.cargando.value && operacionActual.value === 'eliminar'),
    ocupado: readonly(ocupado),
    incertidumbre: computed(() => incertidumbre.value || (enviada.value && solicitud.estado.value === 'cancelado')),
    cancelar: solicitud.cancelar,
    limpiarError: solicitud.limpiarError,
    restablecer,
  }
}
