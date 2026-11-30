// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import GraficoBase from '@/modulos/panel/componentes/graficos/GraficoBase.vue'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { montarComponente } from '../utilidades/montarComponente'

const doblesChart = vi.hoisted(() => ({ instancias: [] }))

vi.mock('chart.js', () => {
  class ChartFalso {
    static register = vi.fn()
    static getChart = vi.fn(() => null)

    constructor(canvas, configuracion) {
      this.canvas = canvas
      this.config = configuracion
      this.data = configuracion.data
      this.options = configuracion.options
      this.update = vi.fn()
      this.destroy = vi.fn()
      doblesChart.instancias.push(this)
    }
  }

  return {
    Chart: ChartFalso,
    ArcElement: class {},
    BarController: class {},
    BarElement: class {},
    CategoryScale: class {},
    DoughnutController: class {},
    Legend: class {},
    LinearScale: class {},
    LineController: class {},
    LineElement: class {},
    PointElement: class {},
    Tooltip: class {},
  }
})

const propiedadesBase = {
  tipo: 'linea',
  etiquetas: ['Semana 1'],
  series: [{ etiqueta: 'Ventas', valores: [0], valoresOriginales: ['0.00'], tipoDato: 'monetario', moneda: 'MXN' }],
  filas: [{ serie: 'Ventas', etiqueta: 'Semana 1', valor: '0.00', tipoDato: 'monetario', moneda: 'MXN' }],
  titulo: 'Ventas empresariales',
  etiquetaAccesible: 'Ventas empresariales, evolución semanal',
}

beforeEach(() => { doblesChart.instancias.length = 0 })

describe('GraficoBase y ciclo de Chart.js', () => {
  it('crea una instancia por canvas, actualiza datos y destruye al cambiar de tipo', async () => {
    const { wrapper } = await montarComponente(GraficoBase, {
      props: propiedadesBase,
      pinia: crearPiniaPrueba(),
      internacionalizacion: crearI18nPrueba(),
    })
    await flushPromises()
    expect(doblesChart.instancias).toHaveLength(1)
    const primera = doblesChart.instancias[0]
    expect(primera.data.datasets[0].valoresOriginales).toEqual(['0.00'])

    await wrapper.setProps({ series: [{ ...propiedadesBase.series[0], valores: [15], valoresOriginales: ['15.00'] }] })
    await flushPromises()
    expect(primera.update).toHaveBeenCalled()

    await wrapper.setProps({ tipo: 'barras' })
    await flushPromises()
    expect(primera.destroy).toHaveBeenCalledTimes(1)
    expect(doblesChart.instancias).toHaveLength(2)
    const segunda = doblesChart.instancias[1]
    expect(segunda.config.type).toBe('bar')
    wrapper.unmount()
    expect(segunda.destroy).toHaveBeenCalledTimes(1)
  })

  it('ofrece una tabla de datos accesible por teclado junto al lienzo', async () => {
    const { wrapper } = await montarComponente(GraficoBase, {
      props: propiedadesBase,
      pinia: crearPiniaPrueba(),
      internacionalizacion: crearI18nPrueba(),
    })
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toContain('evolución semanal')
    expect(wrapper.get('summary').text()).toBe('Consultar datos en tabla')
    expect(wrapper.get('table').text()).toContain('0.00')
  })
})
