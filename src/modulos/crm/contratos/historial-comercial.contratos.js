import { z } from 'zod'
import { ResumenCotizacionSchema } from './cotizaciones-crm.contratos'

export const RecursosHistorialComercial = Object.freeze([
  'empresas', 'clientes', 'contactos', 'prospectos', 'oportunidades',
  'llamadas', 'seguimientos', 'actividades', 'tareas', 'cotizaciones', 'solicitudesComerciales', 'lineasNegocio',
])

export const EntidadesHistorialComercial = Object.freeze([
  'empresas', 'clientes', 'contactos', 'prospectos', 'oportunidades', 'cotizaciones',
])

export const TipoEventoComercialSchema = z.enum([
  'registroCreado', 'registroActualizado', 'etapaCambiada', 'llamadaIniciada',
  'llamadaFinalizada', 'seguimientoCompletado', 'seguimientoReprogramado',
  'actividadRegistrada', 'tareaAsignada', 'tareaReasignada', 'tareaFinalizada',
  'tareaActualizada', 'cotizacionVinculada', 'cotizacionAsignada', 'cotizacionReasignada',
  'llamadaCancelada', 'llamadaResultado', 'seguimientoCancelado', 'seguimientoResultado',
  'tareaIniciada', 'tareaCancelada', 'tareaReprogramada', 'tareaReabierta',
])

const ReferenciaHistorialSchema = z.object({
  tipo: z.enum(RecursosHistorialComercial),
  id: z.string().trim().min(1).max(160),
  nombre: z.string().trim().max(240).optional(),
}).strict()

const MetadatosHistorialSchema = z.object({
  origen: z.enum(['demostracion', 'servicio']).optional(),
  codigoResultado: z.string().trim().max(80).optional(),
  categoria: z.string().trim().max(80).optional(),
}).strict().default({})

const PersonaHistorialSchema = z.object({ id: z.string().min(1), nombre: z.string().min(1).max(240) }).strict()
export const EventoComercialSchema = z.object({
  id: z.string().trim().min(1).max(180),
  tipo: TipoEventoComercialSchema,
  recurso: z.enum(RecursosHistorialComercial),
  registroId: z.string().trim().min(1).max(160),
  titulo: z.string().trim().min(1).max(240),
  descripcion: z.string().trim().max(5000).nullable().default(null),
  fechaHora: z.string().datetime({ offset: true }),
  responsable: PersonaHistorialSchema.nullable().default(null),
  autor: PersonaHistorialSchema.nullable().optional(),
  responsableAnterior: PersonaHistorialSchema.nullable().optional(),
  motivo: z.string().trim().max(5000).nullable().optional(),
  cotizacion: ResumenCotizacionSchema.pick({ id: true, origen: true, folio: true }).nullable().optional(),
  contextoSucursalId: z.string().trim().min(1).max(160).optional(),
  relaciones: z.array(ReferenciaHistorialSchema).max(12).default([]),
  estadoAnterior: z.string().trim().max(120).nullable().default(null),
  estadoPosterior: z.string().trim().max(120).nullable().default(null),
  resultado: z.string().trim().max(240).nullable().default(null),
  metadatos: MetadatosHistorialSchema,
  contextoEmpresaId: z.string().trim().min(1).max(160),
  confirmado: z.literal(true),
  programado: z.boolean().default(false),
}).strict()

export const FiltrosHistorialComercialSchema = z.object({
  desde: z.string().date().optional(),
  hasta: z.string().date().optional(),
  tipo: TipoEventoComercialSchema.optional(),
  recurso: z.enum(RecursosHistorialComercial).optional(),
  entidadTipo: z.enum(EntidadesHistorialComercial).optional(),
  entidadId: z.string().trim().min(1).max(160).optional(),
  responsableId: z.string().trim().min(1).max(160).optional(),
  search: z.string().trim().max(160).optional(),
  folio: z.string().trim().max(160).optional(),
  page: z.coerce.number().int().positive().default(1),
  per_page: z.coerce.number().int().min(1).max(50).default(20),
}).strict().superRefine((filtros, contexto) => {
  if (filtros.desde && filtros.hasta && filtros.desde > filtros.hasta) {
    contexto.addIssue({ code: 'custom', path: ['hasta'], message: 'El rango de fechas no es válido.' })
  }
  if (Boolean(filtros.entidadTipo) !== Boolean(filtros.entidadId)) {
    contexto.addIssue({ code: 'custom', path: ['entidadId'], message: 'El tipo y el identificador de entidad deben proporcionarse juntos.' })
  }
})

export const TipoEntidadHistorialSchema = z.enum(EntidadesHistorialComercial)
