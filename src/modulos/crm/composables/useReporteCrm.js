import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useSesion } from '@/compartido/composables/useSesion'
import { consultarReporteCrm } from '../servicios/reportes-crm.servicio'
import { resolverFiltrosReporteCrm } from '../utilidades/resolverPeriodoReporteCrm'

export function useReporteCrm(identificador) {
  const sesion = useSesion()
  const filtrosProvisionales = ref({ periodoId: 'anio-actual', fechaInicial: null, fechaFinal: null, categoria: null, estado: null, etapa: null, origen: null, responsable: null, moneda: null })
  const filtrosAplicados = ref({ ...filtrosProvisionales.value })
  const pagina = ref(1)
  const busquedaProvisional = ref('')
  const busqueda = ref('')
  const orden = ref({ campo: null, direccion: 'asc' })
  const datos = ref(null)
  const estado = ref('inactivo')
  const error = ref(null)
  let controlador
  let revision = 0
  const cargando = computed(() => estado.value === 'cargando')

  async function actualizar() {
    controlador?.abort()
    controlador = new AbortController()
    const actual = ++revision
    estado.value = 'cargando'
    error.value = null
    try {
      const filtros = resolverFiltrosReporteCrm(filtrosAplicados.value, sesion.contextoEmpresarial.value?.zonaHoraria)
      const respuesta = await consultarReporteCrm(identificador, { pagina: pagina.value, porPagina: 20, filtros, busqueda: busqueda.value, orden: orden.value.campo, direccion: orden.value.direccion }, { signal: controlador.signal })
      if (actual !== revision) return
      pagina.value = respuesta.pagina
      datos.value = respuesta
      estado.value = respuesta.estado
    } catch (causa) {
      if (causa?.name === 'AbortError' || actual !== revision) return
      datos.value = null
      error.value = causa
      estado.value = causa?.api?.tipo === 'noDisponible' ? 'noDisponible' : 'error'
    }
  }

  function aplicarFiltros() {
    const filtros = filtrosProvisionales.value
    if (filtros.periodoId === 'personalizado' && (!filtros.fechaInicial || !filtros.fechaFinal || filtros.fechaInicial > filtros.fechaFinal)) return Promise.resolve(false)
    pagina.value = 1
    filtrosAplicados.value = { ...filtros }
    busqueda.value = busquedaProvisional.value
    return actualizar()
  }
  function cambiarPagina(valor) { pagina.value = Math.max(1, valor); return actualizar() }

  function ordenar(campo) {
    orden.value = { campo, direccion: orden.value.campo === campo && orden.value.direccion === 'asc' ? 'desc' : 'asc' }
    return cambiarPagina(1)
  }

  watch(() => [sesion.contextoEmpresarial.value?.empresaId, sesion.contextoEmpresarial.value?.sucursalId, sesion.usuarioActual.value, sesion.contextoEnCambio.value], () => {
    revision += 1
    controlador?.abort()
    datos.value = null
    error.value = null
    estado.value = 'inactivo'
    if (sesion.contextoEmpresarial.value && !sesion.contextoEnCambio.value) void actualizar()
  }, { immediate: true })
  onBeforeUnmount(() => { revision += 1; controlador?.abort() })
  return { datos, estado, error, cargando, filtrosProvisionales, filtrosAplicados, pagina, busquedaProvisional, orden, ordenar, aplicarFiltros, cambiarPagina, actualizar }
}
