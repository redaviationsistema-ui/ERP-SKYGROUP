// @vitest-environment jsdom
import { expect, it } from 'vitest'
import PrimeVue from 'primevue/config'
import ControlMenu from '@/layouts/componentes/barra-superior/ControlMenu.vue'
import SelectorTema from '@/compartido/componentes/preferencias/SelectorTema.vue'
import SelectorDensidad from '@/compartido/componentes/preferencias/SelectorDensidad.vue'
import { useAlmacenInterfaz } from '@/almacenes/interfaz.almacen'
import { useAlmacenPreferencias } from '@/almacenes/preferencias.almacen'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { montarComponente } from '../utilidades/montarComponente'

async function montar(componente, opciones = {}) {
  const pinia = crearPiniaPrueba()
  const { wrapper } = await montarComponente(componente, {
    pinia,
    internacionalizacion: crearI18nPrueba(),
    complementos: [PrimeVue],
    ...opciones,
  })
  return { wrapper, pinia }
}

it('modifica el menú de escritorio sin abrir el móvil y refleja el estado accesible', async () => {
  const { wrapper, pinia } = await montar(ControlMenu)
  const almacen = useAlmacenInterfaz(pinia)
  const boton = wrapper.get('button')
  expect(boton.attributes()).toMatchObject({ 'aria-expanded': 'true', 'aria-controls': 'navegacion-escritorio' })
  await boton.trigger('click')
  expect(almacen.menuLateralColapsado).toBe(true)
  expect(almacen.menuMovilAbierto).toBe(false)
  expect(boton.attributes()).toMatchObject({ 'aria-expanded': 'false', 'aria-label': 'Expandir menú' })
})

it('alterna el menú móvil sin alterar la contracción de escritorio', async () => {
  const { wrapper, pinia } = await montar(ControlMenu, { props: { movil: true } })
  const almacen = useAlmacenInterfaz(pinia)
  const boton = wrapper.get('button')
  expect(boton.attributes('aria-label')).toBe('Abrir menú')
  await boton.trigger('click')
  expect(almacen.menuMovilAbierto).toBe(true)
  expect(almacen.menuLateralColapsado).toBe(false)
  expect(boton.attributes()).toMatchObject({ 'aria-expanded': 'true', 'aria-controls': 'navegacion-movil' })
  await boton.trigger('click')
  expect(almacen.menuMovilAbierto).toBe(false)
})

it.each([
  [SelectorTema, 'tema', 'automatico', ['claro', 'oscuro', 'automatico']],
  [SelectorDensidad, 'densidad', 'amplia', ['compacta', 'normal', 'amplia']],
])('aplica el selector %s en el almacén y refleja un restablecimiento externo', async (componente, propiedad, valor, opciones) => {
  localStorage.removeItem('erp:preferencias')
  const { wrapper, pinia } = await montar(componente)
  const almacen = useAlmacenPreferencias(pinia)
  const selector = wrapper.get('select')
  const original = selector.element.value
  expect(wrapper.findAll('option').map(({ element }) => element.value)).toEqual(opciones)
  await selector.setValue(valor)
  expect(almacen[propiedad]).toBe(valor)
  almacen.restablecerPreferencias()
  await wrapper.vm.$nextTick()
  expect(selector.element.value).toBe(original)
})
