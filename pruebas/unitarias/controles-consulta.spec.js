// @vitest-environment jsdom
import { nextTick } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import PrimeVue from 'primevue/config'
import FiltrosBase from '@/compartido/componentes/filtros/FiltrosBase.vue'
import FiltrosActivos from '@/compartido/componentes/filtros/FiltrosActivos.vue'
import BusquedaBase from '@/compartido/componentes/filtros/BusquedaBase.vue'
import PaginacionBase from '@/compartido/componentes/paginacion/PaginacionBase.vue'
import FiltroDinamico from '@/compartido/componentes/filtros/FiltroDinamico.vue'
import { useBusqueda } from '@/compartido/composables/useBusqueda'
import { useFiltros } from '@/compartido/composables/useFiltros'
import { usePaginacion } from '@/compartido/composables/usePaginacion'
import { montarComponente } from '../utilidades/montarComponente'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'

afterEach(() => vi.useRealTimers())

async function montar(componente, props) {
  const { wrapper } = await montarComponente(componente, {
    props, complementos: [[PrimeVue, { unstyled: true }]],
    pinia: crearPiniaPrueba(), internacionalizacion: crearI18nPrueba(),
  })
  return wrapper
}

it('valida rangos y publica cambios atómicos una sola vez', async () => {
  const modelo = useFiltros([
    { identificador: 'rango', campo: 'rango', tipo: 'rangoNumerico' },
    { identificador: 'importe', campo: 'importe', tipo: 'moneda' },
  ])
  const vista = await montar(FiltrosBase, { modelo, abierto: true })
  const [rango, importe] = vista.findAllComponents(FiltroDinamico)
  rango.vm.$emit('cambiar', { valor: [5, 0], activo: true })
  importe.vm.$emit('cambiar', { valor: '9007199254740993.23', activo: true })
  await vista.trigger('submit')
  expect(vista.text()).toContain('Revisa el valor del filtro')
  expect(modelo.tieneFiltros.value).toBe(false)
  rango.vm.$emit('cambiar', { valor: [0, 5], activo: true })
  await vista.trigger('submit')
  expect(modelo.filtrosActivos.value.map(({ valor }) => valor)).toEqual([[0, 5], '9007199254740993.23'])
  await vista.trigger('submit')
  expect(vista.emitted('aplicar')).toHaveLength(1)
  const botones = vista.findAll('button')
  await botones.find((boton) => boton.text().includes('Restablecer')).trigger('click')
  expect(modelo.tieneFiltros.value).toBe(false)
})

it('muestra solo filtros activos y omite valores sensibles', async () => {
  const modelo = useFiltros([
    { identificador: 'secreto', campo: 'secreto', tipo: 'texto', valorInicial: 'valor restringido' },
    { identificador: 'activo', campo: 'activo', tipo: 'booleano', valorInicial: false },
    { identificador: 'inactivo', campo: 'inactivo', tipo: 'texto' },
  ])
  const vista = await montar(FiltrosActivos, { modelo, configuraciones: { secreto: { sensible: true } } })
  expect(vista.findAll('li')).toHaveLength(2)
  expect(vista.text()).not.toContain('valor restringido')
  expect(vista.text()).toContain('No')
  await vista.get('button[aria-label="Quitar filtro activo"]').trigger('click')
  expect(vista.findAll('li')).toHaveLength(1)
})

it('aplica búsqueda manual y cancela el debounce pendiente al confirmar', async () => {
  vi.useFakeTimers()
  const modelo = useBusqueda({ debounce: true })
  const vista = await montar(BusquedaBase, { modelo, manual: true })
  await vista.get('input').setValue(' prueba ')
  await vi.advanceTimersByTimeAsync(400)
  expect(vista.emitted('aplicar')).toBeUndefined()
  await vista.trigger('submit')
  expect(vista.emitted('aplicar')).toEqual([['prueba']])
  await vista.setProps({ manual: false })
  await vista.get('input').setValue('prueba dos')
  await vista.trigger('submit')
  await vi.advanceTimersByTimeAsync(400)
  expect(vista.emitted('aplicar')).toEqual([['prueba'], ['prueba dos']])
})

it('muestra cero y límites reales para paginación completa y omite extremos en simple', async () => {
  const modelo = usePaginacion({ porPagina: 5, tamanosPermitidos: [5, 15] })
  const vista = await montar(PaginacionBase, { modelo })
  modelo.aplicarRespuesta({ data: [], current_page: 1, last_page: 1, per_page: 5, total: 0 })
  await nextTick()
  expect(vista.text()).toContain('0 registros')
  expect(vista.get('button[aria-label="Última página"]').attributes('disabled')).toBeDefined()
  await vista.get('select').setValue('15')
  expect(modelo.porPagina.value).toBe(15)
  modelo.aplicarRespuesta({ data: [], current_page: 2, per_page: 15, next_page_url: '/prueba?page=3' })
  await nextTick()
  expect(vista.find('button[aria-label="Última página"]').exists()).toBe(false)
  expect(vista.text()).toContain('Página 2')
  await vista.get('button[aria-label="Página siguiente"]').trigger('click')
  expect(modelo.paginaActual.value).toBe(3)
})

it('navega por cursor opaco y oculta los controles cuando no hay paginación', async () => {
  const modelo = usePaginacion()
  const vista = await montar(PaginacionBase, { modelo })
  modelo.aplicarRespuesta({ data: [], next_cursor: 'a+01=' })
  await nextTick()
  expect(vista.find('button[aria-label="Primera página"]').exists()).toBe(false)
  await vista.get('button[aria-label="Página siguiente"]').trigger('click')
  expect(modelo.cursorActual.value).toBe('a+01=')
  expect(vista.emitted('cambiar')).toHaveLength(1)
  modelo.aplicarRespuesta({ data: [] })
  await nextTick()
  expect(vista.find('nav').exists()).toBe(false)
})
