import { computed, onScopeDispose, ref, watch } from 'vue'
import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import { useEstadoCrm, autorizacionEscrituraDemostracionCrm } from './useEstadoCrm'
import { useLlamadas } from './useLlamadas'
import { servicioLlamadas, puedeVincularLlamadaCotizacion } from '../servicios/llamadas.servicio'
import { LlamadaLecturaSchema, RegistroResultadoLlamadaSchema } from '../contratos/llamadas.contratos'

export function useRegistroLlamada() {
  const consulta = useLlamadas({ modo: 'registro' })
  const { sesion, demostracion } = useEstadoCrm()
  const operacion = ref(null)
  const operacionIncierta = ref(false)
  const errorOperacion = ref(null)
  let epoch = 0
  let ocupado = false
  let liberado = false
  const idActual = computed(() => consulta.identificador.value)
  const puedeEscribir = computed(() => demostracion.value && autorizarEnSesionActual(autorizacionEscrituraDemostracionCrm)
    && (!consulta.registro.value?.cotizacion || puedeVincularLlamadaCotizacion()))

  const retirarObservador = watch(() => sesion.contextoEmpresarial.value, () => {
    epoch += 1
    operacion.value = null
    operacionIncierta.value = false
    errorOperacion.value = null
  })

  async function cargar(id, { reconciliar = false } = {}) {
    const turno = epoch
    const respuesta = await consulta.consultar(id).catch((error) => {
      errorOperacion.value = error
      return undefined
    })
    if (!respuesta || turno !== epoch || liberado) return undefined
    if (reconciliar) {
      operacionIncierta.value = false
      errorOperacion.value = null
    }
    return respuesta
  }

  async function ejecutar(nombre, id = idActual.value, datos) {
    if (!puedeEscribir.value || !id || ocupado || operacionIncierta.value || typeof servicioLlamadas[nombre] !== 'function') return false
    if (nombre === 'registrarResultado') RegistroResultadoLlamadaSchema.parse(datos)
    ocupado = true
    const turno = epoch
    const contexto = sesion.contextoEmpresarial.value
    operacion.value = nombre
    errorOperacion.value = null
    try {
      const respuesta = nombre === 'registrarResultado'
        ? await servicioLlamadas[nombre](id, datos)
        : await servicioLlamadas[nombre](id)
      if (turno !== epoch || sesion.contextoEmpresarial.value !== contexto) return false
      const validacion = LlamadaLecturaSchema.safeParse(respuesta?.datos)
      if (!respuesta?.confirmado || !validacion.success) throw Object.assign(new Error('La operación de llamada no regresó una confirmación válida.'), { api: { tipo: 'incierto' } })
      await cargar(id)
      return true
    } catch (error) {
      if (turno !== epoch) return false
      errorOperacion.value = error
      if (error.api?.tipo === 'incierto' || error.api?.resultadoIncierto) operacionIncierta.value = true
      else await cargar(id)
      return false
    } finally {
      ocupado = false
      operacion.value = null
    }
  }

  function reconciliar() {
    if (!idActual.value || ocupado) return Promise.resolve(undefined)
    return cargar(idActual.value, { reconciliar: true })
  }

  onScopeDispose(() => {
    liberado = true
    epoch += 1
    ocupado = false
    consulta.cancelar()
    retirarObservador()
  })

  return {
    consulta, llamada: consulta.registro, cargando: consulta.cargando, errorConsulta: consulta.error,
    puedeEscribir, operacion, operacionIncierta, errorOperacion, cargar, reconciliar,
    iniciar: (id = idActual.value) => ejecutar('iniciar', id),
    finalizar: (id = idActual.value) => ejecutar('finalizar', id),
    cancelar: (id = idActual.value) => ejecutar('cancelar', id),
    registrarResultado: (id, datos) => ejecutar('registrarResultado', id, datos),
  }
}
