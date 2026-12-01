import { z } from 'zod'
import { PaginaReporteCrmSchema, FiltrosDashboardCrmSchema } from '../contratos/dashboard-crm.contratos'

export const ConfiguracionReporteCrmSchema = z.object({
  pagina: z.number().int().positive().default(1), porPagina: z.number().int().min(1).max(100).default(20),
  orden: z.string().max(80).nullable().default(null), direccion: z.enum(['asc', 'desc']).default('asc'),
  busqueda: z.string().trim().max(120).default(''),
  filtros: FiltrosDashboardCrmSchema.default({}),
}).strict()
export const RespuestaReporteCrmSchema = PaginaReporteCrmSchema
