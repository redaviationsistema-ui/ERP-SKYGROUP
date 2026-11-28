// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import { CATALOGO_ICONOS, obtenerIcono } from '@/compartido/constantes/iconos'

describe('catálogo semántico de iconos', () => {
  it('incluye los 17 módulos empresariales', () => {
    expect(Object.keys(CATALOGO_ICONOS.modulos)).toHaveLength(17)
    for (const nombre of ['autenticacion', 'panel', 'crm', 'ventas', 'inventario', 'compras', 'finanzas', 'facturacion', 'recursosHumanos', 'proyectos', 'activos', 'documentacion', 'reportes', 'administracion', 'configuracion', 'plataforma', 'pdf']) {
      expect(typeof obtenerIcono(`modulos.${nombre}`)).toBe('function')
    }
  })

  it('resuelve las 19 acciones semánticas', () => {
    expect(Object.keys(CATALOGO_ICONOS.acciones)).toHaveLength(19)
    for (const nombre of ['agregar', 'editar', 'eliminar', 'consultar', 'buscar', 'filtrar', 'guardar', 'descargar', 'importar', 'exportar', 'imprimir', 'actualizar', 'cerrar', 'cancelar', 'confirmar', 'regresar', 'siguiente', 'menu', 'opciones']) {
      expect(typeof obtenerIcono(nombre)).toBe('function')
    }
  })

  it('resuelve los nueve estados', () => {
    expect(Object.keys(CATALOGO_ICONOS.estados)).toHaveLength(9)
    for (const nombre of ['correcto', 'advertencia', 'error', 'informacion', 'pendiente', 'restringido', 'cargando', 'cancelado', 'desconocido']) {
      expect(typeof obtenerIcono(`estados.${nombre}`)).toBe('function')
    }
  })

  it('resuelve un icono diferente para cada modo de tema', () => {
    const iconos = ['claro', 'oscuro', 'automatico'].map((tema) => obtenerIcono(`temas.${tema}`))
    expect(new Set(iconos).size).toBe(3)
    expect(iconos).not.toContain(CATALOGO_ICONOS.estados.desconocido)
  })

  it('devuelve un icono de respaldo para nombres desconocidos o inválidos', () => {
    const respaldo = CATALOGO_ICONOS.estados.desconocido
    expect(obtenerIcono('noExiste')).toBe(respaldo)
    expect(obtenerIcono('modulos.noExiste')).toBe(respaldo)
    expect(obtenerIcono(null)).toBe(respaldo)
  })

  it('mantiene inmutables el catálogo y sus grupos', () => {
    expect(Object.isFrozen(CATALOGO_ICONOS)).toBe(true)
    for (const grupo of Object.values(CATALOGO_ICONOS)) expect(Object.isFrozen(grupo)).toBe(true)
  })
})

describe('IconoBase', () => {
  it('aplica tamaño, grosor, color heredado y atributos accesibles del SVG', () => {
    const wrapper = mount(IconoBase, {
      props: { nombre: 'panel', tamano: 32, grosor: 2.5, decorativo: false, etiqueta: 'Panel de control' },
    })
    const svg = wrapper.get('svg')

    expect(svg.attributes('width')).toBe('32')
    expect(svg.attributes('height')).toBe('32')
    expect(svg.attributes('stroke-width')).toBe('2.5')
    expect(svg.attributes('stroke')).toBe('currentColor')
    expect(svg.attributes('role')).toBe('img')
    expect(svg.attributes('aria-label')).toBe('Panel de control')
    expect(svg.attributes('focusable')).toBe('false')
  })

  it('oculta los iconos decorativos y no crea un punto de foco', () => {
    const wrapper = mount(IconoBase, { props: { nombre: 'guardar' } })
    const svg = wrapper.get('svg')

    expect(svg.attributes('aria-hidden')).toBe('true')
    expect(svg.attributes('role')).toBeUndefined()
    expect(svg.attributes('aria-label')).toBeUndefined()
    expect(svg.attributes('focusable')).toBe('false')
    expect(svg.attributes('tabindex')).toBeUndefined()
    expect(svg.element.tabIndex).toBe(-1)
  })

  it('exige etiqueta en iconos informativos y omite el SVG inválido', () => {
    const advertencia = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(IconoBase, { props: { nombre: 'correcto', decorativo: false } })

    expect(wrapper.find('svg').exists()).toBe(false)
    expect(advertencia).toHaveBeenCalledWith('[IconoBase] Los iconos informativos requieren una etiqueta accesible no vacía.')
    advertencia.mockRestore()
  })

  it('actualiza reactivamente el componente cuando cambia nombre', async () => {
    const wrapper = mount(IconoBase, { props: { nombre: 'panel' } })
    const svgInicial = wrapper.get('svg').html()

    await wrapper.setProps({ nombre: 'ventas' })

    expect(wrapper.get('svg').html()).not.toBe(svgInicial)
  })
})
