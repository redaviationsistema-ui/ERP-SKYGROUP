import { z } from 'zod'
import { OrigenCotizacionSchema, ResumenCotizacionSchema } from './cotizaciones-crm.contratos'
import { ActorAsignacionSchema } from './asignaciones-cotizacion.contratos'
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
  cotizacionId: IdentificadorCrmSchema.optional(),
  claveProgramacion: z.uuid().optional(),
  estado: EstadoLlamadaSchema.default('programada'),
}).superRefine((llamada, contexto) => {
  if (llamada.cotizacionId != null && !llamada.claveProgramacion) contexto.addIssue({ code: 'custom', path: ['claveProgramacion'], message: 'Se requiere una clave de programación.' })
  if (llamada.cotizacionId != null && !llamada.fechaHoraProgramada) contexto.addIssue({ code: 'custom', path: ['fechaHoraProgramada'], message: 'Se requiere fecha de programación.' })
  if (llamada.estado !== 'programada') contexto.addIssue({ code: 'custom', path: ['estado'], message: 'Una llamada nueva debe iniciar programada.' })
})

export const LlamadaActualizacionSchema = z.strictObject(camposEditables)
export const LlamadaActualizacionParcialSchema = z.strictObject(Object.fromEntries(Object.entries(camposEditables).map(([campo, esquema]) => [campo, esquema.optional()])))

function normalizarReferenciasFormulario(datos) {
  if (!datos || typeof datos !== 'object') return datos
  const normalizados = { ...datos }
  for (const campo of ['empresa', 'cliente', 'contacto', 'prospecto', 'oportunidad', 'responsableComercial']) {
    if (normalizados[campo] === '') normalizados[campo] = null
  }
  return normalizados
}
export const LlamadaFormularioCreacionSchema = z.preprocess(normalizarReferenciasFormulario, LlamadaCreacionSchema)
export const LlamadaFormularioActualizacionSchema = z.preprocess(normalizarReferenciasFormulario, LlamadaActualizacionSchema)

export const CotizacionLlamadaSchema = ResumenCotizacionSchema.pick({ id: true, folio: true }).extend({
  origen: OrigenCotizacionSchema,
  lineaNegocio: ReferenciaEntidadCrmSchema.nullable(),
})

export const LlamadaLecturaSchema = z.object({
  ...camposEditables,
  id: IdentificadorCrmSchema,
  cotizacion: CotizacionLlamadaSchema.nullable().optional(),
  autorRegistro: ActorAsignacionSchema.nullable().optional(),
  ejecutivoHistorico: ActorAsignacionSchema.nullable().optional(),
  ejecutorLlamada: ActorAsignacionSchema.nullable().optional(),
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

export const RegistroResultadoLlamadaSchema = z.strictObject({ resultado: ResultadoLlamadaSchema, observaciones: camposEditables.observaciones })
export const RegistroInicioLlamadaSchema = z.strictObject({ fechaHoraInicioReal: InstanteCrmSchema })
export const RegistroFinLlamadaSchema = z.strictObject({
  fechaHoraFinReal: InstanteCrmSchema,
  duracionConfirmadaSegundos: z.number().int().nonnegative(),
})
