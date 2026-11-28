// @vitest-environment jsdom
import { nextTick, h } from 'vue'
import { expect, it } from 'vitest'
import PrimeVue from 'primevue/config'
import ModalBase from '@/compartido/componentes/interacciones/ModalBase.vue'
import PanelLateral from '@/compartido/componentes/interacciones/PanelLateral.vue'
import ConfirmacionBase from '@/compartido/componentes/interacciones/ConfirmacionBase.vue'
import DialogoFormulario from '@/compartido/componentes/interacciones/DialogoFormulario.vue'
import MenuAcciones from '@/compartido/componentes/interacciones/MenuAcciones.vue'
import PopoverBase from '@/compartido/componentes/interacciones/PopoverBase.vue'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { montarComponente } from '../utilidades/montarComponente'

globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
globalThis.ResizeObserver ??= class {
  observe() {}
  disconnect() {}
}

async function montar(componente, opciones = {}) {
  const { wrapper } = await montarComponente(componente, {
    complementos: [[PrimeVue, { unstyled: true }]],
    internacionalizacion: crearI18nPrueba(),
    attachTo: document.body,
    global: { stubs: { transition: false } },
    ...opciones,
  })
  await nextTick()
  return wrapper
}

const buscar = (selector) => document.body.querySelector(selector)
const pulsar = (nombre) => [...document.body.querySelectorAll('button')].find(
  (boton) => boton.textContent.trim() === nombre || boton.getAttribute('aria-label') === nombre,
)?.click()

it.each([
  [ModalBase, {}, '420px'],
  [PanelLateral, { posicion: 'arriba' }, '360px'],
])('controla visibilidad, tamaño, slots y cierre de la superficie', async (componente, extras, dimension) => {
  const wrapper = await montar(componente, {
    props: { titulo: 'Detalle', tamano: 'pequeno', ...extras },
    slots: { encabezado: 'Encabezado', default: 'Cuerpo', acciones: 'Acciones', pie: 'Pie' },
  })
  expect(buscar('[role=dialog]')).toBeNull()
  await wrapper.setProps({ modelValue: true, bloquearCierre: true })
  const superficie = buscar('[role=dialog]')
  expect(superficie.textContent).toContain('Encabezado')
  expect(superficie.textContent).toContain('Cuerpo')
  expect(superficie.textContent).toContain('Acciones')
  expect(superficie.textContent).toContain('Pie')
  expect(superficie.style.getPropertyValue('--dimension-interaccion')).toBe(dimension)
  if (componente === PanelLateral) expect(superficie.classList.contains('superficie-interaccion--vertical')).toBe(true)
  expect(wrapper.emitted('abrir')).toHaveLength(1)
  pulsar('Cerrar')
  expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  await wrapper.setProps({ bloquearCierre: false })
  pulsar('Cerrar')
  expect(wrapper.emitted('solicitarCierre')).toEqual([['cancelar']])
  expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
  await wrapper.setProps({ modelValue: false })
  await expect.poll(() => wrapper.emitted('cerrar')).toEqual([['cancelar']])
})

it('confirma una vez y delega al consumidor el resultado de la operación', async () => {
  const wrapper = await montar(ConfirmacionBase, { props: { modelValue: true, mensaje: 'Continuar', deshabilitarConfirmacion: true } })
  pulsar('Confirmar')
  expect(wrapper.emitted('confirmar')).toBeUndefined()
  await wrapper.setProps({ deshabilitarConfirmacion: false })
  pulsar('Confirmar')
  pulsar('Confirmar')
  expect(wrapper.emitted('confirmar')).toHaveLength(1)
  expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  await wrapper.setProps({ cargando: true })
  pulsar('Confirmar')
  pulsar('Cancelar')
  expect(wrapper.emitted('confirmar')).toHaveLength(1)
  expect(wrapper.emitted('cancelar')).toBeUndefined()
  await wrapper.setProps({ cargando: false })
  pulsar('Cancelar')
  expect(wrapper.emitted('cancelar')).toEqual([['cancelar']])
  expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
})

