// @vitest-environment jsdom
import { expect, it } from 'vitest'
import { interpolarDecimal } from '@/compartido/composables/useContadorAnimado'
import { mount } from '@vue/test-utils'
import ContenedorAnimado from '@/compartido/componentes/animaciones/ContenedorAnimado.vue'

it('interpola con precisión decimal y conserva los valores finales y ausentes', () => {
  expect(interpolarDecimal('-10.25', '2.75', .5)).toBe('-3.75')
  expect(interpolarDecimal('9007199254740993.01', '9007199254740993.03', .5)).toBe('9007199254740993.02')
  expect(interpolarDecimal('-4', '-8.00', 1)).toBe('-8.00')
  expect(interpolarDecimal('14', null, .5)).toBeNull()
  expect(interpolarDecimal(null, '12.40', .5)).toBe('12.40')
})

it('mantiene el elemento, la semántica y el texto al desactivar una entrada', async () => {
  const componente = mount(ContenedorAnimado, {
    props: { etiqueta: 'h2', animacion: 'text-reveal' },
    slots: { default: 'Título completo' },
  })
  const anterior = componente.get('h2').element
  expect(componente.attributes('data-movimiento')).toBe('text-reveal')
  await componente.setProps({ activo: false })
  expect(componente.get('h2').element).toBe(anterior)
  expect(componente.text()).toBe('Título completo')
  expect(componente.attributes('data-movimiento')).toBeUndefined()
  componente.unmount()
})
