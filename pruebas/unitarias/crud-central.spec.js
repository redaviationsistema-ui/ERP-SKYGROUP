// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import PrimeVue from 'primevue/config'
import PaginaCrud from '@/compartido/componentes/crud/PaginaCrud.vue'
import { prepararConfiguracionCrud } from '@/compartido/contratos/crud.contratos'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { montarComponente } from '../utilidades/montarComponente'

globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} })

describe('motor CRUD centralizado', () => {
  it('prepara una configuración reutilizable sin crear endpoints adicionales', () => {
    const servicio = { consultar: () => Promise.resolve() }
    const configuracion = prepararConfiguracionCrud({
      id: 'registros',
      servicio,
      operaciones: ['listar', 'consultar', 'crear'],
      rutas: { listado: '/registros', crear: '/registros/nuevo', editar: '/registros/:id/editar', detalle: '/registros/:id' },
      propiedadIdentificador: 'clave',
      columnas: [{ identificador: 'nombre', campo: 'nombre', claveTitulo: 'tabla.nombre' }],
    })
    expect(configuracion.id).toBe('registros')
    expect(configuracion.propiedadIdentificador).toBe('clave')
    expect(configuracion.columnas).toHaveLength(1)
  })

  it('rechaza configuraciones CRUD incompletas', () => {
    expect(() => prepararConfiguracionCrud(null)).toThrow(TypeError)
    expect(() => prepararConfiguracionCrud({ id: 'registros' })).toThrow(TypeError)
  })

  it('monta PaginaCrud con encabezado y contenido independiente', async () => {
    const anfitrion = defineComponent({
      setup: () => () => h(PaginaCrud, {
        claveTitulo: 'tabla.registros',
        datos: [{ id: 0 }],
      }, {
        default: () => h('p', 'Contenido CRUD'),
      }),
    })
    const { wrapper } = await montarComponente(anfitrion, {
      complementos: [PrimeVue],
      internacionalizacion: crearI18nPrueba(),
      pinia: crearPiniaPrueba(),
    })
    expect(wrapper.text()).toContain('Registros')
    expect(wrapper.text()).toContain('Contenido CRUD')
  })
})