it('envía el formulario semántico y conserva el valor tras recibir errores 422', async () => {
  const wrapper = await montar(DialogoFormulario, {
    props: { modelValue: true },
    slots: { default: ({ modo }) => h('input', { 'data-modo': modo, name: 'nombre' }) },
  })
  const entrada = buscar('input[name=nombre]')
  entrada.value = 'Dato capturado'
  const formulario = buscar('form')
  formulario.dispatchEvent(new Event('submit', { cancelable: true }))
  formulario.dispatchEvent(new Event('submit', { cancelable: true }))
  expect(wrapper.emitted('guardar')).toHaveLength(1)
  expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  await wrapper.setProps({ modo: 'editar', guardando: true })
  formulario.dispatchEvent(new Event('submit', { cancelable: true }))
  expect(wrapper.emitted('guardar')).toHaveLength(1)
  await wrapper.setProps({ guardando: false, errores: { errors: { nombre: ['El campo es obligatorio.'] } } })
  expect(buscar('input[name=nombre]').value).toBe('Dato capturado')
  expect(buscar('input[name=nombre]').dataset.modo).toBe('editar')
  expect(buscar('[aria-live=polite]').textContent).toContain('El campo es obligatorio.')
  await wrapper.setProps({ modo: 'consultar' })
  expect(buscar('button[type=submit]')).toBeNull()
  expect(buscar('fieldset').disabled).toBe(true)
})

it('conserva el formulario al cancelar el descarte y permite confirmar después', async () => {
  const wrapper = await montar(DialogoFormulario, {
    props: { modelValue: true, modificado: true },
    slots: { default: '<input name="nombre" value="Capturado">' },
  })
  pulsar('Cerrar')
  await nextTick()
  const confirmacion = [...document.querySelectorAll('[role=dialog]')].at(-1)
  expect(confirmacion.textContent).toContain('¿Descartar los cambios?')
  confirmacion.querySelector('button[autofocus]').click()
  await nextTick()
  expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  expect(buscar('input[name=nombre]').value).toBe('Capturado')
  await expect.poll(() => document.querySelectorAll('[role=dialog]').length).toBe(1)
  pulsar('Cerrar')
  await nextTick()
  pulsar('Descartar')
  expect(wrapper.emitted('descartar')).toEqual([['cancelar']])
  expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
})

it('filtra acciones y emite solo el identificador de una opción habilitada', async () => {
  const wrapper = await montar(MenuAcciones, {
    props: { acciones: [
      { id: 'oculta', etiqueta: 'Oculta', visible: false },
      { id: 'bloqueada', etiqueta: 'Bloqueada', deshabilitado: true },
      { separador: true },
      { id: 'editar', etiqueta: 'Editar', icono: 'editar' },
    ] },
  })
  pulsar('Acciones')
  await nextTick()
  const menu = buscar('[role=menu]')
  expect(menu.textContent).not.toContain('Oculta')
  expect(menu.querySelector('[role=separator]')).not.toBeNull()
  menu.querySelector('[aria-disabled=true] a').click()
  expect(wrapper.emitted('seleccionar')).toBeUndefined()
  menu.querySelector('[aria-label=Editar] a').click()
  await nextTick()
  expect(wrapper.emitted('abrir')).toHaveLength(1)
  expect(wrapper.emitted('seleccionar')).toEqual([['editar']])
  expect(wrapper.emitted('cerrar')).toHaveLength(1)
})

it('sincroniza el popover con el disparador y con cambios externos de v-model', async () => {
  const wrapper = await montar(PopoverBase, {
    props: { titulo: 'Ayuda' },
    slots: { default: 'Información', acciones: ({ cerrar }) => h('button', { onClick: cerrar }, 'Entendido') },
  })
  pulsar('Ayuda')
  await nextTick()
  expect(buscar('[role=dialog]').textContent).toContain('Información')
  expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
  await wrapper.setProps({ modelValue: true })
  pulsar('Entendido')
  await nextTick()
  expect(wrapper.emitted('update:modelValue')).toEqual([[true], [false]])
  await expect.poll(() => buscar('[role=dialog]')).toBeNull()
  await wrapper.setProps({ modelValue: false })
  await wrapper.setProps({ modelValue: true })
  await nextTick()
  expect(wrapper.emitted('abrir')).toHaveLength(2)
  expect(wrapper.emitted('cerrar')).toHaveLength(1)
})
