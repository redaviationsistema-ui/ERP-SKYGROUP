import { z } from 'zod'
import { DashboardCrmSchema, FiltrosDashboardCrmSchema } from '../contratos/dashboard-crm.contratos'

export const DEFINICION_DASHBOARD_CRM = Object.freeze({
  endpoint: null,
  permiso: Object.freeze({ permiso: 'crm.consultar', alcanceEmpresarial: 'empresa' }),
  filtros: FiltrosDashboardCrmSchema,
  respuesta: DashboardCrmSchema,
  consultaConsolidada: true,
})

export const RespuestaDashboardCrmSchema = z.object({ datos: DashboardCrmSchema, estado: z.number().int().optional() })
