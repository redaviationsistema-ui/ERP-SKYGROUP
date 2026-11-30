import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useSesion } from '@/compartido/composables/useSesion'
import { useAutorizacion } from '@/compartido/composables/useAutorizacion'
import { useContextoEmpresarial } from '@/compartido/composables/useContextoEmpresarial'
import { ESQUEMAS_OPERACIONES_PANEL } from '../contratos/operaciones-panel.contratos'
import { operacionesPanel } from '../configuraciones/operaciones-panel.configuracion'

function crearErrorOperacion() {
  return Object.freeze({ tipo: 'contrato', estado: null, claveMensaje: 'panel.operaciones.errorContrato', cancelado: false, reintentable: false })
}

function mismoContexto(registro, contexto) {
  if (!registro?.contexto) return true
  return String(registro.contexto.empresaId) === String(contexto?.empresaId)
    && String(registro.contexto.sucursalId ?? '') === String(contexto?.sucursalId ?? '')
}

export function useOperacionesPanel({ fuente } = {}) {
  if (!fuente?.respuestaPanel || !fuente?.estado) {
    throw new TypeError('useOperacionesPanel requiere la fuente consolidada de useIndicadoresPanel.')
  }

  const router = useRouter()
  const sesion = useSesion()
  const contexto = useContextoEmpresarial()
  const autorizacion = useAutorizacion()

  function resolverDestino(nombreRuta) {
    if (typeof nombreRuta !== 'string' || !/^[a-z][a-z0-9_-]*$/i.test(nombreRuta) || !router.hasRoute(nombreRuta)) return null
    const ubicacion = router.resolve({ name: nombreRuta })
    if (!ubicacion.matched.length || !ubicacion.href.startsWith('/') || ubicacion.href.startsWith('//')) return null
    for (const ruta of ubicacion.matched) {
      const meta = ruta.meta ?? {}
      if ((meta.clasificacionAcceso === 'privada' || meta.requiereAutenticacion === true) && !sesion.estaAutenticado.value) return null
      if (meta.requiereEmpresa === true && !contexto.existeContextoConfirmado.value) return null
      if (meta.requisitosAutorizacion && !autorizacion.evaluar(meta.requisitosAutorizacion).autorizado) return null
    }
    return nombreRuta
  }

  const operaciones = computed(() => operacionesPanel.map((configuracion) => {
    const base = { ...configuracion, estado: 'noDisponible', elementos: [], error: null, parcial: false }
    if (fuente.cargando.value || fuente.estado.value === 'cargando') return { ...base, estado: 'cargando' }
    if (fuente.error.value || fuente.estado.value === 'error') return { ...base, estado: 'error', error: fuente.error.value }
    if (fuente.operacionesDenegadas?.value?.includes(configuracion.identificador)) return { ...base, estado: 'noAutorizado' }

    const respuesta = fuente.respuestaPanel.value
    if (!respuesta) return base
    const datos = respuesta[configuracion.claveRespuesta]
    const errorSeccion = respuesta.erroresPorSeccion?.[configuracion.claveRespuesta]
      ?? respuesta.erroresPorSeccion?.[configuracion.identificador]
    if (datos === undefined) {
      return errorSeccion
        ? { ...base, estado: 'error', error: crearErrorOperacion() }
        : base
    }
    if (!Array.isArray(datos)) return { ...base, estado: 'error', error: crearErrorOperacion() }

    const esquema = ESQUEMAS_OPERACIONES_PANEL[configuracion.claveRespuesta]
    let invalidos = 0
    const elementos = datos.flatMap((entrada) => {
      const validacion = esquema.safeParse(entrada)
      if (!validacion.success || !mismoContexto(validacion.data, fuente.contextoConsultado?.value)) {
        invalidos += 1
        return []
      }
      const elemento = { ...validacion.data }
      const destinoInternoAutorizado = resolverDestino(elemento.destinoInterno)
      return [{ ...elemento, destinoInternoAutorizado }]
    })

    if (configuracion.claveRespuesta === 'actividades') {
      elementos.sort((primero, segundo) => Date.parse(segundo.fechaHora) - Date.parse(primero.fechaHora))
    }
    const parcial = invalidos > 0 || Boolean(errorSeccion) || respuesta.parcial === true
    if (!elementos.length && (invalidos > 0 || errorSeccion)) {
      return { ...base, estado: 'error', error: crearErrorOperacion(), parcial }
    }
    return {
      ...base,
      estado: elementos.length ? 'disponible' : 'vacio',
      elementos,
      error: errorSeccion ? crearErrorOperacion() : null,
      parcial,
    }
  }))

  function obtenerOperacion(identificador) {
    return operaciones.value.find((operacion) => operacion.identificador === identificador) ?? null
  }

  return { operaciones, obtenerOperacion }
}
