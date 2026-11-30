// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PrimeVue from 'primevue/config'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import FormularioRecuperacion from '@/modulos/autenticacion/componentes/FormularioRecuperacion.vue'
import FormularioRestablecimiento from '@/modulos/autenticacion/componentes/FormularioRestablecimiento.vue'
import VistaRestablecerContrasena from '@/modulos/autenticacion/vistas/VistaRestablecerContrasena.vue'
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
    solicitarRecuperacionContrasena: vi.fn(),
    restablecerContrasena: vi.fn(),
    limpiarCredencialEnMemoria: vi.fn(),
  }
  crearServicioSimulado.mockReturnValue(servicio)
})

async function montar(componente, opciones = {}) {
  const pinia = crearPiniaPrueba()
  const montado = await montarComponente(componente, {
    complementos: [PrimeVue],
    pinia,
    internacionalizacion: crearI18nPrueba(),
    ...opciones,
  })
  return { ...montado, pinia }
}

describe('flujos de recuperación y restablecimiento de contraseña', () => {
  it('valida el correo de recuperación localmente antes de invocar el servicio', async () => {
    const { wrapper } = await montar(FormularioRecuperacion)
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper.text()).toContain('Este campo es obligatorio.'))
    expect(servicio.solicitarRecuperacionContrasena).not.toHaveBeenCalled()
  })

  it('muestra siempre el mensaje neutral tras una respuesta aceptada y no altera la sesión', async () => {
    servicio.solicitarRecuperacionContrasena.mockResolvedValue({ solicitada: true })
    const { wrapper, pinia } = await montar(FormularioRecuperacion)
    await wrapper.get('#recuperacion-correo').setValue('persona@example.test')
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper.text()).toContain('Si existe una cuenta asociada'))
    expect(wrapper.text()).not.toContain('persona@example.test')
    expect(servicio.solicitarRecuperacionContrasena).toHaveBeenCalledWith(
      { correo: 'persona@example.test' },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
    expect(useAlmacenSesion(pinia).estado).toBe('noInicializada')
    expect(JSON.stringify(pinia.state.value.sesion)).not.toContain('persona@example.test')
  })

  it('bloquea solicitudes de recuperación duplicadas', async () => {
    let completar
    servicio.solicitarRecuperacionContrasena.mockReturnValue(new Promise((resolver) => { completar = resolver }))
    const { wrapper } = await montar(FormularioRecuperacion)
    await wrapper.get('#recuperacion-correo').setValue('persona@example.test')
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(servicio.solicitarRecuperacionContrasena).toHaveBeenCalledTimes(1))
    completar({ solicitada: true })
    await vi.waitFor(() => expect(wrapper.text()).toContain('Si existe una cuenta asociada'))
  })

  it('no simula una recuperación cuando faltan rutas de servicio', async () => {
    const error = new Error('detalle técnico')
    error.tipo = 'configuracion'
    error.api = { tipo: 'configuracion', cancelado: false }
    servicio.solicitarRecuperacionContrasena.mockRejectedValue(error)
    const { wrapper } = await montar(FormularioRecuperacion)
    await wrapper.get('#recuperacion-correo').setValue('persona@example.test')
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper.text()).toContain('El servicio de autenticación no está disponible.'))
    expect(wrapper.text()).not.toContain('Si existe una cuenta asociada')
    expect(wrapper.text()).not.toContain('detalle técnico')
  })

  it('valida coincidencia de contraseñas y no envía un formulario incompatible', async () => {
    const { wrapper } = await montar(FormularioRestablecimiento, {
      props: { token: 'token-prueba', correoInicial: 'persona@example.test' },
    })
    await wrapper.get('#restablecimiento-contrasena').setValue('Nueva clave')
    await wrapper.get('#restablecimiento-confirmacion').setValue('Otra clave')
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper.text()).toContain('Las contraseñas no coinciden.'))
    expect(servicio.restablecerContrasena).not.toHaveBeenCalled()
  })

  it('requiere el correo cuando el enlace solo incluye el token', async () => {
    const { wrapper } = await montar(FormularioRestablecimiento, { props: { token: 'token-prueba' } })
    await wrapper.get('#restablecimiento-contrasena').setValue('Nueva clave')
    await wrapper.get('#restablecimiento-confirmacion').setValue('Nueva clave')
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper.text()).toContain('Este campo es obligatorio.'))
    expect(servicio.restablecerContrasena).not.toHaveBeenCalled()
  })

  it('envía un token en memoria, limpia las credenciales y no autentica al usuario automáticamente', async () => {
    servicio.restablecerContrasena.mockResolvedValue({ restablecida: true })
    const token = 'token-confidencial-de-prueba'
    const escrituraLocal = vi.spyOn(Storage.prototype, 'setItem')
    const { wrapper, pinia } = await montar(FormularioRestablecimiento, {
      props: { token, correoInicial: 'persona@example.test' },
    })
    expect(wrapper.get('#restablecimiento-contrasena').attributes('autocomplete')).toBe('new-password')
    expect(wrapper.get('#restablecimiento-confirmacion').attributes('autocomplete')).toBe('new-password')
    await wrapper.get('#restablecimiento-contrasena').setValue('Nueva clave')
    await wrapper.get('#restablecimiento-confirmacion').setValue('Nueva clave')
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper.emitted('restablecimiento-confirmado')).toHaveLength(1))

    expect(servicio.restablecerContrasena).toHaveBeenCalledWith({
      correo: 'persona@example.test',
      token,
      contrasena: 'Nueva clave',
      confirmacionContrasena: 'Nueva clave',
    }, expect.objectContaining({ signal: expect.any(AbortSignal) }))
    expect(wrapper.get('#restablecimiento-contrasena').element.value).toBe('')
    expect(wrapper.get('#restablecimiento-confirmacion').element.value).toBe('')
    expect(useAlmacenSesion(pinia).estado).toBe('noInicializada')
    expect(JSON.stringify(pinia.state.value.sesion)).not.toContain(token)
    expect(escrituraLocal).not.toHaveBeenCalled()
  })

  it('presenta un rechazo de token como error seguro sin filtrar detalles', async () => {
    const error = new Error('token privado inválido')
    error.api = { tipo: 'sesionExpirada', estado: 419, claveMensaje: 'errores.api.sesionExpirada', cancelado: false }
    servicio.restablecerContrasena.mockRejectedValue(error)
    const { wrapper } = await montar(FormularioRestablecimiento, {
      props: { token: 'token-prueba', correoInicial: 'persona@example.test' },
    })
    await wrapper.get('#restablecimiento-contrasena').setValue('Nueva clave')
    await wrapper.get('#restablecimiento-confirmacion').setValue('Nueva clave')
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper.text()).toContain('No fue posible restablecer la contraseña.'))
    expect(wrapper.text()).not.toContain('token privado inválido')
  })

  it('bloquea solicitudes duplicadas de restablecimiento', async () => {
    let completar
    servicio.restablecerContrasena.mockReturnValue(new Promise((resolver) => { completar = resolver }))
    const { wrapper } = await montar(FormularioRestablecimiento, {
      props: { token: 'token-prueba', correoInicial: 'persona@example.test' },
    })
    await wrapper.get('#restablecimiento-contrasena').setValue('Nueva clave')
    await wrapper.get('#restablecimiento-confirmacion').setValue('Nueva clave')
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(servicio.restablecerContrasena).toHaveBeenCalledTimes(1))
    completar({ restablecida: true })
    await vi.waitFor(() => expect(wrapper.emitted('restablecimiento-confirmado')).toHaveLength(1))
  })

  it.each([
    [422, 'validacion', 'errores.api.validacion', 'No fue posible restablecer la contraseña.'],
    [429, 'limite', 'errores.api.demasiadasSolicitudes', 'demasiadas solicitudes'],
    [null, 'conexion', 'errores.api.conexion', 'No fue posible restablecer la contraseña.'],
    [408, 'tiempo', 'errores.api.tiempoEspera', 'No fue posible restablecer la contraseña.'],
  ])('maneja errores de restablecimiento sin revelar datos para estado %s', async (estado, tipo, claveMensaje, textoSeguro) => {
    const error = new Error('detalle privado del servidor')
    error.api = { estado, tipo, claveMensaje, cancelado: false }
    servicio.restablecerContrasena.mockRejectedValue(error)
    const { wrapper } = await montar(FormularioRestablecimiento, {
      props: { token: 'token-prueba', correoInicial: 'persona@example.test' },
    })
    await wrapper.get('#restablecimiento-contrasena').setValue('Nueva clave')
    await wrapper.get('#restablecimiento-confirmacion').setValue('Nueva clave')
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper.get('[role="alert"]').text().toLowerCase()).toContain(textoSeguro.toLowerCase()))
    expect(wrapper.text()).not.toContain('detalle privado del servidor')
  })

  it('retira los parámetros de token y correo de la URL al cargar la vista', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/autenticacion/iniciar-sesion', name: 'autenticacion-iniciar-sesion', component: { template: '<div />' } },
        { path: '/autenticacion/recuperar-contrasena', name: 'autenticacion-recuperar-contrasena', component: { template: '<div />' } },
        { path: '/autenticacion/restablecer-contrasena', name: 'autenticacion-restablecer-contrasena', component: VistaRestablecerContrasena },
      ],
    })
    await router.push({
      name: 'autenticacion-restablecer-contrasena',
      query: { token: 'secreto-en-url', email: 'persona@example.test' },
    })
    const { wrapper } = await montar(VistaRestablecerContrasena, { enrutador: router })
    await vi.waitFor(() => expect(router.currentRoute.value.query).toEqual({}))
    expect(wrapper.text()).not.toContain('secreto-en-url')
    expect(wrapper.get('#restablecimiento-correo').element.value).toBe('persona@example.test')
  })

  it('bloquea el enlace sin token y ofrece solicitar uno nuevo', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/autenticacion/iniciar-sesion', name: 'autenticacion-iniciar-sesion', component: { template: '<div />' } },
        { path: '/autenticacion/recuperar-contrasena', name: 'autenticacion-recuperar-contrasena', component: { template: '<div />' } },
        { path: '/autenticacion/restablecer-contrasena', name: 'autenticacion-restablecer-contrasena', component: VistaRestablecerContrasena },
      ],
    })
    await router.push('/autenticacion/restablecer-contrasena')
    const { wrapper } = await montar(VistaRestablecerContrasena, { enrutador: router })
    expect(wrapper.text()).toContain('El enlace está incompleto')
    expect(wrapper.text()).toContain('Solicitar nuevas instrucciones')
    expect(servicio.restablecerContrasena).not.toHaveBeenCalled()
  })
})
