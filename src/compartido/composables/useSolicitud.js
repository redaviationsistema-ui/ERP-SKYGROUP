import { computed, getCurrentScope, onScopeDispose, ref } from 'vue'
import { normalizarErrorApi } from '@/servicios/api/errores'
import { puedeIniciarSolicitudContextual, registrarSolicitudContextual } from '@/servicios/api/gestor-solicitudes'

const ESTADOS_SOLICITUD = Object.freeze(['inactivo', 'cargando', 'exitoso', 'error', 'cancelado'])

/**
 * Administra una operación asíncrona de ámbito local. La operación recibe sus argumentos
 * y, al final, un contexto `{ signal }`; solo el resultado de ejecución más reciente se aplica.
 */
export function useSolicitud(operacion, opciones = {}) {
  if (typeof operacion !== 'function') throw new TypeError('useSolicitud requiere una función de operación.')

  const datos = ref(null)
  const cargando = ref(false)
  const error = ref(null)
  const estado = ref('inactivo')
  let liberada = false
  let secuencia = 0
  let controladorActivo = null
  let retirarSenalExternaActiva = null

  function cancelar() {
    if (!controladorActivo) return
    secuencia += 1
    controladorActivo.abort()
    retirarSenalExternaActiva?.()
    retirarSenalExternaActiva = null
    controladorActivo = null
    cargando.value = false
    estado.value = 'cancelado'
    error.value = null
  }

  async function ejecutar(...argumentos) {
    if (liberada) return undefined
    if (!puedeIniciarSolicitudContextual(opciones.alcanceSolicitud ?? 'contexto')) {
      cancelar()
      datos.value = null
      error.value = Object.freeze({ tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado', cancelado: false, reintentable: false })
      estado.value = 'error'
      return undefined
    }
    const senalExterna = typeof opciones.signal === 'function' ? opciones.signal(...argumentos) : opciones.signal
    cancelar()
    const identificador = ++secuencia
    const controlador = new AbortController()
    controladorActivo = controlador
    const seguimiento = registrarSolicitudContextual(controlador.signal, {
      tipo: opciones.tipoOperacion ?? 'lectura',
      alcance: opciones.alcanceSolicitud ?? 'contexto',
      cancelar: () => controlador.abort(),
      alInvalidar: () => {
        if (identificador !== secuencia) return
        datos.value = null
        error.value = null
        cargando.value = false
        estado.value = 'cancelado'
      },
    })
    let retirarSenalExterna = null

    if (senalExterna) {
      if (senalExterna.aborted) controlador.abort(senalExterna.reason)
      else {
        const cancelarPorSenalExterna = () => {
          if (identificador !== secuencia) return
          secuencia += 1
          controlador.abort(senalExterna.reason)
          retirarSenalExterna?.()
          if (controladorActivo === controlador) controladorActivo = null
          if (retirarSenalExternaActiva === retirarSenalExterna) retirarSenalExternaActiva = null
          cargando.value = false
          estado.value = 'cancelado'
          error.value = null
        }
        senalExterna.addEventListener('abort', cancelarPorSenalExterna, { once: true })
        retirarSenalExterna = () => senalExterna.removeEventListener('abort', cancelarPorSenalExterna)
        retirarSenalExternaActiva = retirarSenalExterna
      }
    }

    cargando.value = !controlador.signal.aborted
    error.value = null
    estado.value = controlador.signal.aborted ? 'cancelado' : 'cargando'

    try {
      if (controlador.signal.aborted) return undefined
      const resultado = await operacion(...argumentos, { signal: controlador.signal })
      if (identificador !== secuencia || controlador.signal.aborted || !seguimiento.sigueVigente()) return undefined
      datos.value = resultado
      estado.value = 'exitoso'
      return resultado
    } catch (errorSolicitud) {
      if (identificador !== secuencia || !seguimiento.sigueVigente()) return undefined
      const errorNormalizado = normalizarErrorApi(errorSolicitud)
      if (errorNormalizado.cancelado || controlador.signal.aborted) {
        estado.value = 'cancelado'
        error.value = null
        return undefined
      }
      error.value = opciones.interpretarError?.(errorSolicitud, errorNormalizado) ?? errorNormalizado
      estado.value = 'error'
      if (opciones.lanzarError) throw errorSolicitud
      return undefined
    } finally {
      seguimiento.cerrar()
      retirarSenalExterna?.()
      if (identificador === secuencia) {
        cargando.value = false
        if (controladorActivo === controlador) controladorActivo = null
        if (retirarSenalExternaActiva === retirarSenalExterna) retirarSenalExternaActiva = null
      }
    }
  }

  function restablecer({ conservarDatos = false } = {}) {
    cancelar()
    secuencia += 1
    if (!conservarDatos) datos.value = null
    error.value = null
    cargando.value = false
    estado.value = 'inactivo'
  }

  function limpiarError() {
    error.value = null
    if (estado.value === 'error') estado.value = 'inactivo'
  }

  if (getCurrentScope()) onScopeDispose(() => {
    liberada = true
    cancelar()
  })

  return {
    datos,
    cargando,
    error,
    estado,
    ejecutar,
    cancelar,
    restablecer,
    limpiarError,
    estadosDisponibles: ESTADOS_SOLICITUD,
    exitosa: computed(() => estado.value === 'exitoso'),
  }
}
