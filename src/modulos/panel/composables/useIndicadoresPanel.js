import { computed, onScopeDispose, ref, watch } from 'vue'
import { useSesion } from '@/compartido/composables/useSesion'
import { useContextoEmpresarial } from '@/compartido/composables/useContextoEmpresarial'
import { useAutorizacion } from '@/compartido/composables/useAutorizacion'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { useSolicitud } from '@/compartido/composables/useSolicitud'
import { indicadoresPanel } from '../configuraciones/indicadores.configuracion'
import { crearConfiguracionIndicadores } from '../configuraciones/indicadores.configuracion'
import { graficosPanel } from '../configuraciones/graficos.configuracion'
import { operacionesPanel } from '../configuraciones/operaciones-panel.configuracion'
import { resumenesModulosPanel } from '../configuraciones/resumenes-panel.configuracion'
import { ContratoIndicadoresInvalidoError, servicioPanel } from '../servicios/panel.servicio'
import { PeriodoIndicadorSchema } from '../contratos/indicadores.contratos'
import { validarPeriodoPanel } from '../contratos/periodos-panel.contratos'

const MODO_DEMOSTRACION_PERMITIDO = import.meta.env.DEV === true
  && import.meta.env.PROD === false
  && import.meta.env.MODE === 'development'
  && import.meta.env.VITE_MODO_DEMOSTRACION === 'true'

function mismoRango(a, b) {
  return Boolean(a?.fechaInicial && a?.fechaFinal && b?.fechaInicial && b?.fechaFinal)
    && a.fechaInicial === b.fechaInicial && a.fechaFinal === b.fechaFinal
}

