// @vitest-environment jsdom
import { defineComponent, h, nextTick, onUnmounted } from 'vue'
import { defineStore } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useI18n } from 'vue-i18n'
import { RouterLink, RouterView } from 'vue-router'
import { obtener, crear, eliminar, normalizarErrorApi } from '@/servicios/api'
import { clienteApi } from '@/servicios/api/cliente'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { crearRouterPrueba } from '../utilidades/crearRouterPrueba'
import { montarComponente } from '../utilidades/montarComponente'
import { crearAlmacenamientoSimulado } from '../utilidades/almacenamientoSimulado'
import { crearSolicitudSimulada } from '../utilidades/solicitudSimulada'
import { crearErrorApiSimulado, crearRespuestaApiSimulada } from '../utilidades/respuestaApiSimulada'

let almacenamientoActivo
const solicitudesActivas = new Set()

afterEach(() => {
  almacenamientoActivo?.restaurar()
  almacenamientoActivo = null
  for (const simulacion of solicitudesActivas) simulacion.restaurar()
  solicitudesActivas.clear()
})

describe('infraestructura reutilizable de pruebas', () => {
  it('crea instancias Pinia aisladas con estados iniciales controlados', () => {
    const useAlmacenPrueba = defineStore('infraestructura-aislamiento', { state: () => ({ contador: 0 }) })
    const piniaA = crearPiniaPrueba({ estadosIniciales: { 'infraestructura-aislamiento': { contador: 4 } } })
    const piniaB = crearPiniaPrueba()
    const estadoA = useAlmacenPrueba(piniaA)
    const estadoB = useAlmacenPrueba(piniaB)
    estadoA.contador += 1
    expect(estadoA.contador).toBe(5)
    expect(estadoB.contador).toBe(0)
  })

  it('crea I18n aislado con diccionarios reales y reactividad de traducciones', async () => {
    const internacionalizacion = crearI18nPrueba()
    const componente = defineComponent({
      setup() {
        const { t } = useI18n({ useScope: 'global' })
        return () => h('h1', t('sistema.nombre'))
      },
    })
    const { wrapper } = await montarComponente(componente, { internacionalizacion })
    expect(wrapper.text()).toBe('ERP Empresarial')
    internacionalizacion.global.locale.value = 'en-US'
    await nextTick()
    expect(wrapper.text()).toBe('Enterprise ERP')
    expect(crearI18nPrueba({ idioma: 'en-US' }).global.locale.value).toBe('en-US')
    expect(() => crearI18nPrueba({ idioma: 'fr-FR' })).toThrow(RangeError)
  })

  it('usa Router en memoria con rutas de prueba y espera la ubicación inicial', async () => {
    const vista = defineComponent({ render: () => h('h1', 'Ruta preparada') })
    const enrutador = await crearRouterPrueba({
      rutas: [{ path: '/muestra', name: 'muestra', component: vista }],
      ubicacion: '/muestra',
    })
    expect(enrutador.currentRoute.value.name).toBe('muestra')
    expect(enrutador.options.history.location).toBe('/muestra')
  })

  it('monta con Pinia, I18n, Router y complementos opcionales y libera el componente', async () => {
    const useAlmacen = defineStore('montaje-prueba', { state: () => ({ texto: 'Listo' }) })
    const desmontado = vi.fn()
    const componente = defineComponent({
      setup() {
        const almacen = useAlmacen()
        const { t } = useI18n({ useScope: 'global' })
        onUnmounted(desmontado)
        return () => h('div', [h('span', t('sistema.nombre')), h('b', almacen.texto), h(RouterLink, { to: '/destino' }, () => 'Ir')])
      },
    })
    const pinia = crearPiniaPrueba()
    const internacionalizacion = crearI18nPrueba()
    const enrutador = await crearRouterPrueba({
      rutas: [
        { path: '/', component: defineComponent({ render: () => h(RouterView) }) },
        { path: '/destino', component: defineComponent({ render: () => h('p', 'Destino') }) },
      ],
    })
    const complementoPrueba = { install(aplicacion) { aplicacion.config.globalProperties.$marcaPrueba = 'complemento' } }
    const { wrapper, desmontar } = await montarComponente(componente, {
      pinia,
      internacionalizacion,
      enrutador,
      complementos: [complementoPrueba],
    })
    expect(wrapper.text()).toContain('ERP Empresarial')
    expect(wrapper.text()).toContain('Listo')
    expect(wrapper.getComponent(RouterLink).text()).toBe('Ir')
    desmontar()
    expect(desmontado).toHaveBeenCalledOnce()
  })

  it('simula almacenamiento inicial, métodos estándar, bloqueo y restauración', () => {
    const descriptorOriginal = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    almacenamientoActivo = crearAlmacenamientoSimulado({ iniciales: { clave: 'valor' } })
    almacenamientoActivo.instalar()
    expect(localStorage.getItem('clave')).toBe('valor')
    localStorage.setItem('otra', 2)
    expect(localStorage.length).toBe(2)
    expect(localStorage.key(1)).toBe('otra')
    localStorage.removeItem('clave')
    expect(localStorage.getItem('clave')).toBeNull()
    localStorage.clear()
    expect(localStorage.length).toBe(0)
    almacenamientoActivo.restaurar()
    expect(Object.getOwnPropertyDescriptor(globalThis, 'localStorage')).toEqual(descriptorOriginal)

    almacenamientoActivo = crearAlmacenamientoSimulado({ bloqueado: true })
    almacenamientoActivo.instalar()
    expect(() => globalThis.localStorage).toThrow(DOMException)
  })

  it('simula respuestas 200, 201, 204, colecciones, paginación y registra solicitudes', async () => {
    const simulacion = crearSolicitudSimulada({
      respuestas: [
        crearRespuestaApiSimulada({ estado: 200, cuerpo: { data: [{ id: 1 }], meta: { current_page: 1, per_page: 10, total: 1, last_page: 1 } } }),
        crearRespuestaApiSimulada({ estado: 201, cuerpo: { data: { id: 2 } } }),
        crearRespuestaApiSimulada({ estado: 204, cuerpo: '' }),
      ],
    })
    solicitudesActivas.add(simulacion)
    const lista = await obtener('clientes', {
      params: { pagina: 1 },
      headers: { 'X-Request-ID': 'prueba-req-01' },
    })
    const creado = await crear('clientes', { nombre: 'Prueba' })
    const eliminado = await eliminar('clientes/2')
    expect([lista.status, creado.status, eliminado.status]).toEqual([200, 201, 204])
    expect(simulacion.solicitudes.map(({ metodo, ruta }) => [metodo, ruta])).toEqual([
      ['GET', 'clientes'], ['POST', 'clientes'], ['DELETE', 'clientes/2'],
    ])
    expect(simulacion.solicitudes[0].parametros).toEqual({ pagina: 1 })
    expect(simulacion.solicitudes[1].cuerpo).toContain('Prueba')
    expect(simulacion.solicitudes[0].cabeceras['X-Request-ID']).toBe('prueba-req-01')
    expect(simulacion.solicitudes[0].senal).toBeUndefined()
  })

  it('genera errores HTTP, red, timeout y cancelación controlables por prueba', async () => {
    const simulacion = crearSolicitudSimulada({ respuestas: [
      crearRespuestaApiSimulada({ estado: 401, cuerpo: { message: 'no exponer' } }),
      crearRespuestaApiSimulada({ estado: 403 }),
      crearRespuestaApiSimulada({ estado: 404 }),
      crearRespuestaApiSimulada({ estado: 408 }),
      crearRespuestaApiSimulada({ estado: 409 }),
      crearRespuestaApiSimulada({ estado: 419 }),
      crearRespuestaApiSimulada({ estado: 422, cuerpo: { errors: { correo: ['Inválido'] } } }),
      crearRespuestaApiSimulada({ estado: 429 }),
      crearRespuestaApiSimulada({ estado: 500 }),
      crearRespuestaApiSimulada({ estado: 502 }),
      crearRespuestaApiSimulada({ estado: 422, cuerpo: { errors: { correo: ['Inválido'] } } }),
      crearErrorApiSimulado('red'),
      crearErrorApiSimulado('tiempo'),
      crearErrorApiSimulado('cancelacion'),
    ] })
    solicitudesActivas.add(simulacion)
    const estados = [401, 403, 404, 408, 409, 419, 422, 429, 500, 502]
    for (const estado of estados) {
      await expect(obtener('prueba')).rejects.toMatchObject({ response: { status: estado } })
    }
    const error422 = await obtener('prueba').catch((error) => error)
    expect(normalizarErrorApi(error422).erroresCampos).toEqual({ correo: ['Inválido'] })
    await expect(obtener('prueba')).rejects.toMatchObject({ code: 'ERR_NETWORK' })
    await expect(obtener('prueba')).rejects.toMatchObject({ code: 'ECONNABORTED' })
    await expect(obtener('prueba')).rejects.toMatchObject({ code: 'ERR_CANCELED' })
  })

  it('permite comprobar una cancelación AbortController antes de enviar el adaptador', async () => {
    const simulacion = crearSolicitudSimulada()
    solicitudesActivas.add(simulacion)
    const controlador = new AbortController()
    controlador.abort()
    await expect(obtener('clientes', { signal: controlador.signal })).rejects.toMatchObject({ code: 'ERR_CANCELED' })
    expect(simulacion.solicitudes).toHaveLength(0)
  })

  it('restaura el adaptador Axios original tras retirar la simulación', () => {
    const adaptadorOriginal = clienteApi.defaults.adapter
    const simulacion = crearSolicitudSimulada()
    solicitudesActivas.add(simulacion)
    expect(clienteApi.defaults.adapter).toBe(simulacion.adaptador)
    simulacion.restaurar()
    solicitudesActivas.delete(simulacion)
    expect(clienteApi.defaults.adapter).toBe(adaptadorOriginal)
  })
})
