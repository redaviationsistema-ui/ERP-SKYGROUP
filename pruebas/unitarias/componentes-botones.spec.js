// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import PrimeVue from 'primevue/config'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import BotonIcono from '@/compartido/componentes/botones/BotonIcono.vue'
import BarraAcciones from '@/compartido/componentes/botones/BarraAcciones.vue'
import { montarComponente } from '../utilidades/montarComponente'

async function montarBoton(componente, opciones = {}) {
  return montarComponente(componente, { complementos: [PrimeVue], ...opciones })
}

describe('BotonBase', () => {
  it('renderiza etiqueta e icono semántico y emite el evento original', async () => {
    const { wrapper } = await montarBoton(BotonBase, {
      props: { etiqueta: 'Guardar', icono: 'guardar' },
    })
    const boton = wrapper.get('button')
    expect(boton.text()).toContain('Guardar')
    expect(boton.find('svg').exists()).toBe(true)
    await boton.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
    expect(wrapper.emitted('click')[0][0]).toBeInstanceOf(MouseEvent)
  })

  it('aplica variantes, apariencias, tamaños y reenvía atributos accesibles', async () => {
    const { wrapper } = await montarBoton(BotonBase, {
      props: { etiqueta: 'Consultar', variante: 'informacion', apariencia: 'contorno', tamano: 'pequeno' },
      attrs: { 'aria-label': 'Consultar registro', title: 'Consulta' },
    })
    const boton = wrapper.get('button')
    expect(boton.attributes('aria-label')).toBe('Consultar registro')
    expect(boton.attributes('title')).toBe('Consulta')
    expect(boton.classes()).toContain('p-button-outlined')
    expect(boton.classes().join(' ')).toMatch(/p-button-info/)
  })

  it('acepta contenido de slot, tipo submit o reset y ancho completo', async () => {
    const contenido = defineComponent({ render: () => h('strong', 'Confirmar cambios') })
    const { wrapper } = await montarBoton(BotonBase, {
      props: { tipo: 'submit', anchoCompleto: true },
      slots: { default: () => h(contenido) },
    })
    expect(wrapper.get('button').attributes('type')).toBe('submit')
    expect(wrapper.text()).toContain('Confirmar cambios')
    expect(wrapper.get('button').classes()).toContain('boton-base--ancho-completo')
    await wrapper.setProps({ tipo: 'reset' })
    expect(wrapper.get('button').attributes('type')).toBe('reset')
  })

  it('bloquea el evento cuando está deshabilitado o cargando', async () => {
    const { wrapper } = await montarBoton(BotonBase, { props: { etiqueta: 'Enviar', deshabilitado: true } })
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('click')).toBeUndefined()
    await wrapper.setProps({ deshabilitado: false, cargando: true })
    expect(wrapper.get('button').attributes('disabled')).toBeDefined()
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('click')).toBeUndefined()
  })
})

describe('BotonIcono', () => {
  it('requiere nombre accesible, icono del catálogo y emite click', async () => {
    const { wrapper } = await montarBoton(BotonIcono, {
      props: { icono: 'editar', etiqueta: 'Editar cliente' },
    })
    const boton = wrapper.get('button')
    expect(boton.attributes('aria-label')).toBe('Editar cliente')
    expect(boton.attributes('title')).toBe('Editar cliente')
    expect(boton.find('svg').exists()).toBe(true)
    await boton.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })

  it('no emite acciones mientras está cargando o deshabilitado', async () => {
    const { wrapper } = await montarBoton(BotonIcono, {
      props: { icono: 'eliminar', etiqueta: 'Eliminar', cargando: true },
    })
    expect(wrapper.get('button').attributes('disabled')).toBeDefined()
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('click')).toBeUndefined()
  })
})

describe('BarraAcciones', () => {
  it('agrupa acciones principales y secundarias con alineación configurable', async () => {
    const { wrapper } = await montarBoton(BarraAcciones, {
      props: { alineacion: 'entre' },
      slots: {
        primarias: '<button>Guardar</button>',
        secundarias: '<button>Cancelar</button>',
      },
    })
    expect(wrapper.get('[role="group"]').classes()).toContain('barra-acciones--entre')
    expect(wrapper.get('.barra-acciones__grupo--principal').text()).toContain('Guardar')
    expect(wrapper.get('.barra-acciones__grupo--secundario').text()).toContain('Cancelar')
  })

  it('admite acciones por el slot predeterminado', async () => {
    const { wrapper } = await montarBoton(BarraAcciones, { slots: { default: '<button>Aplicar</button>' } })
    expect(wrapper.text()).toContain('Aplicar')
  })
})
