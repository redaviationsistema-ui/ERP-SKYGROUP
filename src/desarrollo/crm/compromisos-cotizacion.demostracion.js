import { actorLlamadaConfirmado, errorVinculoLlamada, obtenerContextoCotizacionLlamada, verificarLlamadaVinculada } from './llamadas-cotizacion.demostracion'

const idsIguales = (a, b) => a != null && b != null && String(a) === String(b)

function contextoCotizacion(contexto, asignado = false) {
  const acceso = contexto?.accesoCompromisosCotizacion
  return { ...contexto, accesoLlamadasCotizacion: { consultar: acceso?.consultar, vincular: acceso?.vincular, todas: acceso?.todas || asignado } }
}

export function contextoOrigenCompromiso(contexto, campo) {
  const acceso = contexto?.accesoCompromisosCotizacion
  if (!acceso) return contexto
  if (campo === 'llamada') return {
    ...contexto, accesoLlamadasCotizacion: { consultar: acceso.llamada, todas: acceso.todasLlamadas },
  }
  const recurso = { seguimiento: 'seguimientos', actividad: 'actividades' }[campo]
  if (recurso) return { ...contexto, accesoCompromisosCotizacion: { ...acceso, consultar: acceso[recurso] } }
  return contexto
}

export function consultarCotizacionCompromiso(contexto, id, opciones) {
  return obtenerContextoCotizacionLlamada(contextoCotizacion(contexto), id, opciones)
}

export async function verificarCompromiso(contexto, registro, opciones, asignado = false) {
  if (registro.cotizacion) await verificarLlamadaVinculada(contextoCotizacion(contexto, asignado), registro, opciones)
}

export async function filtrarCompromisos(contexto, registros, pertenece = () => false, signal) {
  const autorizados = await Promise.all(registros.map(async (registro) => {
    try {
      await verificarCompromiso(contexto, registro, { signal }, pertenece(registro))
      return registro
    } catch (causa) {
      if ([403, 404].includes(causa.api?.estado)) return null
      throw causa
    }
  }))
  contexto?.confirmarContextoLocal?.()
  return autorizados.filter(Boolean)
}

export function copiarContextoCompromiso(contexto, vinculo) {
  return {
    cotizacion: vinculo.cotizacion,
    autorRegistro: actorLlamadaConfirmado(contexto),
    ejecutivoCotizacionHistorico: vinculo.ejecutivoHistorico,
  }
}

export function comprobarCoincidenciaCotizacion(registro, cotizacion) {
  if (!registro?.cotizacion) return
  const origen = registro.cotizacion.origen
  if (!cotizacion || !idsIguales(registro.cotizacion.id, cotizacion.id)
    || !idsIguales(origen.identificador, cotizacion.origen.identificador)
    || origen.sistema !== cotizacion.origen.sistema
    || !idsIguales(origen.empresaId, cotizacion.origen.empresaId)
    || !idsIguales(origen.sucursalId, cotizacion.origen.sucursalId)) throw errorVinculoLlamada()
}
