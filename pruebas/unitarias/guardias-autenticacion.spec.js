// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRouter, createMemoryHistory } from 'vue-router'
import { setActivePinia } from 'pinia'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { registrarGuardiaAutenticacion } from '@/rutas/guardias/autenticacion.guardia'
import { obtenerDestinoSeguro } from '@/rutas/guardias/destino-seguro'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'

const { crearServicioSimulado } = vi.hoisted(() => ({ crearServicioSimulado: vi.fn() }))
vi.mock('@/modulos/autenticacion/servicios/autenticacion.servicio', () => ({
  crearServicioAutenticacion: crearServicioSimulado,
}))

const componente = { template: '<div />' }

function crearRespuestaAutenticada() {
  return {
    usuario: { id: 'persona-1', nombre: 'Persona', correo: 'persona@example.test' },
    sesion: { autenticada: true, expiraEn: '2099-01-01T00:00:00Z' },
  }
}

function crearEnrutador() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/',
        component: componente,
        meta: { zonaEmpresarial: true, requiereAutenticacion: true },
        children: [
          { path: '', name: 'inicio', component: componente, meta: { requiereAutenticacion: true } },
          { path: 'panel', name: 'panel', component: componente, meta: { requiereAutenticacion: true } },
          { path: 'crm/cotizaciones/:id', name: 'crm-cotizacion-detalle', component: componente, meta: { requiereAutenticacion: true } },
          { path: 'inventario', name: 'inventario', component: componente, meta: { requiereAutenticacion: true } },
          { path: 'sin-clasificar', name: 'sin-clasificar', component: componente },
        ],
      },
      {
        path: '/autenticacion',
        component: componente,
        children: [
          { path: 'iniciar-sesion', name: 'autenticacion-iniciar-sesion', component: componente, meta: { clasificacionAcceso: 'publica' } },
          { path: 'recuperar-contrasena', name: 'autenticacion-recuperar-contrasena', component: componente, meta: { clasificacionAcceso: 'publica' } },
          { path: 'sesion-no-disponible', name: 'autenticacion-sesion-no-disponible', component: componente, meta: { clasificacionAcceso: 'publica' } },
        ],
      },
      { path: '/:rutaNoEncontrada(.*)*', name: 'pagina-no-encontrada', component: componente, meta: { clasificacionAcceso: 'publica' } },
    ],
  })
}

let pinia
let servicio
let retirarGuardia

beforeEach(() => {
  servicio = {
    consultarSesion: vi.fn().mockResolvedValue({ sesion: { autenticada: false } }),
    iniciarSesion: vi.fn(),
    cerrarSesion: vi.fn(),
    limpiarCredencialEnMemoria: vi.fn(),
  }
  crearServicioSimulado.mockReturnValue(servicio)
  pinia = crearPiniaPrueba()
  setActivePinia(pinia)
})

afterEach(() => {
  retirarGuardia?.()
  retirarGuardia = undefined
  setActivePinia(undefined)
  vi.clearAllMocks()
})

describe('guardia centralizada de autenticación', () => {
  it('permite rutas públicas sin consultar la sesión', async () => {
    const router = crearEnrutador()
    retirarGuardia = registrarGuardiaAutenticacion(router, pinia)
    await router.push({ name: 'autenticacion-recuperar-contrasena' })
    expect(router.currentRoute.value.name).toBe('autenticacion-recuperar-contrasena')
    expect(servicio.consultarSesion).not.toHaveBeenCalled()
  })

  it('bloquea rutas privadas y conserva solo el nombre interno del destino', async () => {
    const router = crearEnrutador()
    retirarGuardia = registrarGuardiaAutenticacion(router, pinia)
    await router.push({ name: 'inventario', query: { filtro: 'confidencial' } })
    expect(router.currentRoute.value.name).toBe('autenticacion-iniciar-sesion')
    expect(router.currentRoute.value.query).toEqual({ destino: 'inventario' })
    expect(servicio.consultarSesion).toHaveBeenCalledTimes(1)
  })

  it('redirige una ficha privada a autenticación sin copiar sus parámetros', async () => {
    const router = crearEnrutador()
    retirarGuardia = registrarGuardiaAutenticacion(router, pinia)
    await router.push('/crm/cotizaciones/registro-local')
    expect(router.currentRoute.value.name).toBe('autenticacion-iniciar-sesion')
    expect(router.currentRoute.value.query).toEqual({ destino: 'panel' })
    expect(servicio.consultarSesion).toHaveBeenCalledTimes(1)
  })

  it('dirige al estado de sesión no verificable cuando el servicio no está configurado', async () => {
    servicio.consultarSesion.mockRejectedValue(Object.assign(new Error('interno'), {
      api: { tipo: 'configuracion', estado: null, claveMensaje: 'errores.api.inesperado' },
    }))
    const router = crearEnrutador()
    retirarGuardia = registrarGuardiaAutenticacion(router, pinia)
    await router.push({ name: 'panel' })
    expect(router.currentRoute.value.name).toBe('autenticacion-sesion-no-disponible')
    expect(router.currentRoute.value.query).toEqual({ destino: 'panel' })
  })

  it('permite una ruta empresarial únicamente después de confirmar la sesión', async () => {
    servicio.consultarSesion.mockResolvedValue(crearRespuestaAutenticada())
    const router = crearEnrutador()
    retirarGuardia = registrarGuardiaAutenticacion(router, pinia)
    await router.push({ name: 'inventario' })
    expect(router.currentRoute.value.name).toBe('inventario')
    expect(useAlmacenSesion(pinia).estaAutenticado).toBe(true)
  })

  it('falla cerrada ante una ruta hija empresarial sin metadatos propios', async () => {
    const router = crearEnrutador()
    retirarGuardia = registrarGuardiaAutenticacion(router, pinia)
    await router.push({ name: 'sin-clasificar' })
    expect(router.currentRoute.value.name).toBe('autenticacion-iniciar-sesion')
  })

  it('rechaza destinos externos y públicos, y usa el panel seguro como alternativa', () => {
    const router = crearEnrutador()
    expect(obtenerDestinoSeguro(router, 'https://example.com')).toEqual({ name: 'panel' })
    expect(obtenerDestinoSeguro(router, 'autenticacion-recuperar-contrasena')).toEqual({ name: 'panel' })
    expect(obtenerDestinoSeguro(router, 'inventario')).toEqual({ name: 'inventario' })
  })

  it('retira la vista privada al iniciar el cierre de sesión', async () => {
    servicio.consultarSesion.mockResolvedValue(crearRespuestaAutenticada())
    const router = crearEnrutador()
    retirarGuardia = registrarGuardiaAutenticacion(router, pinia)
    await router.push({ name: 'panel' })
    useAlmacenSesion(pinia).cerrarSesion()
    await new Promise((resolver) => setTimeout(resolver, 0))
    expect(router.currentRoute.value.name).toBe('autenticacion-iniciar-sesion')
  })
})
