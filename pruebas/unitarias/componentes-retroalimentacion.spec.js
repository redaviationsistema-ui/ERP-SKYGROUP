// @vitest-environment jsdom
import { defineComponent, h, nextTick } from 'vue'
import { expect, it, vi } from 'vitest'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import CargandoBase from '@/compartido/componentes/estados/CargandoBase.vue'
import EsqueletoBase from '@/compartido/componentes/estados/EsqueletoBase.vue'
import EstadoVacio from '@/compartido/componentes/estados/EstadoVacio.vue'
import EstadoError from '@/compartido/componentes/estados/EstadoError.vue'
import EstadoSolicitud from '@/compartido/componentes/estados/EstadoSolicitud.vue'
import ProgresoBase from '@/compartido/componentes/estados/ProgresoBase.vue'
import AlertaBase from '@/compartido/componentes/notificaciones/AlertaBase.vue'
import NotificacionesBase from '@/compartido/componentes/notificaciones/NotificacionesBase.vue'
import { useSolicitud } from '@/compartido/composables/useSolicitud'
import { useNotificaciones } from '@/compartido/composables/useNotificaciones'
import { normalizarErrorApi } from '@/servicios/api/errores'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { montarComponente } from '../utilidades/montarComponente'

globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
globalThis.ResizeObserver ??= class {
  observe() {}
  disconnect() {}
}

async function montar(componente, opciones = {}, idioma = 'es-MX') {
  const { wrapper } = await montarComponente(componente, {
    complementos: [[PrimeVue, { unstyled: true }], ToastService],
    internacionalizacion: crearI18nPrueba({ idioma }),
    ...opciones,
  })
  return wrapper
}

it('anuncia la carga y bloquea únicamente su contenido si se solicita', async () => {
  const wrapper = await montar(CargandoBase, {
    props: { bloquearContenido: true },
    slots: { default: '<button>Acción</button>' },
  })
  expect(wrapper.get('[role=status]').text()).toBe('Cargando')
  expect(wrapper.get('[role=progressbar]').attributes('aria-hidden')).toBe('true')
  expect(wrapper.get('[aria-busy]').attributes()).toMatchObject({ inert: '', 'aria-busy': 'true' })
  await wrapper.setProps({ visible: false })
  expect(wrapper.get('[role=status]').text()).toBe('')
  expect(wrapper.get('[aria-busy]').attributes('inert')).toBeUndefined()
  expect(wrapper.get('button').text()).toBe('Acción')
})

it.each([
  ['texto', 3], ['tarjeta', 4], ['tabla', 6], ['formulario', 6], ['circular', 1],
])('genera el esqueleto decorativo de tipo %s', async (tipo, cantidad) => {
  const wrapper = await montar(EsqueletoBase, { props: { tipo, filas: 3, columnas: 2, animado: false } })
  expect(wrapper.attributes('aria-hidden')).toBe('true')
  expect(wrapper.findAll('.esqueleto-base__pieza')).toHaveLength(cantidad)
})

it('muestra una acción de estado vacío por decisión del consumidor', async () => {
  const wrapper = await montar(EstadoVacio, { props: { etiquetaAccion: 'Limpiar filtros' } })
  expect(wrapper.text()).toContain('No se encontraron registros.')
  expect(wrapper.find('button').exists()).toBe(false)
  await wrapper.setProps({ mostrarAccion: true })
  await wrapper.get('button').trigger('click')
  expect(wrapper.emitted('accion')).toHaveLength(1)
})

it.each([
  [401, 'Se requiere autenticación para continuar.'],
  [403, 'No cuentas con autorización para realizar esta operación.'],
  [404, 'No se encontró el recurso solicitado.'],
  [422, 'Revisa los campos marcados e intenta nuevamente.'],
  [429, 'Se recibieron demasiadas solicitudes. Espera antes de intentar nuevamente.'],
  [500, 'El servidor no pudo completar la solicitud.'],
  [503, 'El servicio no está disponible temporalmente.'],
])('presenta HTTP %s con texto traducible y seguro', async (status, texto) => {
  const error = { response: { status, data: { message: 'SQL privado', errors: { nombre: ['Detalle privado'] } } } }
  const wrapper = await montar(EstadoError, { props: { error } })
  expect(wrapper.get('[role=alert]').text()).toBe(texto)
  await wrapper.setProps({ error: normalizarErrorApi(error) })
  expect(wrapper.get('[role=alert]').text()).toBe(texto)
})

it('delega recuperación, conserva la cancelación accesible y silencia abortos', async () => {
  const wrapper = await montar(EstadoError, { props: { error: { code: 'ECONNABORTED' }, permitirReintentar: true, permitirCancelar: true } })
  expect(wrapper.text()).toContain('El servicio tardó demasiado en responder.')
  await wrapper.findAll('button')[0].trigger('click')
  expect(wrapper.emitted('reintentar')).toHaveLength(1)
  await wrapper.setProps({ cargando: true, error: { code: 'ERR_NETWORK' } })
  expect(wrapper.text()).toContain('No fue posible conectar')
  expect(wrapper.findAll('button')[0].attributes('disabled')).toBeDefined()
  await wrapper.findAll('button')[1].trigger('click')
  expect(wrapper.emitted('cancelar')).toHaveLength(1)
  await wrapper.setProps({ error: { code: 'ERR_CANCELED' } })
  expect(wrapper.find('[role=alert]').exists()).toBe(false)
})

