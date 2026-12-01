import { ActorAsignacionSchema } from '@/modulos/crm/contratos/asignaciones-cotizacion.contratos'
import { CotizacionLlamadaSchema } from '@/modulos/crm/contratos/llamadas.contratos'
import { lineasNegocioDemostracionAdaptador } from './lineas-negocio.adaptador'

const mismoId = (a, b) => a != null && b != null && String(a) === String(b)

export function errorVinculoLlamada(estado = 403) {
  return Object.assign(new Error('La cotización o la operación de llamada no está autorizada en este contexto.'), {
    api: { estado, tipo: estado === 403 ? 'autorizacion' : 'conflicto', claveMensaje: estado === 403 ? 'errores.api.accesoDenegado' : 'crm.llamadas.errores.mutacionEnCurso' },
  })
}

async function consultarCotizacion(contexto, id, escritura, signal) {
  const acceso = contexto?.accesoLlamadasCotizacion
  if (!acceso?.consultar || (escritura && !acceso.vincular) || !contexto.sucursalId || !contexto.usuarioId) throw errorVinculoLlamada()
  const { asignacionesCotizacionDemostracionAdaptador } = await import('./asignaciones-cotizacion.adaptador')
  const datos = await asignacionesCotizacionDemostracionAdaptador.consultar(contexto, id, { signal })
  signal?.throwIfAborted()
  contexto.confirmarContextoLocal?.()
  if (!acceso.todas && !mismoId(datos.asignacion?.ejecutivo.id, contexto.usuarioId)) throw errorVinculoLlamada()
  return datos
}

export async function verificarLlamadaVinculada(contexto, llamada, { escritura = false, signal, consultar = consultarCotizacion } = {}) {
  if (!llamada.cotizacion) {
    if (contexto?.accesoLlamadasCotizacion?.soloVinculadas) throw errorVinculoLlamada()
    return
  }
  const { id, origen } = llamada.cotizacion
  const vigente = await consultar(contexto, id, escritura, signal)
  if (vigente.origen.sistema !== origen.sistema || !mismoId(vigente.origen.identificador, origen.identificador)
    || !mismoId(origen.empresaId, contexto.empresaId) || !mismoId(origen.sucursalId, contexto.sucursalId)) throw errorVinculoLlamada()
}

export async function obtenerContextoCotizacionLlamada(contexto, id, { signal, escritura = false } = {}) {
  const datos = await consultarCotizacion(contexto, id, escritura, signal)
  const lineaId = datos.vinculos.lineaNegocioId
  let lineaNegocio = lineaId ?? null
  if (lineaId != null) {
    const linea = await lineasNegocioDemostracionAdaptador.consultar(contexto, lineaId, { signal }).catch((causa) => {
      if (causa.api?.estado === 404) return null
      throw causa
    })
    if (linea) lineaNegocio = { id: lineaId, nombre: linea.datos.nombre }
  }
  contexto.confirmarContextoLocal?.()
  return {
    cotizacion: CotizacionLlamadaSchema.parse({ id: datos.id, origen: datos.origen, folio: datos.folio, lineaNegocio }),
    ejecutivoHistorico: datos.asignacion?.ejecutivo ?? null,
    cliente: datos.vinculos.clienteId ?? null,
    contacto: datos.vinculos.contactoId ?? null,
  }
}

export async function filtrarLlamadasAutorizadas(contexto, registros, signal) {
  const consultas = new Map()
  function consultar(contextoActual, id, escritura, signalActual) {
    if (!consultas.has(id)) consultas.set(id, consultarCotizacion(contextoActual, id, escritura, signalActual))
    return consultas.get(id)
  }
  const autorizadas = await Promise.all(registros.map(async (registro) => {
    try {
      await verificarLlamadaVinculada(contexto, registro, { signal, consultar })
      return true
    } catch (causa) {
      if ([403, 404].includes(causa.api?.estado)) return false
      throw causa
    }
  }))
  contexto?.confirmarContextoLocal?.()
  return registros.filter((_, indice) => autorizadas[indice])
}

export function actorLlamadaConfirmado(contexto) {
  return ActorAsignacionSchema.parse(contexto.actorLlamada)
}
