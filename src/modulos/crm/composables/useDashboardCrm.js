import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useSesion } from '@/compartido/composables/useSesion'
import { consultarDashboardCrm } from '../servicios/dashboard-crm.servicio'
import { resolverFiltrosReporteCrm } from '../utilidades/resolverPeriodoReporteCrm'

const FILTROS_INICIALES = Object.freeze({ periodoId: 'anio-actual', fechaInicial: null, fechaFinal: null, categoria: null, estado: null, etapa: null, origen: null, responsable: null, moneda: null })

export function useDashboardCrm(habilitado = () => true) {
  const sesion = useSesion()
  const filtrosProvisionales = ref({ ...FILTROS_INICIALES })
  const filtrosAplicados = ref({ ...FILTROS_INICIALES })
  const datos = ref(null)
  const estado = ref('inactivo')
  const error = ref(null)
  const revisionContexto = ref(0)
  let controlador = null
  let revision = 0
  const cargando = computed(() => estado.value === 'cargando')
  const disponible = computed(() => estado.value === 'disponible')

  async function actualizar() {
    controlador?.abort()
    controlador = new AbortController()
    const actual = ++revision
    const revisionActual = revisionContexto.value
    estado.value = 'cargando'
    error.value = null
    try {
      const filtros = resolverFiltrosReporteCrm(filtrosAplicados.value, sesion.contextoEmpresarial.value?.zonaHoraria)
      const respuesta = await consultarDashboardCrm(filtros, { signal: controlador.signal })
      if (actual !== revision || revisionActual !== revisionContexto.value) return
      datos.value = respuesta
      estado.value = respuesta.estado
    } catch (causa) {
      if (causa?.name === 'AbortError' || actual !== revision || revisionActual !== revisionContexto.value) return
      datos.value = null
      error.value = causa
      estado.value = causa?.api?.tipo === 'noDisponible' ? 'noDisponible' : 'error'
    }
  }

  function aplicarFiltros() {
    const { periodoId, fechaInicial, fechaFinal } = filtrosProvisionales.value
    if (periodoId === 'personalizado' && (!fechaInicial || !fechaFinal || fechaInicial > fechaFinal)) return Promise.resolve(false)
    filtrosAplicados.value = { ...filtrosProvisionales.value }
    return actualizar()
  }

  watch(() => [habilitado(), sesion.contextoEmpresarial.value?.empresaId, sesion.contextoEmpresarial.value?.sucursalId, sesion.usuarioActual.value, sesion.contextoEnCambio.value], () => {
    revisionContexto.value += 1
    revision += 1
    controlador?.abort()
    datos.value = null
    error.value = null
    estado.value = 'inactivo'
    if (habilitado() && !sesion.contextoEnCambio.value && sesion.contextoEmpresarial.value) void actualizar()
  }, { immediate: true })
  onBeforeUnmount(() => { revision += 1; controlador?.abort() })

  return { datos, estado, error, cargando, disponible, filtrosProvisionales, filtrosAplicados, aplicarFiltros, actualizar }
}
