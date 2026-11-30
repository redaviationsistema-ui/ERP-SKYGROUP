import { computed, onScopeDispose, ref, toValue, watch } from 'vue'
import { useEstadoCrm } from './useEstadoCrm'
import { servicioHistorialComercial } from '../servicios/historial-comercial.servicio'
import { FiltrosHistorialComercialSchema } from '../contratos/historial-comercial.contratos'

export function useHistorialComercial({ entidadTipo, entidadId } = {}) {
  const { sesion } = useEstadoCrm()
  const eventos = ref([])
  const paginacion = ref(null)
  const estado = ref('inactivo')
  const error = ref(null)
  const filtros = ref({ page: 1, per_page: 20 })
  const contexto = computed(() => [sesion.usuarioActual.value?.id, sesion.contextoEmpresarial.value?.empresaId, sesion.contextoEmpresarial.value?.sucursalId].join('|'))
  const entidad = computed(() => [toValue(entidadTipo), toValue(entidadId)])
  let turno = 0
  let controlador
  let liberado = false

  async function cargar() {
    const actual = ++turno
    controlador?.abort()
    controlador = new AbortController()
    eventos.value = []
    paginacion.value = null
    error.value = null
    const validacion = FiltrosHistorialComercialSchema.safeParse(filtros.value)
    if (!validacion.success) { estado.value = 'error'; error.value = validacion.error; return }
    estado.value = 'cargando'
    try {
      const opciones = { signal: controlador.signal }
      const [tipo, id] = entidad.value
      const respuesta = tipo && id
        ? await servicioHistorialComercial.consultarPorEntidad(tipo, id, validacion.data, opciones)
        : await servicioHistorialComercial.listar(validacion.data, opciones)
      if (liberado || actual !== turno || controlador.signal.aborted) return
      eventos.value = respuesta.datos
      paginacion.value = respuesta.paginacion ?? null
      estado.value = eventos.value.length ? 'exitoso' : 'vacio'
    } catch (causa) {
      if (liberado || actual !== turno || causa?.name === 'AbortError') return
      error.value = causa
      estado.value = 'error'
    }
  }

  function aplicarFiltros(nuevos) {
    filtros.value = FiltrosHistorialComercialSchema.parse({ ...filtros.value, ...nuevos, page: 1 })
    return cargar()
  }
  function cambiarPagina(pagina) {
    filtros.value = FiltrosHistorialComercialSchema.parse({ ...filtros.value, page: pagina })
    return cargar()
  }

  watch([contexto, entidad], () => { void cargar() }, { immediate: true })
  onScopeDispose(() => { liberado = true; turno += 1; controlador?.abort() })

  return { eventos, paginacion, estado, error, filtros, cargar, aplicarFiltros, cambiarPagina }
}
