import { z } from 'zod'
import { RequisitosAutorizacionSchema } from '@/compartido/contratos/autorizacion.contratos'
import { ESTADOS_INDICADOR, IndicadorSchema, PeriodoIndicadorSchema } from './indicadores.contratos'

const identificador = z.union([z.string().trim().min(1).max(160), z.number().finite()])
const contexto = z.object({
  empresaId: identificador,
  sucursalId: identificador.nullable().optional(),
}).passthrough()

export const OperacionPendienteResumenSchema = z.object({
  identificador: z.union([z.string().trim().min(1).max(160), z.number().finite()]),
  titulo: z.string().trim().min(1).max(300),
  moduloId: z.string().trim().min(1).max(80).optional(),
}).passthrough()

export const ResumenModuloSchema = z.object({
  identificador: z.string().trim().min(1).max(80).regex(/^[a-z][a-z0-9-]*$/),
  indicadores: z.array(IndicadorSchema).optional(),
  operacionesPendientes: z.array(OperacionPendienteResumenSchema).optional(),
  disponibilidad: z.enum(ESTADOS_INDICADOR).optional(),
  periodo: PeriodoIndicadorSchema.nullable().optional(),
  actualizadoEn: z.string().datetime({ offset: true }).nullable().optional(),
  contexto: contexto.optional(),
  requisitosAutorizacion: RequisitosAutorizacionSchema.optional(),
  parcial: z.boolean().optional(),
  demostracion: z.boolean().optional(),
}).passthrough()

export const validarResumenModulo = (valor) => ResumenModuloSchema.safeParse(valor)
