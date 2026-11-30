// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PrimeVue from 'primevue/config'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import FormularioInicioSesion from '@/modulos/autenticacion/componentes/FormularioInicioSesion.vue'
import VistaInicioSesion from '@/modulos/autenticacion/vistas/VistaInicioSesion.vue'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { montarComponente } from '../utilidades/montarComponente'

const { crearServicioSimulado } = vi.hoisted(() => ({ crearServicioSimulado: vi.fn() }))
vi.mock('@/modulos/autenticacion/servicios/autenticacion.servicio', () => ({
  crearServicioAutenticacion: crearServicioSimulado,
}))

let servicio

beforeEach(() => {
  servicio = {
    iniciarSesion: vi.fn(),
    cerrarSesion: vi.fn(),
    consultarSesion: vi.fn(),
    consultarUsuario: vi.fn(),
    limpiarCredencialEnMemoria: vi.fn(),
  }
  crearServicioSimulado.mockReturnValue(servicio)
})

async function montarFormulario() {
  const pinia = crearPiniaPrueba()
  const enrutador = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/autenticacion/iniciar-sesion', name: 'autenticacion-iniciar-sesion', component: FormularioInicioSesion },
      { path: '/autenticacion/recuperar-contrasena', name: 'autenticacion-recuperar-contrasena', component: { template: '<div />' } },
      { path: '/:rutaNoEncontrada(.*)*', component: { template: '<div />' } },
    ],
  })
  await enrutador.push('/autenticacion/iniciar-sesion')
  const montado = await montarComponente(FormularioInicioSesion, {
    complementos: [PrimeVue],
    pinia,
    internacionalizacion: crearI18nPrueba(),
    enrutador,
  })
  return { ...montado, pinia }
}

async function montarVista({ impedirPanel = false } = {}) {
  const pinia = crearPiniaPrueba()
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/autenticacion/iniciar-sesion', name: 'autenticacion-iniciar-sesion', component: VistaInicioSesion },
      { path: '/autenticacion/recuperar-contrasena', name: 'autenticacion-recuperar-contrasena', component: { template: '<div />' } },
      {
        path: '/panel',
        name: 'panel',
        component: { template: '<div>Panel</div>' },
        meta: { requiereAutenticacion: true },
        beforeEnter: impedirPanel ? () => false : undefined,
      },
    ],
  })
  await router.push('/autenticacion/iniciar-sesion')
  const montado = await montarComponente(VistaInicioSesion, {
    complementos: [PrimeVue],
    pinia,
    internacionalizacion: crearI18nPrueba(),
    enrutador: router,
  })
  return { ...montado, pinia, router }
}

