import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAutorizacion } from '@/compartido/composables/useAutorizacion'
import { useContextoEmpresarial } from '@/compartido/composables/useContextoEmpresarial'
import { useModulos } from '@/compartido/composables/useModulos'
import { useSesion } from '@/compartido/composables/useSesion'
import { resumenesModulosPanel } from '../configuraciones/resumenes-panel.configuracion'
import { ResumenModuloSchema } from '../contratos/resumenes-panel.contratos'

function mismoContexto(registro, consultado) {
  if (!registro) return true
  return String(registro.empresaId) === String(consultado?.empresaId)
    && String(registro.sucursalId ?? '') === String(consultado?.sucursalId ?? '')
}

function mismoPeriodo(primero, segundo) {
  if (!primero || !segundo) return true
  return primero.fechaInicial === segundo.fechaInicial && primero.fechaFinal === segundo.fechaFinal
    && (!primero.zonaHoraria || !segundo.zonaHoraria || primero.zonaHoraria === segundo.zonaHoraria)
}

function crearError(claveMensaje = 'panel.resumenes.respuestaInvalida') {
  return Object.freeze({ tipo: 'contrato', estado: null, claveMensaje, cancelado: false, reintentable: false })
}

export function useResumenesPanel({ fuente } = {}) {
  if (!fuente?.respuestaPanel || !fuente?.estado || !fuente?.obtenerIndicador) {
    throw new TypeError('useResumenesPanel requiere la fuente consolidada de useIndicadoresPanel.')
  }

  const router = useRouter()
  const autorizacion = useAutorizacion()
  const contexto = useContextoEmpresarial()
  const sesion = useSesion()
  const registroModulos = useModulos()

  function resolverModulo(configuracion) {
    if (configuracion.requiereContextoEmpresarial && !contexto.existeContextoConfirmado.value) return null
    if (configuracion.requisitosAutorizacion && !autorizacion.evaluar(configuracion.requisitosAutorizacion).autorizado) return null
    const modulo = registroModulos.modulosNavegables.value.find(({ id }) => id === configuracion.identificador)
    const rutaExiste = Boolean(modulo && router.hasRoute(modulo.id))
    if (!modulo) return null
    let destinoInternoAutorizado = null
    if (rutaExiste) {
      const destino = router.resolve({ name: modulo.id })
      if (!destino.matched.length || !destino.href.startsWith('/') || destino.href.startsWith('//')) return null
      for (const ruta of destino.matched) {
        const meta = ruta.meta ?? {}
        if (meta.requiereAutenticacion === true && !sesion.estaAutenticado.value) return null
        if (meta.requiereEmpresa === true && !contexto.existeContextoConfirmado.value) return null
        if (meta.requisitosAutorizacion && !autorizacion.evaluar(meta.requisitosAutorizacion).autorizado) return null
      }
      destinoInternoAutorizado = modulo.id
    }
    return { modulo, destinoInternoAutorizado }
  }

  const resumenes = computed(() => {
    const respuesta = fuente.respuestaPanel.value
    const recibidos = respuesta?.resumenes
    const porModulo = new Map()
    const identificadoresDuplicados = new Set()
    if (Array.isArray(recibidos)) {
      recibidos.forEach((resumen) => {
        const identificador = typeof resumen?.identificador === 'string' ? resumen.identificador : null
        if (!identificador) return
        if (porModulo.has(identificador)) identificadoresDuplicados.add(identificador)
        else porModulo.set(identificador, resumen)
      })
    }

    return resumenesModulosPanel.flatMap((configuracion) => {
      const moduloResuelto = resolverModulo(configuracion)
      if (!moduloResuelto) return []
      const base = { ...configuracion, ...moduloResuelto, estado: 'noDisponible', indicadores: [], operacionesPendientes: [], actualizadoEn: null, error: null, parcial: false }
      if (fuente.cargando.value || fuente.estado.value === 'cargando') return [{ ...base, estado: 'cargando' }]
      if (fuente.error.value || fuente.estado.value === 'error') return [{ ...base, estado: 'error', error: fuente.error.value }]
      if (fuente.resumenesDenegados?.value?.includes(configuracion.identificador)) return [{ ...base, estado: 'noAutorizado' }]
      if (!respuesta) return [base]
      if (respuesta.resumenes !== undefined && !Array.isArray(respuesta.resumenes)) {
        return [{ ...base, estado: 'error', error: crearError(), parcial: true }]
      }
      if (identificadoresDuplicados.has(configuracion.identificador)) {
        return [{ ...base, estado: 'error', error: crearError(), parcial: true }]
      }

      const original = porModulo.get(configuracion.identificador)
      let resumenExplicito = null
      if (original) {
        const validacion = ResumenModuloSchema.safeParse(original)
        if (!validacion.success) return [{ ...base, estado: 'error', error: crearError(), parcial: true }]
        resumenExplicito = validacion.data
        const permisosInforme = resumenExplicito.requisitosAutorizacion
        if (permisosInforme && !autorizacion.evaluar(permisosInforme).autorizado) {
          return []
        }
        if (!mismoContexto(resumenExplicito.contexto, fuente.contextoConsultado?.value)
          || !mismoPeriodo(resumenExplicito.periodo, fuente.periodoConsultado?.value)) {
          return [{ ...base, estado: 'error', error: crearError(), parcial: true }]
        }
        if (resumenExplicito.indicadores?.some((indicador) => (
          !configuracion.identificadoresIndicadores.includes(String(indicador.identificador))
          || indicador.metadatos && !mismoContexto(indicador.metadatos, fuente.contextoConsultado?.value)
          || indicador.periodo && !mismoPeriodo(indicador.periodo, fuente.periodoConsultado?.value)
        ))) {
          return [{ ...base, estado: 'error', error: crearError(), parcial: true }]
        }
      }

      const indicadores = configuracion.identificadoresIndicadores
        .map((identificador) => fuente.obtenerIndicador(identificador))
        .filter((indicador) => indicador && (!indicador.periodo || mismoPeriodo(indicador.periodo, fuente.periodoConsultado?.value)))
      const indicadoresExplicitos = (resumenExplicito?.indicadores ?? [])
        .filter((indicador) => configuracion.identificadoresIndicadores.includes(String(indicador.identificador))
          && (!indicador.periodo || mismoPeriodo(indicador.periodo, fuente.periodoConsultado?.value)))
      const idsPrincipales = new Set(indicadores.map(({ identificador }) => String(identificador)))
      const indicadoresUnicos = [
        ...indicadores,
        ...indicadoresExplicitos.filter(({ identificador }) => !idsPrincipales.has(String(identificador))),
      ]
      const erroresSeccion = respuesta.erroresPorSeccion?.resumenes
      const parcial = resumenExplicito?.parcial === true || respuesta.parcial === true || Boolean(erroresSeccion)
      const estadoExplicito = resumenExplicito?.disponibilidad
      let estado = 'noDisponible'
      if (estadoExplicito === 'noAutorizado') estado = 'noAutorizado'
      else if (estadoExplicito === 'invalido') estado = 'error'
      else if (estadoExplicito === 'noDisponible') estado = 'noDisponible'
      else if (indicadoresUnicos.some((indicador) => indicador.disponibilidad === 'disponible' && indicador.valor !== null)) estado = 'disponible'
      else if (indicadoresUnicos.some((indicador) => indicador.disponibilidad === 'noDisponible' || indicador.valor === null)) estado = 'noDisponible'
      else if (indicadoresUnicos.length || resumenExplicito) estado = 'vacio'
      if (erroresSeccion && !indicadoresUnicos.length && !resumenExplicito) estado = 'error'
      const modulo = {
        ...base,
        estado,
        indicadores: indicadoresUnicos,
        operacionesPendientes: resumenExplicito?.operacionesPendientes ?? [],
        actualizadoEn: resumenExplicito?.actualizadoEn ?? fuente.actualizadoEn?.value ?? null,
        error: estado === 'error' ? crearError() : null,
        parcial,
        demostracion: resumenExplicito?.demostracion === true,
      }
      return [modulo]
    }).sort((primero, segundo) => primero.orden - segundo.orden)
  })

  const estado = computed(() => {
    if (fuente.cargando.value || fuente.estado.value === 'cargando') return 'cargando'
    if (fuente.error.value || fuente.estado.value === 'error') return 'error'
    if (fuente.resumenesDenegados?.value?.length && !resumenes.value.length) return 'noAutorizado'
    if (!fuente.respuestaPanel.value) return 'noDisponible'
    if (resumenes.value.some(({ estado: estadoResumen }) => estadoResumen === 'disponible')) return 'disponible'
    if (resumenes.value.some(({ estado: estadoResumen }) => estadoResumen === 'error')) return 'error'
    if (resumenes.value.length && resumenes.value.every(({ estado: estadoResumen }) => estadoResumen === 'vacio')) return 'vacio'
    return 'noDisponible'
  })
  const error = computed(() => fuente.error.value || (resumenes.value.find(({ error: errorResumen }) => errorResumen)?.error ?? null))

  return { resumenes, estado, error }
}
