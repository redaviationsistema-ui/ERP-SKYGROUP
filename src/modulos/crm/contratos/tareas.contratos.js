import { entradaCompromisoCotizacion, lecturaCompromisoCotizacion, validarEntradaCompromiso } from './compromisos-cotizacion.contratos'
import { z } from 'zod'
import { IdentificadorCrmSchema, InstanteCrmSchema, ReferenciaEntidadCrmSchema, crearContratoLectura, crearContratoActualizacionParcial } from './crm.contratos'

export const TipoTareaCrmSchema = z.enum(['llamada', 'correo', 'reunion', 'visita', 'revision', 'documentacion', 'otro'])
export const PrioridadTareaCrmSchema = z.enum(['baja', 'normal', 'alta', 'urgente'])
export const EstadoTareaCrmSchema = z.enum(['pendiente', 'enProceso', 'completada', 'cancelada'])
export const ResultadoTareaCrmSchema = z.enum(['completada', 'sinRespuesta', 'requiereSeguimiento', 'noProcede', 'otro'])

const referenciaOpcional = z.union([ReferenciaEntidadCrmSchema.nullable(), z.literal('')]).optional()
const camposEditables = {
  titulo: z.string().trim().min(1).max(180),
  descripcion: z.string().trim().max(5000).nullable().optional(),
  tipo: TipoTareaCrmSchema,
  prioridad: PrioridadTareaCrmSchema,
  empresa: referenciaOpcional,
  cliente: referenciaOpcional,
  contacto: referenciaOpcional,
  prospecto: referenciaOpcional,
  oportunidad: referenciaOpcional,
  llamada: referenciaOpcional,
  seguimiento: referenciaOpcional,
  actividad: referenciaOpcional,
  inicioPrevisto: InstanteCrmSchema.nullable().optional(),
  venceEn: InstanteCrmSchema.nullable().optional(),
  observaciones: z.string().trim().max(5000).nullable().optional(),
}

function validarFechas(datos, contexto) {
  if (datos.inicioPrevisto && datos.venceEn && Date.parse(datos.inicioPrevisto) > Date.parse(datos.venceEn)) {
    contexto.addIssue({ code: 'custom', path: ['venceEn'], message: 'La fecha de vencimiento no puede preceder al inicio previsto.' })
  }
}

export const TareaCreacionSchema = z.strictObject({ ...camposEditables, ...entradaCompromisoCotizacion, responsableAsignado: referenciaOpcional, estado: EstadoTareaCrmSchema.default('pendiente') }).superRefine(validarFechas).superRefine(validarEntradaCompromiso)
export const TareaActualizacionSchema = z.strictObject(camposEditables).superRefine(validarFechas)
export const TareaActualizacionParcialSchema = crearContratoActualizacionParcial(z.strictObject(camposEditables), validarFechas)
export const TareaLecturaSchema = crearContratoLectura(z.object({
  ...lecturaCompromisoCotizacion,
  ...camposEditables,
  estado: EstadoTareaCrmSchema,
  responsableAsignado: ReferenciaEntidadCrmSchema.nullable().optional(),
  usuarioCreador: ReferenciaEntidadCrmSchema.nullable().optional(),
  finalizadaEn: InstanteCrmSchema.nullable().optional(),
  resultado: ResultadoTareaCrmSchema.nullable().optional(),
  contextoEmpresaId: z.string().trim().min(1),
}))
export const AsignacionTareaSchema = z.strictObject({ responsableAsignado: ReferenciaEntidadCrmSchema, motivo: z.string().trim().max(1000).nullable().optional() })
export const ReprogramacionTareaSchema = z.strictObject({ inicioPrevisto: InstanteCrmSchema.nullable().optional(), venceEn: InstanteCrmSchema.nullable().optional() }).superRefine(validarFechas)
export const ResultadoTareaRegistroSchema = z.strictObject({ resultado: ResultadoTareaCrmSchema, observaciones: z.string().trim().max(5000).nullable().optional() })
export const TransicionTareaSchema = z.strictObject({ operacion: z.enum(['iniciar', 'completar', 'cancelar', 'reabrir']), origen: EstadoTareaCrmSchema, destino: EstadoTareaCrmSchema })
export const TareaIdentificadorSchema = IdentificadorCrmSchema
