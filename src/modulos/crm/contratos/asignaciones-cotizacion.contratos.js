import { z } from 'zod'
import { OrigenCotizacionSchema, ResumenCotizacionSchema } from './cotizaciones-crm.contratos'
import { IdentificadorCrmSchema, InstanteCrmSchema } from './crm.contratos'

export const ActorAsignacionSchema = z.object({
  id: z.union([IdentificadorCrmSchema, z.string().regex(/^[\w.-]+:[\w.-]+$/)]),
  nombre: z.string().trim().min(1),
})
export const EjecutivoCotizacionSchema = ActorAsignacionSchema.extend({
  activo: z.boolean(), ...OrigenCotizacionSchema.pick({ empresaId: true, sucursalId: true }).shape,
})
const referencia = ActorAsignacionSchema.pick({ id: true, nombre: true })
const campos = {
  ejecutivoId: referencia.shape.id,
  motivo: z.string().trim().max(500).optional(),
}
export const AsignarCotizacionSchema = z.strictObject(campos)
export const ReasignarCotizacionSchema = z.strictObject({
  ...campos, motivo: z.string().trim().min(1).max(500), asignacionEsperadaId: IdentificadorCrmSchema,
})

export const AsignacionCotizacionSchema = z.strictObject({
  id: IdentificadorCrmSchema,
  cotizacionId: IdentificadorCrmSchema,
  origen: OrigenCotizacionSchema,
  folio: ResumenCotizacionSchema.shape.folio,
  ejecutivo: referencia,
  usuario: referencia,
  responsableAnterior: referencia.nullable(),
  fecha: InstanteCrmSchema,
  motivo: z.string().nullable(),
  estado: z.enum(['vigente', 'reemplazada']),
})
export const ResumenResponsabilidadSchema = AsignacionCotizacionSchema.pick({ id: true, ejecutivo: true })
export const EstadoAsignacionCotizacionSchema = ResumenCotizacionSchema.extend({
  asignacion: ResumenResponsabilidadSchema.nullable(),
})
export const HistorialAsignacionCotizacionSchema = EstadoAsignacionCotizacionSchema.extend({
  historial: z.array(AsignacionCotizacionSchema),
})
