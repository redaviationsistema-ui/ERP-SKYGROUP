import { computed, ref } from 'vue'
import { useEstadoCrm } from './useEstadoCrm'
import { servicioTareas } from '../servicios/tareas.servicio'

/** Asignaciones con autorización local explícita; el API productivo permanece deshabilitado hasta configurarse. */
export function useAsignacionesComerciales() {
  const { demostracion, sesion } = useEstadoCrm()
  const ocupada = ref(false)
  const incierta = ref(false)
  const error = ref(null)
  const habilitada = computed(() => demostracion.value
    && sesion.usuarioActual.value?.id != null
    && sesion.contextoEmpresarial.value?.empresaId != null
    && servicioTareas.disponible === false)
  async function listarResponsables() {
    if (!habilitada.value) return []
    const respuesta = await servicioTareas.listarResponsables()
    return respuesta.datos
  }
  async function ejecutar(operacion, id, datos) {
    if (!habilitada.value || ocupada.value || incierta.value) return null
    ocupada.value = true
    error.value = null
    try {
      const respuesta = await servicioTareas[operacion](id, datos)
      if (!respuesta?.confirmado || !respuesta?.datos) {
        incierta.value = true
        return null
      }
      return respuesta
    } catch (causa) {
      if (causa?.api?.tipo === 'incierto' || causa?.api?.resultadoIncierto) incierta.value = true
      else error.value = causa
      throw causa
    } finally { ocupada.value = false }
  }
  function reconciliar() { incierta.value = false }
  return { habilitada, ocupada, incierta, error, listarResponsables, asignar: (id, datos) => ejecutar('asignar', id, datos), reasignar: (id, datos) => ejecutar('reasignar', id, datos), reconciliar }
}
