// @vitest-environment jsdom
import { expect, it } from 'vitest'
import ContenedorPrincipal from '@/layouts/componentes/ContenedorPrincipal.vue'
import ContenedorPagina from '@/layouts/componentes/ContenedorPagina.vue'
import PiePagina from '@/layouts/componentes/PiePagina.vue'
import { montarComponente } from '../utilidades/montarComponente'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'

it('define el destino estable de salto, recibe contenido y reinicia su desplazamiento', async () => {
  const { wrapper } = await montarComponente(ContenedorPrincipal, {
    attachTo: document.body,
    slots: { default: '<h1>Contenido</h1>' },
  })
  const main = wrapper.get('main')
  expect(main.attributes()).toMatchObject({ id: 'contenido-principal', tabindex: '-1' })
  expect(main.get('h1').text()).toBe('Contenido')
  main.element.scrollTop = 200
  wrapper.vm.restablecerDesplazamiento()
  wrapper.vm.enfocar()
  expect(main.element.scrollTop).toBe(0)
  expect(document.activeElement).toBe(main.element)
})

it('permite limitar el ancho de la página y conservar sus secciones', async () => {
  const { wrapper } = await montarComponente(ContenedorPagina, {
    props: { anchoMaximo: '48rem' },
    slots: { default: '<section>Sección de prueba</section>' },
  })
  expect(wrapper.element.style.maxInlineSize).toBe('48rem')
  expect(wrapper.get('section').text()).toBe('Sección de prueba')
})

it('localiza la identidad del pie y recibe información y contenido adicional', async () => {
  const { wrapper } = await montarComponente(PiePagina, {
    internacionalizacion: crearI18nPrueba({ idioma: 'en-US' }),
    props: { informacion: 'System information' },
    slots: { default: '<span>Contenido adicional</span>' },
  })
  expect(wrapper.get('footer').text()).toContain('Enterprise ERP')
  expect(wrapper.text()).toContain('System information')
  expect(wrapper.text()).toContain('Contenido adicional')
})
