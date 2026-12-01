import { z } from 'zod'
import { IdentificadorCrmSchema } from './crm.contratos'
import { ActorAsignacionSchema } from './asignaciones-cotizacion.contratos'
import { CotizacionLlamadaSchema } from './llamadas.contratos'

export const entradaCompromisoCotizacion = {
  cotizacionId: IdentificadorCrmSchema.optional(),
  claveCreacion: z.uuid().optional(),
}

export const lecturaCompromisoCotizacion = {
  cotizacion: CotizacionLlamadaSchema.nullable().optional(),
  autorRegistro: ActorAsignacionSchema.nullable().optional(),
  ejecutivoCotizacionHistorico: ActorAsignacionSchema.nullable().optional(),
}

export function validarEntradaCompromiso(datos, contexto) {
  if ((datos.cotizacionId != null) !== (datos.claveCreacion != null)) {
    contexto.addIssue({ code: 'custom', path: ['cotizacionId'], message: 'La referencia contextual requiere una clave de creación.' })
  }
}
