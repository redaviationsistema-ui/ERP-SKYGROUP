import { computed, onMounted, ref, watch } from 'vue'
import { useEstadoCrm } from './useEstadoCrm'
import { servicioLineasNegocio } from '../servicios'

export function useCatalogoLineasSolicitud({ incluirInactivas = false, habilitado = true } = {}) {
  const { demostracion, sesion } = useEstadoCrm()
  const lineas = ref([])
  const cargando = ref(false)
  const disponible = computed(() => habilitado && (demostracion.value || servicioLineasNegocio.disponible))
  const opciones = computed(() => lineas.value.filter(({ activo }) => activo).map((linea) => ({ valor: linea.id, etiqueta: linea.nombre })))
  let turno = 0
  async function cargar() {
    const version = ++turno
    lineas.value = []
    cargando.value = disponible.value
    if (!disponible.value) return
    try {
      const registros = []
      for (let page = 1; ; page++) {
        const respuesta = await servicioLineasNegocio.listar({
          ...(incluirInactivas ? {} : { filter: { activo: true } }), sort: 'orden', per_page: 100, page,
        })
        if (version !== turno) return
        registros.push(...respuesta.datos)
        if (!respuesta.paginacion?.tieneSiguiente) break
      }
      lineas.value = registros
    } catch {
      if (version === turno) lineas.value = []
    } finally {
      if (version === turno) cargando.value = false
    }
  }
  function nombreLinea(id) {
    if (id == null || id === '') return null
    return lineas.value.find((linea) => String(linea.id) === String(id))?.nombre ?? String(id)
  }
  onMounted(() => { void cargar() })
  watch(() => [disponible.value, sesion.contextoEmpresarial.value?.empresaId, sesion.contextoEmpresarial.value?.sucursalId], cargar)
  return { lineas, opciones, cargando, disponible, demostracion, cargar, nombreLinea }
}