export function useIndicadoresPanel({ servicio = servicioPanel, cargarAdaptadorDemostracion, configuracion = crearConfiguracionIndicadores() } = {}) {
  const sesion = useSesion()
  const contexto = useContextoEmpresarial()
  const autorizacion = useAutorizacion()
  const formatos = useFormatosRegionales()
  const identificadoresDenegados = ref([])
  const graficosDenegados = ref([])
  const operacionesDenegadas = ref([])
  const resumenesDenegados = ref([])
  const contextoConsultado = ref(null)
  const periodoConsultado = ref(null)
  const actualizadoEn = ref(null)
  const adaptadorRef = ref(null)
  const indicadores = computed(() => solicitud.datos.value?.indicadores ?? [])
  const series = computed(() => Array.isArray(solicitud.datos.value?.series) ? solicitud.datos.value.series : [])
  const respuestaPanel = computed(() => solicitud.datos.value)
  const indiceIndicadores = computed(() => Object.fromEntries(indicadores.value.map((indicador) => [String(indicador.identificador), indicador])))
  const demostracionActiva = computed(() => MODO_DEMOSTRACION_PERMITIDO && sesion.modoDemostracionActivo.value)
  const rutasConfiguradas = Boolean(configuracion.rutaResumen)
  const operacion = async (periodo, { signal }) => {
    if (periodo) {
      const validar = periodo.periodoId || periodo.comparativa
        ? validarPeriodoPanel
        : (valor) => PeriodoIndicadorSchema.safeParse(valor)
      const periodoValidado = validar(periodo)
      if (!periodoValidado.success) throw new ContratoIndicadoresInvalidoError(periodoValidado.error.issues)
      periodo = periodoValidado.data
    }
    const confirmado = contexto.contextoConfirmado.value
    if (!sesion.estaAutenticado.value || !contexto.existeContextoConfirmado.value || !confirmado?.empresaId) {
      throw Object.assign(new Error('Se requiere una sesión y un contexto empresarial confirmados.'), {
        api: { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado', cancelado: false, reintentable: false },
      })
    }
    const permitidos = indicadoresPanel.filter((indicador) => autorizacion.evaluar(indicador.requisitosAutorizacion).autorizado)
    const graficosPermitidos = graficosPanel.filter((grafico) => autorizacion.evaluar(grafico.requisitosAutorizacion).autorizado)
    const operacionesPermitidas = operacionesPanel.filter((configuracionOperacion) => autorizacion.evaluar(configuracionOperacion.requisitosAutorizacion).autorizado)
    const resumenesPermitidos = resumenesModulosPanel.filter((resumen) => autorizacion.evaluar(resumen.requisitosAutorizacion).autorizado)
    identificadoresDenegados.value = indicadoresPanel.filter((indicador) => !permitidos.includes(indicador)).map(({ identificador }) => identificador)
    graficosDenegados.value = graficosPanel.filter((grafico) => !graficosPermitidos.includes(grafico)).map(({ identificador }) => identificador)
    operacionesDenegadas.value = operacionesPanel.filter((configuracionOperacion) => !operacionesPermitidas.includes(configuracionOperacion)).map(({ identificador }) => identificador)
    resumenesDenegados.value = resumenesModulosPanel.filter((resumen) => !resumenesPermitidos.includes(resumen)).map(({ identificador }) => identificador)
    if (!permitidos.length && !graficosPermitidos.length && !operacionesPermitidas.length && !resumenesPermitidos.length) return { indicadores: [], series: [], resumenes: [], periodo: periodo ?? null, metadatos: { empresaId: confirmado.empresaId, sucursalId: confirmado.sucursalId ?? null } }

    let adaptador = adaptadorRef.value
    if (demostracionActiva.value) {
      if (!MODO_DEMOSTRACION_PERMITIDO) throw new Error('El modo local de demostración no está disponible en este entorno.')
      if (!adaptador) {
        const cargar = cargarAdaptadorDemostracion ?? (() => import('@/desarrollo/indicadores.demostracion'))
        adaptador = (await cargar()).consultarIndicadoresDemostracion
        adaptadorRef.value = adaptador
      }
    }
    const respuesta = await servicio.consultarResumenPanel({
      identificadores: permitidos.map(({ identificador }) => identificador),
      graficoIds: graficosPermitidos.map(({ identificador }) => identificador),
      operacionesSolicitadas: operacionesPermitidas.map(({ identificador }) => identificador),
      resumenesSolicitados: resumenesPermitidos.map(({ identificador }) => identificador),
      periodo,
      contexto: { empresaId: confirmado.empresaId, sucursalId: confirmado.sucursalId ?? null },
      signal,
      demostracion: demostracionActiva.value,
      ...(demostracionActiva.value ? { adaptadorDemostracion: adaptador } : {}),
    })
    const empresaRespuesta = respuesta.metadatos?.empresaId
    const sucursalRespuesta = respuesta.metadatos?.sucursalId
    const contextoIncompatible = (empresaId, sucursalId) => (empresaId !== undefined && String(empresaId) !== String(confirmado.empresaId))
      || (sucursalId !== undefined && String(sucursalId ?? '') !== String(confirmado.sucursalId ?? ''))
    if (contextoIncompatible(empresaRespuesta, sucursalRespuesta)
      || respuesta.indicadores.some(({ metadatos }) => metadatos && contextoIncompatible(metadatos.empresaId, metadatos.sucursalId))
      || (Array.isArray(respuesta.series) && respuesta.series.some((serie) => serie?.metadatos && contextoIncompatible(serie.metadatos.empresaId, serie.metadatos.sucursalId)))) {
      throw new ContratoIndicadoresInvalidoError([{ message: 'La respuesta pertenece a un contexto empresarial distinto.' }])
    }
    const periodoEfectivo = respuesta.periodo ?? periodo
    if (periodo && respuesta.periodo && !mismoRango(periodo, respuesta.periodo)) {
      throw new ContratoIndicadoresInvalidoError([{ message: 'La respuesta corresponde a un periodo distinto del solicitado.' }])
    }
    const permitidosIds = new Set(permitidos.map(({ identificador }) => identificador))
    const graficosPermitidosIds = new Set(graficosPermitidos.map(({ identificador }) => identificador))
    const operacionesPermitidasIds = new Set(operacionesPermitidas.map(({ identificador }) => identificador))
    const resumenesPermitidosIds = new Set(resumenesPermitidos.map(({ identificador }) => identificador))
    const filtrados = respuesta.indicadores.filter((indicador) => permitidosIds.has(String(indicador.identificador))
      && (!indicador.periodo || !periodoEfectivo || mismoRango(indicador.periodo, periodoEfectivo)))
    const erroresPorSeccion = { ...(respuesta.erroresPorSeccion ?? {}) }
    const seriesFiltradas = (Array.isArray(respuesta.series) ? respuesta.series : []).filter((serie) => {
      const graficoId = String(serie?.graficoId ?? '')
      if (!graficosPermitidosIds.has(graficoId)) return false
      if (!serie?.periodo || !periodoEfectivo) return true
      const comparativa = /comparativo|anterior/i.test(`${serie.identificador ?? ''} ${serie.nombre ?? ''}`)
      const rangoEsperado = comparativa ? periodoEfectivo.periodoComparativo : periodoEfectivo
      if (rangoEsperado && mismoRango(serie.periodo, rangoEsperado)) return true
      erroresPorSeccion[graficoId] = { disponibilidad: 'invalido', mensaje: 'La serie no corresponde al periodo solicitado.' }
      return false
    })
    const operacionesFiltradas = Object.fromEntries(operacionesPanel.map(({ identificador, claveRespuesta }) => [
      claveRespuesta,
      operacionesPermitidasIds.has(identificador) ? respuesta[claveRespuesta] : undefined,
    ]))
    let resumenesFiltrados = respuesta.resumenes
    if (Array.isArray(respuesta.resumenes)) {
      const resumenesConIdentificador = respuesta.resumenes.filter((resumen) => typeof resumen?.identificador === 'string')
      const resumenesMalformados = resumenesConIdentificador.length !== respuesta.resumenes.length
      resumenesFiltrados = resumenesConIdentificador.filter(({ identificador }) => resumenesPermitidosIds.has(identificador))
      if (resumenesMalformados) erroresPorSeccion.resumenes = { disponibilidad: 'invalido' }
    } else if (respuesta.resumenes !== undefined) {
      resumenesFiltrados = undefined
      erroresPorSeccion.resumenes = { disponibilidad: 'invalido' }
    }
    contextoConsultado.value = Object.freeze({ empresaId: confirmado.empresaId, sucursalId: confirmado.sucursalId ?? null })
    periodoConsultado.value = periodoEfectivo ?? null
    actualizadoEn.value = respuesta.actualizadoEn ?? null
    return { ...respuesta, indicadores: filtrados, series: seriesFiltradas, resumenes: resumenesFiltrados, erroresPorSeccion, ...operacionesFiltradas }
  }
  const solicitud = useSolicitud(operacion, { alcanceSolicitud: 'contexto', tipoOperacion: 'lectura' })

  const claveContexto = computed(() => {
    const valor = contexto.contextoConfirmado.value
    return contexto.existeContextoConfirmado.value && valor
      ? `${valor.empresaId}:${valor.sucursalId ?? ''}:${valor.version ?? ''}`
      : ''
  })
  const detenerObservador = watch(claveContexto, (actual, anterior) => {
    if (actual === anterior) return
    solicitud.restablecer()
    contextoConsultado.value = null
    periodoConsultado.value = null
    actualizadoEn.value = null
    identificadoresDenegados.value = []
    graficosDenegados.value = []
    operacionesDenegadas.value = []
    resumenesDenegados.value = []
  })

  async function consultar(periodo = null) {
    if (!demostracionActiva.value && !rutasConfiguradas) {
      solicitud.restablecer()
      return undefined
    }
    solicitud.restablecer()
    contextoConsultado.value = null
    periodoConsultado.value = null
    actualizadoEn.value = null
    return solicitud.ejecutar(periodo)
  }

  function obtenerIndicador(identificador) { return indiceIndicadores.value[String(identificador)] ?? null }
  function formatearIndicador(indicador) {
    if (!indicador || indicador.valor === null || indicador.valor === undefined) return '—'
    const valorNumerico = Number(indicador.valor)
    const conservaRepresentacion = typeof indicador.valor === 'string'
      && String(valorNumerico) !== indicador.valor
    if (indicador.tipo === 'monetario') {
      if (conservaRepresentacion) return indicador.valor
      return formatos.formatearMoneda(indicador.valor, indicador.moneda || formatos.monedaActiva.value || undefined)
    }
    if (indicador.tipo === 'porcentual') return formatos.formatearPorcentaje(valorNumerico)
    if (indicador.tipo === 'cantidad') return formatos.formatearNumero(valorNumerico)
    if (indicador.tipo === 'duracion') return `${indicador.valor}${indicador.unidad ? ` ${indicador.unidad}` : ''}`
    return formatos.formatearDecimal(valorNumerico, 2)
  }

  onScopeDispose(() => detenerObservador())
  return {
    indicadores,
    series,
    respuestaPanel,
    indiceIndicadores,
    identificadoresDenegados,
    graficosDenegados,
    operacionesDenegadas,
    resumenesDenegados,
    cargando: solicitud.cargando,
    error: solicitud.error,
    estado: solicitud.estado,
    disponible: computed(() => solicitud.estado.value === 'exitoso'),
    periodoConsultado,
    actualizadoEn,
    contextoConsultado,
    consultar,
    recargar: consultar,
    cancelar: solicitud.cancelar,
    restablecer: solicitud.restablecer,
    obtenerIndicador,
    formatearIndicador,
  }
}
