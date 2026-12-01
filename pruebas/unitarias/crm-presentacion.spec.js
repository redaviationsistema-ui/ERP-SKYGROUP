// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils'
import { h } from 'vue'
import { Chart } from 'chart.js'
import GraficoBase from '@/modulos/panel/componentes/graficos/GraficoBase.vue'
import { createPinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import { createMemoryHistory, createRouter } from 'vue-router'
import { expect, it, vi } from 'vitest'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import mensajes from '@/idiomas/es-MX.json'
import { rutaCrm } from '@/modulos/crm/rutas'
import NavegacionSeccionesCrm from '@/modulos/crm/componentes/NavegacionSeccionesCrm.vue'
import FiltrosReporteCrm from '@/modulos/crm/componentes/FiltrosReporteCrm.vue'
import { etiquetarDatosGraficoCrm } from '@/modulos/crm/utilidades/etiquetasGraficosCrm'
import { useDashboardCrm } from '@/modulos/crm/composables/useDashboardCrm'
import { consultarDashboardCrm } from '@/modulos/crm/servicios/dashboard-crm.servicio'

vi.mock('@/modulos/crm/servicios/dashboard-crm.servicio', () => ({ consultarDashboardCrm: vi.fn() }))

vi.mock('chart.js', async (importar) => {
  const modulo = await importar()
  class GraficoSimulado {
    static register() {}
    static getChart() {}
    constructor(_, configuracion) {
      Object.assign(this, { config: configuracion, data: configuracion.data, options: configuracion.options })
      GraficoSimulado.instancia = this
    }
    destroy() {}
    update() {}
  }
  return { ...modulo, Chart: GraficoSimulado }
})

function prepararSesion() {
  const pinia = createPinia()
  const i18n = createI18n({ legacy: false, locale: 'es-MX', messages: { 'es-MX': mensajes } })
  const sesion = useAlmacenSesion(pinia)
  sesion.estado = 'autenticada'
  sesion.sesion = { autenticada: true, contextoEmpresarial: { empresaId: 'erp', sucursalId: 'central', zonaHoraria: 'America/Mexico_City' } }
  sesion.usuario = { id: 'operador', permisos: ['crm.consultar'], roles: [] }
  return { pinia, i18n, sesion }
}

it('oculta enlaces sin permiso y marca la ruta específica entre rutas existentes', async () => {
  const { pinia, i18n, sesion } = prepararSesion()
  const vista = { render: () => null }
  const router = createRouter({ history: createMemoryHistory(), routes: [{
    ...rutaCrm, component: vista, children: rutaCrm.children.map((ruta) => ({ ...ruta, component: vista })),
  }] })
  await router.push({ name: 'crm' })
  const componente = mount(NavegacionSeccionesCrm, { global: { plugins: [pinia, i18n, router] } })
  try {
    expect(componente.find('[data-grupo="cotizaciones"]').exists()).toBe(false)
    expect(componente.find('a[href="/crm/lineas-negocio"]').exists()).toBe(false)
    expect(componente.find('a[href="/crm/tareas/asignaciones"]').exists()).toBe(false)
    await router.push({ name: 'crm-tareas-mias' })
    expect(componente.get('[aria-current="page"]').attributes('href')).toBe('/crm/tareas/mis-tareas')
    expect(componente.findAll('button[aria-expanded="true"]')).toHaveLength(1)
    sesion.usuario = { ...sesion.usuario, permisos: [...sesion.usuario.permisos, 'crm.cotizaciones.consultar'] }
    await flushPromises()
    await componente.get('[data-grupo="cotizaciones"]').trigger('click')
    expect(componente.findAll('button[aria-expanded="true"]')).toHaveLength(1)
    expect(componente.get('a[href="/crm/cotizaciones"]').isVisible()).toBe(true)
  } finally { componente.unmount() }
})

it('traduce estados y conserva nombres autorizados sin exponer códigos desconocidos ni cambiar cantidades', () => {
  const { i18n } = prepararSesion()
  const traducir = { t: i18n.global.t, te: i18n.global.te }
  expect(etiquetarDatosGraficoCrm('llamadasEstado', [{ id: 'enCurso', nombre: 'enCurso', cantidad: 2 }], traducir)[0].nombre).toBe('En curso')
  expect(etiquetarDatosGraficoCrm('tareasEstado', [{ id: 'enProceso', nombre: 'enProceso', cantidad: 1 }], traducir)[0].nombre).toBe('En proceso')
  expect(etiquetarDatosGraficoCrm('oportunidadesCategoria', [
    { id: 'categoria-demo-1', nombre: 'categoria-demo-1', cantidad: 0 },
    { id: 'catalogo-B', nombre: 'Operación autorizada', cantidad: 2 },
    { id: 'categoria-demo-2', nombre: 'categoria-demo-2', cantidad: 1 },
  ], traducir).map(({ nombre, cantidad }) => [nombre, cantidad])).toEqual([
    ['Etiqueta no disponible (1)', 0], ['Operación autorizada', 2], ['Etiqueta no disponible (2)', 1],
  ])
})

it('mantiene filtros provisionales y hace una sola consulta por aplicar o actualizar', async () => {
  const { pinia, i18n } = prepararSesion()
  vi.mocked(consultarDashboardCrm).mockResolvedValue({ estado: 'disponible' })
  const componente = mount({
    setup() {
      const dashboard = useDashboardCrm()
      return () => h(FiltrosReporteCrm, {
        modelo: dashboard.filtrosProvisionales.value, compacto: true, abierto: true,
        deshabilitado: dashboard.cargando.value,
        'onActualizar:modelo': (cambio) => Object.assign(dashboard.filtrosProvisionales.value, cambio),
        onAplicar: dashboard.aplicarFiltros, onActualizar: dashboard.actualizar,
      })
    },
  }, { global: { plugins: [pinia, i18n], stubs: { SelectorPeriodo: true } } })
  try {
    await flushPromises()
    expect(consultarDashboardCrm).toHaveBeenCalledTimes(1)
    await componente.get('.filtros-reporte-crm__avanzados input[type=text]').setValue('USD')
    expect(consultarDashboardCrm).toHaveBeenCalledTimes(1)
    expect(componente.findAll('button[type=submit]')).toHaveLength(1)
    await componente.get('form').trigger('submit')
    await flushPromises()
    expect(consultarDashboardCrm).toHaveBeenCalledTimes(2)
    expect(consultarDashboardCrm.mock.calls.at(-1)[0]).toMatchObject({ moneda: 'USD' })
    await componente.get('.filtros-reporte-crm__avanzados input[type=text]').setValue('MXN')
    await componente.get('.filtros-reporte-crm__actualizar').trigger('click')
    await flushPromises()
    expect(consultarDashboardCrm).toHaveBeenCalledTimes(3)
    expect(consultarDashboardCrm.mock.calls.at(-1)[0]).toMatchObject({ moneda: 'USD' })
  } finally { componente.unmount() }
})

it('mantiene ejes enteros y actualiza el contraste del gráfico al cambiar el tema efectivo', async () => {
  const { pinia, i18n } = prepararSesion()
  const raiz = document.documentElement
  raiz.style.setProperty('--erp-color-texto', '#202020')
  const componente = mount(GraficoBase, { global: { plugins: [pinia, i18n] }, props: {
    compacto: true, tipo: 'barras', titulo: 'Registros', etiquetaAccesible: 'Registros', etiquetas: ['Nueva'],
    series: [{ etiqueta: 'Registros', tipoDato: 'cantidad', valores: [2], valoresOriginales: [2] }],
  } })
  try {
    await flushPromises()
    expect(Chart.instancia.options.scales.y.ticks).toMatchObject({ precision: 0, color: '#202020' })
    raiz.style.setProperty('--erp-color-texto', '#f5f5f5')
    raiz.classList.add('tema-oscuro')
    await flushPromises()
    expect(Chart.instancia.options.plugins.legend.labels.color).toBe('#f5f5f5')
    expect(Chart.instancia.data.datasets[0].data).toEqual([2])
  } finally {
    componente.unmount()
    raiz.classList.remove('tema-oscuro')
    raiz.style.removeProperty('--erp-color-texto')
  }
})
