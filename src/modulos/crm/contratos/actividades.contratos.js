import { ActorAsignacionSchema } from './asignaciones-cotizacion.contratos'
import { entradaCompromisoCotizacion, lecturaCompromisoCotizacion, validarEntradaCompromiso } from './compromisos-cotizacion.contratos'
import { z } from 'zod'
import { IdentificadorCrmSchema, InstanteCrmSchema, ReferenciaEntidadCrmSchema } from './crm.contratos'

export const TipoActividadSchema = z.enum(['correo', 'mensaje', 'reunion', 'visita', 'nota', 'documentacion', 'cotizacion', 'otro'])
export const EstadoActividadSchema = z.enum(['registrada', 'borrador', 'cancelada'])
export const ResultadoActividadSchema = z.enum(['contactoEstablecido', 'informacionCompartida', 'requiereRespuesta', 'interesComercial', 'sinResultado', 'otro'])
const camposEditables = {
  tipo: TipoActividadSchema,
  asunto: z.string().trim().min(1).max(180),
  descripcion: z.string().trim().max(5000).nullable().optional(),
  fechaHora: InstanteCrmSchema,
  empresa: z.union([ReferenciaEntidadCrmSchema.nullable(), z.literal('')]).optional(),
  cliente: z.union([ReferenciaEntidadCrmSchema.nullable(), z.literal('')]).optional(),
  contacto: z.union([ReferenciaEntidadCrmSchema.nullable(), z.literal('')]).optional(),
  prospecto: z.union([ReferenciaEntidadCrmSchema.nullable(), z.literal('')]).optional(),
  oportunidad: z.union([ReferenciaEntidadCrmSchema.nullable(), z.literal('')]).optional(),
  llamada: z.union([ReferenciaEntidadCrmSchema.nullable(), z.literal('')]).optional(),
  seguimiento: z.union([ReferenciaEntidadCrmSchema.nullable(), z.literal('')]).optional(),
  responsableComercial: z.union([ReferenciaEntidadCrmSchema.nullable(), ActorAsignacionSchema, ActorAsignacionSchema.shape.id, z.literal('')]).optional(),
  resultado: z.union([ResultadoActividadSchema.nullable(), z.literal('')]).optional(),
  observaciones: z.string().trim().max(5000).nullable().optional(),
}
export const ActividadCreacionSchema = z.strictObject({ ...camposEditables, ...entradaCompromisoCotizacion, estado: EstadoActividadSchema.default('registrada') }).superRefine(validarEntradaCompromiso)
export const ActividadActualizacionSchema = z.strictObject(camposEditables)
export const ActividadActualizacionParcialSchema = z.strictObject(Object.fromEntries(Object.entries(camposEditables).map(([clave, esquema]) => [clave, esquema.optional()])))
export const ActividadLecturaSchema = z.object({
  ...lecturaCompromisoCotizacion, ...camposEditables, id: IdentificadorCrmSchema, estado: EstadoActividadSchema, metadatos: z.object({ creadoEn: InstanteCrmSchema.nullable().optional(), actualizadoEn: InstanteCrmSchema.nullable().optional() }).passthrough().nullable().optional() }).passthrough()
