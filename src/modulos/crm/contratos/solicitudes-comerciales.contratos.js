import { z } from 'zod'
import { FechaCalendarioCrmSchema, IdentificadorCrmSchema, InstanteCrmSchema } from './crm.contratos'

export const CanalSolicitudComercialSchema = z.enum(['web', 'whatsapp', 'correo', 'llamada', 'capturaAdministrativa'])
export const EstadoSolicitudComercialSchema = z.enum(['recibida', 'enRevision', 'atendida', 'descartada'])
export const PrioridadSolicitudComercialSchema = z.enum(['baja', 'normal', 'alta', 'urgente'])
const TextoIdSchema = z.string().trim().min(1).max(160)
const TextoOpcionalSchema = z.union([z.string().trim().max(5000), z.literal('')]).nullable().optional().transform((valor) => valor === '' ? null : valor)
const CorreoOpcionalSchema = z.union([z.email(), z.literal('')]).nullable().optional().transform((valor) => valor === '' ? null : valor)
const ReferenciaOpcionalSchema = z.union([IdentificadorCrmSchema, z.literal('')]).nullable().optional().transform((valor) => valor === '' ? null : valor)
const DatosOriginalesSchema = z.record(z.string().max(120), z.unknown()).nullable().optional()
const DatosEspecializadosSchema = z.record(z.string().max(120), z.unknown())

const camposEditables = {
  referenciaExterna: z.union([z.string().trim().max(160), z.literal('')]).nullable().optional().transform((valor) => valor === '' ? null : valor),
  lineaNegocioId: IdentificadorCrmSchema,
  interesado: z.strictObject({
    nombre: z.string().trim().min(1).max(180),
    empresa: z.union([z.string().trim().max(180), z.literal('')]).nullable().optional().transform((valor) => valor === '' ? null : valor),
    correo: CorreoOpcionalSchema,
    telefono: z.union([z.string().trim().max(80), z.literal('')]).nullable().optional().transform((valor) => valor === '' ? null : valor),
  }),
  canal: CanalSolicitudComercialSchema,
  fuenteOrigen: z.string().trim().max(160).nullable().optional(),
  fechaRecepcion: FechaCalendarioCrmSchema,
  asunto: z.string().trim().min(1).max(240),
  descripcion: TextoOpcionalSchema,
  datosOriginales: DatosOriginalesSchema,
  datosEspecializados: DatosEspecializadosSchema,
  estadoAtencion: EstadoSolicitudComercialSchema,
  prioridad: PrioridadSolicitudComercialSchema,
  clienteId: ReferenciaOpcionalSchema,
  prospectoId: ReferenciaOpcionalSchema,
  oportunidadId: ReferenciaOpcionalSchema,
  ejecutivoId: ReferenciaOpcionalSchema,
  observaciones: z.union([z.string().trim().max(3000), z.literal('')]).nullable().optional().transform((valor) => valor === '' ? null : valor),
}

export const SolicitudComercialCreacionSchema = z.strictObject({
  ...camposEditables,
  datosOriginales: DatosOriginalesSchema.default(null),
  datosEspecializados: DatosEspecializadosSchema.default({}),
})
export const SolicitudComercialActualizacionSchema = z.strictObject(camposEditables)
export const SolicitudComercialActualizacionParcialSchema = z.strictObject(
  Object.fromEntries(Object.entries(camposEditables).map(([campo, esquema]) => [campo, esquema.optional()])),
).superRefine((datos, contexto) => {
  if (!Object.keys(datos).length) contexto.addIssue({ code: 'custom', message: 'La actualización requiere al menos un campo.' })
})
export const SolicitudComercialLecturaSchema = z.object({
  ...camposEditables,
  datosOriginales: DatosOriginalesSchema.default(null),
  datosEspecializados: DatosEspecializadosSchema.default({}),
  id: IdentificadorCrmSchema,
  empresaId: z.union([TextoIdSchema, z.number().int().nonnegative()]),
  folio: z.string().trim().min(1).max(80),
  metadatos: z.object({ creadoEn: InstanteCrmSchema.nullable().optional(), actualizadoEn: InstanteCrmSchema.nullable().optional() }).passthrough().nullable().optional(),
}).passthrough()