describe('formulario de inicio de sesión', () => {
  it('muestra campos etiquetados y valida credenciales antes de llamar al servicio', async () => {
    const { wrapper } = await montarFormulario()
    expect(wrapper.get('label[for="inicio-sesion-correo"]').text()).toContain('Correo electrónico')
    expect(wrapper.get('label[for="inicio-sesion-contrasena"]').text()).toContain('Contraseña')
    expect(wrapper.get('#inicio-sesion-correo').attributes('autocomplete')).toBe('username')
    expect(wrapper.get('#inicio-sesion-contrasena').attributes('autocomplete')).toBe('current-password')

    await wrapper.get('form').trigger('submit')
    expect(servicio.iniciarSesion).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(wrapper.text()).toContain('Este campo es obligatorio.'))
  })

  it('permite mostrar y ocultar la contraseña con un botón accesible', async () => {
    const { wrapper } = await montarFormulario()
    const campo = wrapper.get('#inicio-sesion-contrasena')
    await campo.setValue('Secreto local')
    expect(campo.attributes('type')).toBe('password')
    await wrapper.get('button[aria-label="Mostrar contraseña"]').trigger('click')
    expect(wrapper.get('#inicio-sesion-contrasena').attributes('type')).toBe('text')
    await wrapper.get('button[aria-label="Ocultar contraseña"]').trigger('click')
    expect(wrapper.get('#inicio-sesion-contrasena').attributes('type')).toBe('password')
  })

  it('envía una sola vez, limpia la contraseña y emite solo tras sesión confirmada', async () => {
    servicio.iniciarSesion.mockResolvedValue({ usuario: { id: 'u-1', nombre: 'Usuario' }, sesion: { autenticada: true } })
    const { wrapper, pinia } = await montarFormulario()
    await wrapper.get('#inicio-sesion-correo').setValue('persona@example.test')
    await wrapper.get('#inicio-sesion-contrasena').setValue('Secreto de prueba')
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper.emitted('autenticacion-confirmada')).toHaveLength(1))

    expect(servicio.iniciarSesion).toHaveBeenCalledTimes(1)
    expect(servicio.iniciarSesion).toHaveBeenCalledWith(
      { correo: 'persona@example.test', contrasena: 'Secreto de prueba' },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
    expect(wrapper.get('#inicio-sesion-contrasena').element.value).toBe('')
    expect(JSON.stringify(pinia.state.value.sesion)).not.toContain('Secreto de prueba')
  })

  it('muestra una respuesta genérica al acceso rechazado sin exponer mensajes de servidor', async () => {
    const fallo = new Error('Mensaje técnico privado')
    fallo.api = { tipo: 'noAutenticado', estado: 401, claveMensaje: 'errores.api.autenticacion', erroresCampos: {}, cancelado: false }
    servicio.iniciarSesion.mockRejectedValue(fallo)
    const { wrapper } = await montarFormulario()
    await wrapper.get('#inicio-sesion-correo').setValue('persona@example.test')
    await wrapper.get('#inicio-sesion-contrasena').setValue('Secreto de prueba')
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper.text()).toContain('No fue posible validar el acceso.'))
    expect(wrapper.text()).not.toContain('Mensaje técnico privado')
    expect(wrapper.get('#inicio-sesion-contrasena').element.value).toBe('')
  })

  it.each([
    [422, 'validacion', 'errores.api.validacion', 'Revisa los campos marcados'],
    [429, 'limite', 'errores.api.demasiadasSolicitudes', 'demasiadas solicitudes'],
    [null, 'conexion', 'errores.api.conexion', 'No fue posible conectar'],
  ])('presenta errores seguros para estado %s', async (estado, tipo, claveMensaje, textoEsperado) => {
    const fallo = new Error('Respuesta técnica que no debe mostrarse')
    fallo.api = { tipo, estado, claveMensaje, erroresCampos: {}, cancelado: false }
    servicio.iniciarSesion.mockRejectedValue(fallo)
    const { wrapper } = await montarFormulario()
    await wrapper.get('#inicio-sesion-correo').setValue('persona@example.test')
    await wrapper.get('#inicio-sesion-contrasena').setValue('Secreto de prueba')
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper.get('[role="alert"]').text().toLowerCase()).toContain(textoEsperado.toLowerCase()))
    expect(wrapper.text()).not.toContain('Respuesta técnica que no debe mostrarse')
    expect(wrapper.get('#inicio-sesion-contrasena').element.value).toBe('')
  })

  it('navega al panel únicamente después de confirmar la sesión', async () => {
    servicio.iniciarSesion.mockResolvedValue({ usuario: { id: 'u-2' }, sesion: { autenticada: true } })
    const { wrapper, router, pinia } = await montarVista()
    await wrapper.get('#inicio-sesion-correo').setValue('persona@example.test')
    await wrapper.get('#inicio-sesion-contrasena').setValue('Secreto de prueba')
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('panel'))
    expect(useAlmacenSesion(pinia).estaAutenticado).toBe(true)
  })

  it('conserva la sesión confirmada y presenta un error separado cuando falla la navegación', async () => {
    servicio.iniciarSesion.mockResolvedValue({ usuario: { id: 'u-3' }, sesion: { autenticada: true } })
    const { wrapper, router, pinia } = await montarVista({ impedirPanel: true })
    await wrapper.get('#inicio-sesion-correo').setValue('persona@example.test')
    await wrapper.get('#inicio-sesion-contrasena').setValue('Secreto de prueba')
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper.text()).toContain('La sesión fue confirmada, pero no se pudo abrir el panel.'))
    expect(router.currentRoute.value.name).toBe('autenticacion-iniciar-sesion')
    expect(useAlmacenSesion(pinia).estaAutenticado).toBe(true)
  })
})
