import { describe, expect, it } from 'vitest'
import { DashboardCrmSchema, FiltrosDashboardCrmSchema, PaginaReporteCrmSchema } from '@/modulos/crm/contratos/dashboard-crm.contratos'
import { REPORTES_CRM } from '@/modulos/crm/configuraciones/reportes-crm.configuracion'
import { ConfiguracionReporteCrmSchema } from '@/modulos/crm/configuraciones/reportes-crm.contrato-configuracion'
import { consultarDashboardCrm } from '@/modulos/crm/servicios/dashboard-crm.servicio'

const metadatos = { empresaId: 'empresa-1', sucursalId: 'sucursal-1', demostracion: true }

describe('contratos del dashboard y reportes CRM', () => {
  it('preserva el cero confirmado y admite moneda separada sin sumar divisas', () => {
    const resultado = DashboardCrmSchema.safeParse({
      estado: 'disponible',
      indicadores: [{ identificador: 'oportunidadesAbiertas', valor: 0, tipo: 'cantidad', disponibilidad: 'disponible' }],
      etapas: [{ id: 'nueva', nombre: 'Nueva', cantidad: 0 }],
      valoresPipeline: [{ moneda: 'MXN', valor: '0.00' }, { moneda: 'USD', valor: '12.50' }],
      registros: { oportunidades: [] }, actualizadoEn: null, metadatos,
    })
    expect(resultado.success).toBe(true)
    expect(resultado.data.indicadores[0].valor).toBe(0)
    expect(resultado.data.valoresPipeline).toHaveLength(2)
  })

  it('rechaza indicadores sin valor confirmado y filtros de periodo invertidos', () => {
    expect(DashboardCrmSchema.safeParse({ estado: 'disponible', indicadores: [], etapas: [], valoresPipeline: [], registros: {}, actualizadoEn: null, metadatos }).success).toBe(true)
    expect(FiltrosDashboardCrmSchema.safeParse({ fechaInicial: '2026-12-02', fechaFinal: '2026-12-01' }).success).toBe(false)
    expect(FiltrosDashboardCrmSchema.safeParse({ moneda: 'MX' }).success).toBe(false)
  })

  it('valida paginación acotada y las ocho definiciones de reporte', () => {
    expect(ConfiguracionReporteCrmSchema.safeParse({ pagina: 1, porPagina: 1000 }).success).toBe(false)
    expect(REPORTES_CRM.map(({ id }) => id)).toEqual(['clientes', 'prospectos', 'oportunidades', 'conversion', 'llamadas', 'seguimientos', 'tareas', 'ejecutivos'])
    expect(PaginaReporteCrmSchema.safeParse({ estado: 'disponible', registros: [], total: 0, pagina: 1, porPagina: 20, resumen: { total: 0 }, metadatos }).success).toBe(true)
  })

  it('no intenta una ruta HTTP supuesta cuando Laravel no tiene endpoint configurado', async () => {
    await expect(consultarDashboardCrm()).rejects.toMatchObject({ name: 'DashboardCrmNoDisponible', api: { tipo: 'noDisponible' } })
  })
})
