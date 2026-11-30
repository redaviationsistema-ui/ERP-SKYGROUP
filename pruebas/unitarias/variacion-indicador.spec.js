// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import VariacionIndicador from '@/modulos/panel/componentes/indicadores/VariacionIndicador.vue'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { montarComponente } from '../utilidades/montarComponente'

async function montar(propiedades = {}) {
  return montarComponente(VariacionIndicador, {
    props: propiedades,
    pinia: crearPiniaPrueba(),
    internacionalizacion: crearI18nPrueba(),
  })
}

describe('VariacionIndicador', () => {
  it('mantiene estilo neutral para una subida sin criterio empresarial', async () => {
    const { wrapper } = await montar({ variacionAbsoluta: '10', tipo: 'cantidad', unidad: 'unidades' })
    expect(wrapper.get('[data-testid="variacion-indicador"]').classes()).toContain('variacion-indicador--neutral')
    expect(wrapper.text()).toContain('Aumento')
    expect(wrapper.text()).toContain('10')
    expect(wrapper.text()).toContain('no determina por sí misma')
  })

  it('traduce porcentajes directos y fraccionarios una sola vez', async () => {
    const { wrapper } = await montar({ variacionPorcentual: '0.08', convencionPorcentual: 'fraccion' })
    expect(wrapper.text()).toContain('8 %')
  })

  it('oculta valores comparativos cuando las monedas no coinciden', async () => {
    const { wrapper } = await montar({
      variacionAbsoluta: '100',
      valorPeriodoAnterior: '900',
      tipo: 'monetario',
      moneda: 'MXN',
      monedaPeriodoAnterior: 'USD',
      monedaVariacion: 'MXN',
    })
    expect(wrapper.text()).toContain('las monedas no coinciden')
    expect(wrapper.text()).not.toContain('900')
    expect(wrapper.text()).not.toContain('100')
  })

  it('muestra comparativa no disponible cuando periodo anterior es cero y falta variación válida', async () => {
    const { wrapper } = await montar({ valorPeriodoAnterior: '0', tipo: 'cantidad' })
    expect(wrapper.text()).toContain('Sin información comparativa')
    expect(wrapper.text()).not.toContain('Aumento')
  })
})
