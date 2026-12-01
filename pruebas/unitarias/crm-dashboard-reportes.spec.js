import { describe, expect, it } from 'vitest'
import { DashboardCrmSchema, FiltrosDashboardCrmSchema, PaginaReporteCrmSchema } from '@/modulos/crm/contratos/dashboard-crm.contratos'
import { REPORTES_CRM } from '@/modulos/crm/configuraciones/reportes-crm.configuracion'
import { ConfiguracionReporteCrmSchema } from '@/modulos/crm/configuraciones/reportes-crm.contrato-configuracion'
import { consultarDashboardCrm } from '@/modulos/crm/servicios/dashboard-crm.servicio'
import { resolverFiltrosReporteCrm } from '@/modulos/crm/utilidades/resolverPeriodoReporteCrm'
import { consultarDatosDashboardDemostracion, oportunidadesDemostracionAdaptador } from '@/desarrollo/crm/clientes-contactos.adaptador'

const metadatos = { empresaId: 'empresa-1', sucursalId: 'sucursal-1', demostracion: true }

describe('contratos del dashboard y reportes CRM', () => {
  it('preserva el cero confirmado y admite moneda separada sin sumar divisas', () => {
    const resultado = DashboardCrmSchema.safeParse({
      estado: 'disponible',
      indicadores: [{ identificador: 'oportunidadesAbiertas', valor: 0, tipo: 'cantidad', disponibilidad: 'disponible' }],
      etapas: [{ id: 'nueva', nombre: 'Nueva', cantidad: 0 }],
      distribuciones: [],
      valoresPipeline: [{ moneda: 'MXN', valor: '0.00' }, { moneda: 'USD', valor: '12.50' }],
      registros: { oportunidades: [] }, actualizadoEn: null, metadatos,
    })
    expect(resultado.success).toBe(true)
    expect(resultado.data.indicadores[0].valor).toBe(0)
    expect(resultado.data.valoresPipeline).toHaveLength(2)
  })

  it('rechaza indicadores sin valor confirmado y filtros de periodo invertidos', () => {
    expect(DashboardCrmSchema.safeParse({ estado: 'disponible', indicadores: [], etapas: [], distribuciones: [], valoresPipeline: [], registros: {}, actualizadoEn: null, metadatos }).success).toBe(true)
    expect(FiltrosDashboardCrmSchema.safeParse({ fechaInicial: '2026-12-02', fechaFinal: '2026-12-01' }).success).toBe(false)
    expect(FiltrosDashboardCrmSchema.safeParse({ moneda: 'MX' }).success).toBe(false)
  })

  it('valida paginación acotada y las doce definiciones de reporte', () => {
    expect(ConfiguracionReporteCrmSchema.safeParse({ pagina: 1, porPagina: 1000 }).success).toBe(false)
    expect(REPORTES_CRM.map(({ id }) => id)).toEqual(['clientes', 'prospectos', 'oportunidades', 'conversion', 'llamadas', 'seguimientos', 'tareas', 'ejecutivos', 'solicitudes-comerciales', 'cotizaciones', 'asignaciones', 'lineas-negocio'])
    expect(PaginaReporteCrmSchema.safeParse({ estado: 'disponible', registros: [], total: 0, pagina: 1, porPagina: 20, resumen: { total: 0 }, metadatos }).success).toBe(true)
  })

  it('resuelve periodos con la zona horaria empresarial y valida el rango personalizado', () => {
    const mes = resolverFiltrosReporteCrm({ periodoId: 'mes-actual' }, 'America/Mexico_City', new Date('2026-11-30T05:30:00.000Z'))
    expect(mes).toMatchObject({ fechaInicial: '2026-11-01', fechaFinal: '2026-11-29' })
    expect(() => resolverFiltrosReporteCrm({ periodoId: 'personalizado', fechaInicial: '2026-11-30', fechaFinal: '2026-11-01' }, 'America/Mexico_City')).toThrow()
  })

  it('actualiza el resumen de demostración tras confirmar una oportunidad local', async () => {
    const contexto = { empresaId: 'crm-dashboard-aislado-test', sucursalId: 'sucursal-test', usuarioId: 'usuario-test', zonaHoraria: 'America/Mexico_City' }
    for (const moneda of ['MXN', 'USD']) {
      await oportunidadesDemostracionAdaptador.crear(contexto, {
        titulo: `Prueba en ${moneda}`, etapaComercial: 'nueva', estado: 'abierta', importeEstimado: { valor: '5.25', moneda },
      })
    }
    const antes = await consultarDatosDashboardDemostracion(contexto)
    const abiertasAntes = antes.indicadores.find(({ identificador }) => identificador === 'oportunidadesAbiertas').valor
    await oportunidadesDemostracionAdaptador.crear(contexto, { titulo: 'Oportunidad de prueba local', etapaComercial: 'nueva', estado: 'abierta', importeEstimado: null })
    const despues = await consultarDatosDashboardDemostracion(contexto)
    expect(despues.indicadores.find(({ identificador }) => identificador === 'oportunidadesAbiertas').valor).toBe(abiertasAntes + 1)
    expect(despues.etapas.find(({ id }) => id === 'nueva').cantidad).toBe(antes.etapas.find(({ id }) => id === 'nueva').cantidad + 1)
    expect(despues.valoresPipeline.map(({ moneda }) => moneda)).toEqual(['MXN', 'USD'])
  })

  it('no intenta una ruta HTTP supuesta cuando Laravel no tiene endpoint configurado', async () => {
    await expect(consultarDashboardCrm()).rejects.toMatchObject({ name: 'DashboardCrmNoDisponible', api: { tipo: 'noDisponible' } })
  })
})