it('cierra una alerta semántica y trata el mensaje como texto', async () => {
  const wrapper = await montar(AlertaBase, { props: { variante: 'informacion', cerrable: true, mensaje: '<b>Mensaje</b>' } })
  expect(wrapper.get('[role=status]').text()).toBe('<b>Mensaje</b>')
  expect(wrapper.find('b').exists()).toBe(false)
  await wrapper.get('button').trigger('click')
  expect(wrapper.emitted('update:visible')).toEqual([[false]])
  expect(wrapper.emitted('cerrar')).toHaveLength(1)
  await wrapper.setProps({ visible: false })
  await wrapper.setProps({ visible: true })
  expect(wrapper.get('[role=status]').text()).toBe('<b>Mensaje</b>')
})

it('publica por ToastService, suprime duplicados, traduce y permite limpiar el grupo', async () => {
  let notificaciones
  let segundoConsumidor
  const Segundo = defineComponent({ setup() { segundoConsumidor = useNotificaciones(); return () => null } })
  const wrapper = await montar(defineComponent({
    setup() {
      notificaciones = useNotificaciones()
      return () => [h(NotificacionesBase), h(Segundo)]
    },
  }), { attachTo: document.body }, 'en-US')
  expect(notificaciones.notificarExito({ persistente: true })).toBe(true)
  expect(segundoConsumidor.notificarExito({ persistente: true })).toBe(false)
  expect(notificaciones.notificarErrorApi({ response: { status: 403, data: { message: 'Privado' } } })).toBe(true)
  expect(notificaciones.notificarErrorApi({ code: 'ERR_CANCELED' })).toBe(false)
  await nextTick()
  expect(wrapper.findComponent(NotificacionesBase).exists()).toBe(true)
  const mensajes = document.querySelectorAll('.notificaciones-base [role=alert]')
  expect(mensajes).toHaveLength(2)
  expect(mensajes[0].textContent).toContain('Operation completed')
  expect(mensajes[1].textContent).toContain('You are not authorized')
  expect(mensajes[1].textContent).not.toContain('Privado')
  notificaciones.limpiarNotificaciones()
  await nextTick()
  expect(document.querySelectorAll('.notificaciones-base [role=alert]')).toHaveLength(0)
})

it('presenta progreso medido y usa modo indeterminado ante datos inválidos', async () => {
  const wrapper = await montar(ProgresoBase, { props: { valor: 1, total: 4 } }, 'en-US')
  const barra = wrapper.get('[role=progressbar]')
  expect(barra.attributes()).toMatchObject({ 'aria-valuenow': '25', 'aria-label': 'Processing' })
  expect(wrapper.text()).toContain('25%')
  await wrapper.setProps({ valor: 5 })
  expect(barra.attributes('aria-valuenow')).toBe('100')
  await wrapper.setProps({ valor: -1 })
  expect(barra.attributes('aria-valuenow')).toBe('0')
  for (const props of [{ total: 0 }, { total: Infinity }, { total: 10, valor: NaN }, { valor: 2, indeterminado: true }]) {
    await wrapper.setProps(props)
    expect(barra.attributes('aria-valuenow')).toBeUndefined()
    expect(barra.attributes('data-p')).toContain('indeterminate')
  }
})

it('refleja cambios reales de useSolicitud sin ejecutar operaciones por su cuenta', async () => {
  let solicitud
  let resolver
  let rechazar
  const operacion = vi.fn(() => new Promise((resolve, reject) => { resolver = resolve; rechazar = reject }))
  const reintentar = vi.fn()
  const wrapper = await montar(defineComponent({
    setup() {
      solicitud = useSolicitud(operacion)
      return () => h(EstadoSolicitud, {
        estado: solicitud.estado.value, datos: solicitud.datos.value, error: solicitud.error.value,
        conservarDatos: true, permitirReintentar: true, varianteCarga: 'esqueleto', onReintentar: reintentar,
      }, {
        inactivo: () => 'Sin iniciar',
        default: ({ datos }) => h('input', { value: String(datos) }),
        cancelado: () => 'Cancelación esperada',
      })
    },
  }))
  expect(wrapper.text()).toBe('Sin iniciar')
  expect(operacion).not.toHaveBeenCalled()
  const primera = solicitud.ejecutar()
  await nextTick()
  expect(wrapper.get('[role=status]').text()).toBe('Cargando')
  expect(wrapper.findComponent(EsqueletoBase).exists()).toBe(true)
  resolver(false)
  await primera
  await nextTick()
  const campo = wrapper.get('input').element
  expect(campo.value).toBe('false')
  const segunda = solicitud.ejecutar()
  await nextTick()
  expect(wrapper.get('input').element).toBe(campo)
  expect(wrapper.get('[aria-busy]').attributes('aria-busy')).toBe('true')
  resolver(0)
  await segunda
  await nextTick()
  expect(wrapper.get('input').element.value).toBe('0')
  const tercera = solicitud.ejecutar()
  resolver({ data: [] })
  await tercera
  await nextTick()
  expect(wrapper.text()).toContain('No se encontraron registros.')
  const cuarta = solicitud.ejecutar()
  rechazar({ response: { status: 500 } })
  await cuarta
  await nextTick()
  await wrapper.get('button').trigger('click')
  expect(reintentar).toHaveBeenCalledOnce()
  expect(operacion).toHaveBeenCalledTimes(4)
  const quinta = solicitud.ejecutar()
  solicitud.cancelar()
  resolver([])
  await quinta
  await nextTick()
  expect(wrapper.text()).toBe('Cancelación esperada')
  expect(wrapper.find('[role=alert]').exists()).toBe(false)
})
