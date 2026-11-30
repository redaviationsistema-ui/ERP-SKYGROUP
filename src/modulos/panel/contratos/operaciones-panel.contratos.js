import { z } from 'zod'
import { validarFechaCalendario } from '@/compartido/contratos/formularios.contratos'

const identificador = z.union([z.string().trim().min(1).max(160), z.number().finite()])
const codigo = z.string().trim().min(1).max(80).regex(/^[a-z][a-z0-9._-]*$/i)
const texto = z.string().trim().min(1).max(1000)
const contexto = z.object({
  empresaId: identificador,
  sucursalId: identificador.nullable().optional(),
}).passthrough()
const referencia = z.object({
  tipo: codigo.optional(),
  identificador,
  etiqueta: texto.optional(),
}).passthrough()
const responsable = z.object({
  identificador: identificador.optional(),
  nombre: texto,
}).passthrough()
const destinoInterno = z.string().trim().min(1).max(120).regex(/^[a-z][a-z0-9_-]*$/i)
const instante = z.string().datetime({ offset: true })
const fechaVencimiento = z.union([
  z.string().refine(validarFechaCalendario, 'La fecha calendario de vencimiento no es válida.'),
  instante,
])

export const ActividadRecienteSchema = z.object({
  identificador,
  tipo: codigo,
  modulo: codigo,
  titulo: texto,
  descripcion: z.string().max(2000).optional().nullable(),
  referencia: referencia.nullable().optional(),
  fechaHora: instante,
  responsable: responsable.nullable().optional(),
  estado: texto.optional().nullable(),
  contexto: contexto.optional(),
  destinoInterno: destinoInterno.optional(),
}).passthrough()

export const TareaPendienteSchema = z.object({
  identificador,
  titulo: texto,
  descripcion: z.string().max(2000).optional().nullable(),
  modulo: codigo,
  responsable: responsable.nullable().optional(),
  fechaVencimiento: fechaVencimiento.nullable().optional(),
  prioridad: texto.optional().nullable(),
  estado: texto.optional().nullable(),
  pendiente: z.boolean().optional(),
  completada: z.boolean().optional(),
  vencida: z.boolean().optional(),
  referencia: referencia.nullable().optional(),
  contexto: contexto.optional(),
  destinoInterno: destinoInterno.optional(),
}).passthrough()

export const AlertaEmpresarialSchema = z.object({
  identificador,
  tipo: codigo,
  severidad: z.enum(['informativa', 'advertencia', 'critica']),
  titulo: texto,
  descripcion: z.string().max(2000).optional().nullable(),
  modulo: codigo,
  fechaGeneracion: instante,
  estado: texto,
  referencia: referencia.nullable().optional(),
  contexto: contexto.optional(),
  destinoInterno: destinoInterno.optional(),
}).passthrough()

export const ESQUEMAS_OPERACIONES_PANEL = Object.freeze({
  actividades: ActividadRecienteSchema,
  tareas: TareaPendienteSchema,
  alertas: AlertaEmpresarialSchema,
})

export const validarActividadReciente = (valor) => ActividadRecienteSchema.safeParse(valor)
export const validarTareaPendiente = (valor) => TareaPendienteSchema.safeParse(valor)
export const validarAlertaEmpresarial = (valor) => AlertaEmpresarialSchema.safeParse(valor)

