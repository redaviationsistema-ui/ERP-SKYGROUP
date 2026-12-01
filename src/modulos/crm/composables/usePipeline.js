import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import { useCatalogoLineasSolicitud } from './useCatalogoLineasSolicitud'
import { useOportunidades } from './useOportunidades'
import { useEstadoCrm, autorizacionEscrituraDemostracionCrm } from './useEstadoCrm'
import { filtrosPipeline, validarCatalogoEtapas, validarTransicionesPipeline } from '../configuraciones/pipeline.configuracion'
import { servicioOportunidades } from '../servicios'

const cargarAdaptadorDemo = import.meta.env.DEV && !import.meta.env.PROD
  && import.meta.env.VITE_MODO_DEMOSTRACION === 'true'
  ? () => import('@/desarrollo/crm/clientes-contactos.adaptador') : null

export function usePipeline() {
  const { sesion, demostracion } = useEstadoCrm()
  const catalogoLineas = useCatalogoLineasSolicitud({ incluirInactivas: true })
  const consulta = useOportunidades({
    filtros: filtrosPipeline,
    camposPermitidos: ['lineaNegocioId', 'titulo', 'empresa', 'cliente', 'prospecto', 'categoriaComercial', 'estado', 'etapaComercial', 'importeEstimado.moneda', 'ejecutivoResponsable', 'fechaEstimadaCierre'],
    busqueda: { debounce: true, intervalo: 300 },
    porPagina: 25,
    tamanosPermitidos: [25],
  })
  const etapas = ref([])
  const transiciones = ref([])
  const errorCatalogo = ref(null)
  const operacionesEnCurso = ref(new Map())
  const operacionesInciertas = ref(new Set())
  const resultadoMutacion = ref(null)
  const cargandoCatalogo = ref(false)
  const catalogoDisponible = computed(() => etapas.value.length > 0)
  const disponible = computed(() => demostracion.value || servicioOportunidades.disponible)
  const puedeEscribir = computed(() => demostracion.value && autorizarEnSesionActual(autorizacionEscrituraDemostracionCrm))
  const registros = computed(() => consulta.coleccion.registros.value)
  const totalRegistros = computed(() => consulta.paginacion.total.value)
  const parcial = computed(() => totalRegistros.value !== undefined && totalRegistros.value > registros.value.length)
  const columnas = computed(() => etapas.value.map((etapa) => ({
    ...etapa,
    registros: registros.value.filter((registro) => String(idReferencia(registro.etapaComercial)) === String(etapa.id)),
    conteoConfirmado: totalRegistros.value === 0,
  })))
  let epochContexto = 0
  let montado = true
  const retirarObservadorContexto = watch([() => sesion.contextoEmpresarial.value?.empresaId, () => sesion.contextoEmpresarial.value?.sucursalId], ([empresaId]) => {
    epochContexto += 1
    operacionesEnCurso.value = new Map()
    operacionesInciertas.value = new Set()
    resultadoMutacion.value = null
    consulta.restablecerConsulta()
    if (empresaId && montado) void cargar()
  })

  function idReferencia(valor) { return valor && typeof valor === 'object' ? valor.id : valor }

  async function cargarCatalogo() {
    if (!demostracion.value || !cargarAdaptadorDemo) {
      etapas.value = []
      transiciones.value = []
      return
    }
    cargandoCatalogo.value = true
    try {
      const { catalogoPipelineDemostracion } = await cargarAdaptadorDemo()
      if (!montado) return
      etapas.value = validarCatalogoEtapas(catalogoPipelineDemostracion.etapas)
      transiciones.value = validarTransicionesPipeline(catalogoPipelineDemostracion.transiciones, etapas.value)
      errorCatalogo.value = null
    } catch (error) {
      errorCatalogo.value = error
      etapas.value = []
      transiciones.value = []
    } finally {
      cargandoCatalogo.value = false
    }
  }

  async function cargar({ reconciliar = false } = {}) {
    if (!disponible.value || cargandoCatalogo.value) return undefined
    const resultado = await consulta.cargar().catch((error) => {
      resultadoMutacion.value = error.api?.tipo === 'incierto' ? 'incierto' : null
      return undefined
    })
    if (reconciliar && resultado) {
      operacionesInciertas.value = new Set()
      resultadoMutacion.value = null
    }
    return resultado
  }

  function transicionesDesde(origen) {
    return transiciones.value.filter((transicion) => String(transicion.origen) === String(origen))
      .map(({ destino }) => etapas.value.find((etapa) => String(etapa.id) === String(destino)))
      .filter(Boolean)
  }

  async function cambiarEtapa(id, etapaOrigen, etapaDestino) {
    const identificador = String(id)
    const etapaActual = registros.value.find((registro) => String(registro.id) === identificador)
    const origenActual = idReferencia(etapaActual?.etapaComercial)
    const destinoPermitido = transicionesDesde(etapaOrigen).some((etapa) => String(etapa.id) === String(etapaDestino))
    if (!puedeEscribir.value || !etapaActual || String(origenActual) !== String(etapaOrigen) || !destinoPermitido || operacionesEnCurso.value.has(identificador)) {
      resultadoMutacion.value = { tipo: 'rechazada', id: identificador }
      await cargar()
      return false
    }
    const token = Symbol(identificador)
    const versionContexto = epochContexto
    const contexto = sesion.contextoEmpresarial.value
    const contextoOperacion = { ...contexto, usuarioId: sesion.usuarioActual.value?.id }
    operacionesEnCurso.value = new Map(operacionesEnCurso.value).set(identificador, token)
    resultadoMutacion.value = { tipo: 'procesando', id: identificador }
    try {
      if (!cargarAdaptadorDemo) throw Object.assign(new Error('No hay operación productiva para cambiar la etapa.'), { api: { tipo: 'disponibilidad', estado: 503 } })
      const adaptador = await cargarAdaptadorDemo()
      const respuesta = await adaptador.oportunidadesDemostracionAdaptador.cambiarEtapa(contextoOperacion, identificador, etapaOrigen, etapaDestino)
      if (versionContexto !== epochContexto || sesion.contextoEmpresarial.value !== contexto) return false
      if (!respuesta?.confirmado || !respuesta?.datos) throw Object.assign(new Error('El servicio no confirmó el cambio de etapa.'), { api: { tipo: 'incierto' } })
      resultadoMutacion.value = { tipo: 'confirmada', id: identificador }
      await cargar()
      return true
    } catch (error) {
      if (versionContexto !== epochContexto) return false
      if (error.api?.tipo === 'incierto' || error.api?.resultadoIncierto) {
        operacionesInciertas.value = new Set(operacionesInciertas.value).add(identificador)
        resultadoMutacion.value = { tipo: 'incierto', id: identificador, error }
        return false
      }
      resultadoMutacion.value = { tipo: 'rechazada', id: identificador, error }
      await cargar()
      return false
    } finally {
      if (operacionesEnCurso.value.get(identificador) === token) {
        const vigentes = new Map(operacionesEnCurso.value)
        vigentes.delete(identificador)
        operacionesEnCurso.value = vigentes
      }
    }
  }

  onMounted(async () => {
    await cargarCatalogo()
    if (montado && disponible.value && catalogoDisponible.value) await cargar()
  })
  onBeforeUnmount(() => {
    montado = false
    epochContexto += 1
    consulta.cancelar()
    retirarObservadorContexto()
    operacionesEnCurso.value = new Map()
  })

  return {
    consulta, catalogoLineas, etapas, columnas, registros, totalRegistros, parcial, disponible, demostracion,
    puedeEscribir, catalogoDisponible, errorCatalogo, cargandoCatalogo, resultadoMutacion,
    operacionesEnCurso, operacionesInciertas, transicionesDesde, cargar, cargarCatalogo, cambiarEtapa,
  }
}
