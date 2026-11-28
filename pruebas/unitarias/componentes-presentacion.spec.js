// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { montarComponente } from '../utilidades/montarComponente'
import EstadoBase from '@/compartido/componentes/estados/EstadoBase.vue'
import EncabezadoPagina from '@/compartido/componentes/estructura/EncabezadoPagina.vue'
import SeccionBase from '@/compartido/componentes/estructura/SeccionBase.vue'
import TarjetaBase from '@/compartido/componentes/tarjetas/TarjetaBase.vue'
import TarjetaIndicador from '@/compartido/componentes/tarjetas/TarjetaIndicador.vue'

describe('TarjetaBase', () => {
  it('presenta título, subtítulo, acciones, contenido y pie con encabezado accesible', async () => {
    const { wrapper } = await montarComponente(TarjetaBase, {
      props: { titulo: 'Clientes', subtitulo: 'Resumen' },
      slots: { acciones: '<button>Agregar</button>', default: '<p>Contenido</p>', pie: '<small>Actualizado</small>' },
    })
    expect(wrapper.get('article').attributes('aria-labelledby')).toBeTruthy()
    expect(wrapper.get('h2').text()).toBe('Clientes')
    expect(wrapper.text()).toContain('Resumen')
    expect(wrapper.text()).toContain('Agregar')
    expect(wrapper.text()).toContain('Contenido')
    expect(wrapper.text()).toContain('Actualizado')
  })

  it('omite el encabezado y pie cuando no hay contenido para esos slots', async () => {
    const { wrapper } = await montarComponente(TarjetaBase, { slots: { default: '<p>Solo contenido</p>' } })
    expect(wrapper.find('header').exists()).toBe(false)
    expect(wrapper.find('footer').exists()).toBe(false)
    expect(wrapper.text()).toBe('Solo contenido')
  })
})

describe('TarjetaIndicador', () => {
  it('conserva valores ya formateados y admite icono, descripción y variante', async () => {
    const { wrapper } = await montarComponente(TarjetaIndicador, {
      internacionalizacion: crearI18nPrueba(),
      props: {
        titulo: 'Ingresos', valor: '$1,234.50', descripcion: 'Periodo actual', icono: 'finanzas', variante: 'exito',
      },
    })
    expect(wrapper.get('h2').text()).toBe('Ingresos')
    expect(wrapper.text()).toContain('$1,234.50')
    expect(wrapper.text()).toContain('Periodo actual')
    expect(wrapper.find('svg').exists()).toBe(true)
    expect(wrapper.get('article').attributes('aria-busy')).toBe('false')
  })

  it('expone estado de carga accesible sin mostrar un valor anterior', async () => {
    const { wrapper } = await montarComponente(TarjetaIndicador, {
      internacionalizacion: crearI18nPrueba({ idioma: 'en-US' }),
      props: { titulo: 'Orders', valor: 12, cargando: true },
    })
    expect(wrapper.get('article').attributes('aria-busy')).toBe('true')
    expect(wrapper.get('[role="status"]').text()).toContain('Loading')
    expect(wrapper.text()).not.toContain('12')
  })
})

describe('EstadoBase', () => {
  it('comunica el estado mediante texto, variante e icono semántico', async () => {
    const { wrapper } = await montarComponente(EstadoBase, {
      props: { etiqueta: 'Pendiente', variante: 'advertencia', icono: 'pendiente' },
    })
    expect(wrapper.get('.estado-base').text()).toContain('Pendiente')
    expect(wrapper.get('.estado-base').classes()).toContain('estado-base--advertencia')
    expect(wrapper.find('svg').exists()).toBe(true)
  })
})

describe('estructura de página y sección', () => {
  it('crea jerarquía h1, descripción, icono y slots del encabezado', async () => {
    const { wrapper } = await montarComponente(EncabezadoPagina, {
      props: { titulo: 'Administración', descripcion: 'Gestión del sistema', icono: 'administracion' },
      slots: {
        navegacion: '<nav>Grupo</nav>',
        acciones: '<button>Configurar</button>',
        'contenido-adicional': '<p>Información adicional</p>',
      },
    })
    expect(wrapper.findAll('h1')).toHaveLength(1)
    expect(wrapper.get('h1').text()).toBe('Administración')
    expect(wrapper.get('header').attributes('aria-labelledby')).toBeTruthy()
    expect(wrapper.text()).toContain('Gestión del sistema')
    expect(wrapper.text()).toContain('Grupo')
    expect(wrapper.text()).toContain('Configurar')
    expect(wrapper.text()).toContain('Información adicional')
  })

  it('agrupa sección opcional con acciones, contenido y pie sin crear encabezados vacíos', async () => {
    const { wrapper } = await montarComponente(SeccionBase, {
      props: { titulo: 'Datos generales', descripcion: 'Información principal' },
      slots: { acciones: '<button>Editar</button>', default: '<p>Nombre</p>', pie: '<small>Nota</small>' },
    })
    expect(wrapper.get('section').attributes('aria-labelledby')).toBeTruthy()
    expect(wrapper.findAll('h2')).toHaveLength(1)
    expect(wrapper.text()).toContain('Información principal')
    expect(wrapper.text()).toContain('Editar')
    expect(wrapper.text()).toContain('Nombre')
    expect(wrapper.text()).toContain('Nota')

    const sinTitulo = await montarComponente(SeccionBase, { slots: { default: '<p>Sin título</p>' } })
    expect(sinTitulo.wrapper.find('header').exists()).toBe(false)
    expect(sinTitulo.wrapper.get('section').attributes('aria-labelledby')).toBeUndefined()
  })
})
