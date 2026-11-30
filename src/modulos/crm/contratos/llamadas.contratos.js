import { z } from 'zod'
import { IdentificadorCrmSchema, InstanteCrmSchema, ReferenciaEntidadCrmSchema } from './crm.contratos'

export const DireccionLlamadaSchema = z.enum(['entrante', 'saliente'])
export const EstadoLlamadaSchema = z.enum(['programada', 'enCurso', 'completada', 'cancelada', 'sinRespuesta'])
export const ResultadoLlamadaSchema = z.enum(['contactoEstablecido', 'informacionSolicitada', 'interesComercial', 'sinRespuesta', 'solicitudCotizacion', 'requiereSeguimiento'])

const camposEditables = {
  asunto: z.string().trim().min(1).max(180),
  direccion: DireccionLlamadaSchema,
  empresa: ReferenciaEntidadCrmSchema.nullable().optional(),
  cliente: ReferenciaEntidadCrmSchema.nullable().optional(),
  contacto: ReferenciaEntidadCrmSchema.nullable().optional(),
  prospecto: ReferenciaEntidadCrmSchema.nullable().optional(),
  oportunidad: ReferenciaEntidadCrmSchema.nullable().optional(),
  telefono: z.string().trim().max(40).nullable().optional(),
  responsableComercial: ReferenciaEntidadCrmSchema.nullable().optional(),
  fechaHoraProgramada: InstanteCrmSchema.nullable().optional(),
  observaciones: z.string().trim().max(5000).nullable().optional(),
}

export const LlamadaCreacionSchema = z.strictObject({
  ...camposEditables,
  estado: EstadoLlamadaSchema.default('programada'),
}).superRefine((llamada, contexto) => {
  if (llamada.estado !== 'programada') contexto.addIssue({ code: 'custom', path: ['estado'], message: 'Una llamada nueva debe iniciar programada.' })
})

export const LlamadaActualizacionSchema = z.strictObject(camposEditables)
export const LlamadaActualizacionParcialSchema = z.strictObject(Object.fromEntries(Object.entries(camposEditables).map(([campo, esquema]) => [campo, esquema.optional()])))

export const LlamadaLecturaSchema = z.object({
  ...camposEditables,
  id: IdentificadorCrmSchema,
  estado: EstadoLlamadaSchema,
  resultado: ResultadoLlamadaSchema.nullable().optional(),
  fechaHoraInicioReal: InstanteCrmSchema.nullable().optional(),
  fechaHoraFinReal: InstanteCrmSchema.nullable().optional(),
  duracionConfirmadaSegundos: z.number().int().nonnegative().nullable().optional(),
  metadatos: z.object({ creadoEn: InstanteCrmSchema.nullable().optional(), actualizadoEn: InstanteCrmSchema.nullable().optional() }).passthrough().nullable().optional(),
}).passthrough()

export const TransicionLlamadaSchema = z.strictObject({
  operacion: z.enum(['iniciar', 'finalizar', 'cancelar', 'registrarResultado']),
  origen: EstadoLlamadaSchema,
  destino: EstadoLlamadaSchema,
})

export const RegistroResultadoLlamadaSchema = z.strictObject({ resultado: ResultadoLlamadaSchema })
export const RegistroInicioLlamadaSchema = z.strictObject({ fechaHoraInicioReal: InstanteCrmSchema })
export const RegistroFinLlamadaSchema = z.strictObject({
  fechaHoraFinReal: InstanteCrmSchema,
  duracionConfirmadaSegundos: z.number().int().nonnegative(),
})
