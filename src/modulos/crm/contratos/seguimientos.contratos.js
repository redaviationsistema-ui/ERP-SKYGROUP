import { ActorAsignacionSchema } from './asignaciones-cotizacion.contratos'
import { entradaCompromisoCotizacion, lecturaCompromisoCotizacion, validarEntradaCompromiso } from './compromisos-cotizacion.contratos'
import { z } from 'zod'
import { IdentificadorCrmSchema, InstanteCrmSchema, ReferenciaEntidadCrmSchema } from './crm.contratos'

export const TipoSeguimientoSchema = z.enum(['llamada', 'correo', 'reunion', 'visita', 'mensaje', 'whatsapp', 'otro'])
export const EstadoSeguimientoSchema = z.enum(['pendiente', 'programado', 'enCurso', 'completado', 'cancelado'])
export const PrioridadSeguimientoSchema = z.enum(['baja', 'normal', 'alta', 'urgente'])
export const ResultadoSeguimientoSchema = z.enum(['contactoEstablecido', 'requiereRespuesta', 'interesComercial', 'sinRespuesta', 'completado', 'otro'])

const camposEditables = {
  asunto: z.string().trim().min(1).max(180),
  descripcion: z.string().trim().max(5000).nullable().optional(),
  tipo: TipoSeguimientoSchema,
  empresa: z.union([ReferenciaEntidadCrmSchema.nullable(), z.literal('')]).optional(),
  cliente: z.union([ReferenciaEntidadCrmSchema.nullable(), z.literal('')]).optional(),
  contacto: z.union([ReferenciaEntidadCrmSchema.nullable(), z.literal('')]).optional(),
  prospecto: z.union([ReferenciaEntidadCrmSchema.nullable(), z.literal('')]).optional(),
  oportunidad: z.union([ReferenciaEntidadCrmSchema.nullable(), z.literal('')]).optional(),
  llamada: z.union([ReferenciaEntidadCrmSchema.nullable(), z.literal('')]).optional(),
  responsableComercial: z.union([ReferenciaEntidadCrmSchema.nullable(), ActorAsignacionSchema, ActorAsignacionSchema.shape.id, z.literal('')]).optional(),
  fechaHoraProgramada: InstanteCrmSchema,
  proximoSeguimiento: InstanteCrmSchema.nullable().optional(),
  prioridad: PrioridadSeguimientoSchema,
  observaciones: z.string().trim().max(5000).nullable().optional(),
}

export const SeguimientoCreacionSchema = z.strictObject({ ...camposEditables, ...entradaCompromisoCotizacion, estado: EstadoSeguimientoSchema.default('programado') }).superRefine(validarEntradaCompromiso)
export const SeguimientoActualizacionSchema = z.strictObject(camposEditables)
export const SeguimientoActualizacionParcialSchema = z.strictObject(Object.fromEntries(Object.entries(camposEditables).map(([clave, esquema]) => [clave, esquema.optional()])))
export const SeguimientoLecturaSchema = z.object({
  ...lecturaCompromisoCotizacion,
  ...camposEditables,
  id: IdentificadorCrmSchema,
  estado: EstadoSeguimientoSchema,
  resultado: ResultadoSeguimientoSchema.nullable().optional(),
  fechaHoraFinalizacion: InstanteCrmSchema.nullable().optional(),
  proximoSeguimiento: InstanteCrmSchema.nullable().optional(),
  metadatos: z.object({ creadoEn: InstanteCrmSchema.nullable().optional(), actualizadoEn: InstanteCrmSchema.nullable().optional() }).passthrough().nullable().optional(),
}).passthrough()
export const TransicionSeguimientoSchema = z.strictObject({ operacion: z.enum(['completar', 'reprogramar', 'cancelar', 'registrarResultado']), origen: EstadoSeguimientoSchema, destino: EstadoSeguimientoSchema })
export const ReprogramacionSeguimientoSchema = z.strictObject({ fechaHoraProgramada: InstanteCrmSchema })
export const ResultadoSeguimientoRegistroSchema = z.strictObject({ resultado: ResultadoSeguimientoSchema, observaciones: camposEditables.observaciones })
