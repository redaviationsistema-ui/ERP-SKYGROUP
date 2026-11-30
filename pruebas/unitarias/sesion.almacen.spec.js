// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setActivePinia } from 'pinia'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { useAlmacenPreferencias } from '@/almacenes/preferencias.almacen'
import { useSesion } from '@/compartido/composables/useSesion'
import { useAutenticacion } from '@/modulos/autenticacion/composables/useAutenticacion'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'

const { crearServicioAutenticacionSimulado } = vi.hoisted(() => ({ crearServicioAutenticacionSimulado: vi.fn() }))

vi.mock('@/modulos/autenticacion/servicios/autenticacion.servicio', () => ({
  crearServicioAutenticacion: crearServicioAutenticacionSimulado,
}))

const credenciales = { correo: 'persona@example.test', contrasena: 'No almacenar esta clave' }

function crearRespuestaAutenticada(id = 'usuario-1') {
  return {
    usuario: {
      id,
      nombre: 'Persona de prueba',
      correo: 'persona@example.test',
      roles: ['ventas'],
      permisos: ['ventas.consultar'],
      empresasAutorizadas: [{ id: 'empresa-1', nombre: 'Empresa recibida' }],
      sucursalesAutorizadas: [{ id: 'sucursal-1', empresaId: 'empresa-1' }],
    },
    sesion: {
      autenticada: true,
      expiraEn: '2030-02-03T04:05:06Z',
      contextoEmpresarial: { empresaId: 'empresa-1', sucursalId: 'sucursal-1' },
    },
  }
}

function crearErrorApi({ tipo = 'inesperado', estado = null, claveMensaje = 'errores.api.inesperado', cancelado = false } = {}) {
  const error = new Error('Texto de servidor que no se debe conservar')
  error.api = { tipo, estado, claveMensaje, erroresCampos: {}, cancelado, reintentable: false, mensajeServidor: 'respuesta sensible' }
  return error
}

function aplazar() {
  let resolver
  let rechazar
  const promesa = new Promise((resolve, reject) => { resolver = resolve; rechazar = reject })
  return { promesa, resolver, rechazar }
}

let pinia
let almacen
let servicio

beforeEach(() => {
  servicio = {
    iniciarSesion: vi.fn(),
    cerrarSesion: vi.fn().mockResolvedValue({ cerrada: true }),
    consultarSesion: vi.fn(),
    consultarUsuario: vi.fn(),
    limpiarCredencialEnMemoria: vi.fn().mockResolvedValue(true),
  }
  crearServicioAutenticacionSimulado.mockReturnValue(servicio)
  pinia = crearPiniaPrueba()
  setActivePinia(pinia)
  almacen = useAlmacenSesion(pinia)
})

afterEach(() => {
  setActivePinia(undefined)
  vi.clearAllMocks()
})

describe('almacén centralizado de sesión', () => {
  it('comienza sin identidad, sin autorización y sin solicitudes automáticas', () => {
    expect(almacen.estado).toBe('noInicializada')
    expect(almacen.estaAutenticado).toBe(false)
    expect(almacen.estaInicializado).toBe(false)
    expect(almacen.usuarioActual).toBeNull()
    expect(almacen.nombreUsuario).toBeNull()
    expect(almacen.correoUsuario).toBeNull()
    expect(almacen.contextoEmpresarial).toBeNull()
    expect(servicio.iniciarSesion).not.toHaveBeenCalled()
    expect(servicio.consultarSesion).not.toHaveBeenCalled()
  })

  it('confirma inicio de sesión antes de exponer identidad y contexto recibidos', async () => {
    const respuesta = crearRespuestaAutenticada(0)
    servicio.iniciarSesion.mockResolvedValue(respuesta)
    await expect(almacen.iniciarSesion(credenciales)).resolves.toBe(true)
    expect(almacen.estado).toBe('autenticada')
    expect(almacen.estaAutenticado).toBe(true)
    expect(almacen.usuarioActual.id).toBe(0)
    expect(almacen.nombreUsuario).toBe('Persona de prueba')
    expect(almacen.correoUsuario).toBe('persona@example.test')
    expect(almacen.roles).toEqual(['ventas'])
    expect(almacen.permisos).toEqual(['ventas.consultar'])
    expect(almacen.empresasAutorizadas[0].id).toBe('empresa-1')
    expect(almacen.sucursalesAutorizadas[0].id).toBe('sucursal-1')
    expect(almacen.existeContextoEmpresarial).toBe(true)
    expect(almacen.expiraEn).toBe('2030-02-03T04:05:06Z')
    expect(JSON.stringify(pinia.state.value.sesion)).not.toContain(credenciales.contrasena)
  })

  it('valida localmente las credenciales sin enviarlas ni guardarlas en Pinia', async () => {
    await expect(almacen.iniciarSesion({ correo: 'correo-inválido', contrasena: 'secreto' })).resolves.toBe(false)
    expect(servicio.iniciarSesion).not.toHaveBeenCalled()
    expect(almacen.error.tipo).toBe('contrato')
    expect(JSON.stringify(pinia.state.value.sesion)).not.toContain('secreto')
    expect(Object.keys(pinia.state.value.sesion)).not.toContain('contrasena')
  })

  it('rechaza respuestas incompatibles sin tratar la identidad incompleta como autenticada', async () => {
    servicio.iniciarSesion.mockResolvedValue({ usuario: { nombre: 'Sin identificador' }, sesion: { autenticada: true } })
    await expect(almacen.iniciarSesion(credenciales)).resolves.toBe(false)
    expect(almacen.estado).toBe('noVerificable')
    expect(almacen.estaAutenticado).toBe(false)
    expect(almacen.usuarioActual).toBeNull()
    expect(almacen.error.tipo).toBe('contrato')
  })

  it.each([
    [crearErrorApi({ tipo: 'credencialesInvalidas', estado: 401 }), 'noAutenticada'],
    [crearErrorApi({ tipo: 'validacion', estado: 422, claveMensaje: 'errores.api.validacion' }), 'noVerificable'],
    [crearErrorApi({ tipo: 'limite', estado: 429, claveMensaje: 'errores.api.demasiadasSolicitudes' }), 'noVerificable'],
    [crearErrorApi({ tipo: 'conexion' }), 'noVerificable'],
    [crearErrorApi({ tipo: 'tiempo' }), 'noVerificable'],
  ])('normaliza fallo de inicio (%s) sin conservar el mensaje sensible', async (fallo, estadoEsperado) => {
    servicio.iniciarSesion.mockRejectedValue(fallo)
    await expect(almacen.iniciarSesion(credenciales)).resolves.toBe(false)
    expect(almacen.estado).toBe(estadoEsperado)
    expect(JSON.stringify(almacen.error)).not.toContain('respuesta sensible')
    expect(JSON.stringify(almacen.error)).not.toContain('No almacenar esta clave')
  })

  it('verifica una sesión y conserva explícitamente la respuesta no autenticada', async () => {
    servicio.consultarSesion
      .mockResolvedValueOnce(crearRespuestaAutenticada())
      .mockResolvedValueOnce({ sesion: { autenticada: false } })
    await expect(almacen.verificarSesion()).resolves.toBe(true)
    expect(almacen.estaVerificando).toBe(false)
    expect(almacen.estaInicializado).toBe(true)
    expect(almacen.estaAutenticado).toBe(true)
    await expect(almacen.verificarSesion()).resolves.toBe(false)
    expect(almacen.estado).toBe('noAutenticada')
    expect(almacen.usuarioActual).toBeNull()
  })

  it.each([
    [crearErrorApi({ tipo: 'noAutenticado', estado: 401 }), 'noAutenticada'],
    [crearErrorApi({ tipo: 'accesoDenegado', estado: 403 }), 'noVerificable'],
    [crearErrorApi({ tipo: 'sesionExpirada', estado: 419 }), 'noAutenticada'],
    [crearErrorApi({ tipo: 'conexion' }), 'noVerificable'],
    [crearErrorApi({ tipo: 'tiempo' }), 'noVerificable'],
  ])('distingue sesión no autenticada de verificación fallida (%s)', async (fallo, estadoEsperado) => {
    servicio.consultarSesion.mockRejectedValue(fallo)
    await expect(almacen.verificarSesion()).resolves.toBe(false)
    expect(almacen.estado).toBe(estadoEsperado)
    expect(almacen.estaAutenticado).toBe(false)
    expect(almacen.estaInicializado).toBe(true)
  })

  it('trata configuración de autenticación ausente como sesión no verificable', async () => {
    servicio.consultarSesion.mockRejectedValue(crearErrorApi({ tipo: 'configuracion' }))
    await expect(almacen.inicializarSesion()).resolves.toBe(false)
    expect(almacen.estado).toBe('noVerificable')
    expect(almacen.usuarioActual).toBeNull()
  })

  it('deduplica verificaciones concurrentes y limita la solicitud al servicio', async () => {
    const pendiente = aplazar()
    servicio.consultarSesion.mockReturnValue(pendiente.promesa)
    const primera = almacen.verificarSesion()
    const segunda = almacen.verificarSesion()
    expect(servicio.consultarSesion).toHaveBeenCalledTimes(1)
    expect(almacen.estado).toBe('verificando')
    pendiente.resolver({ sesion: { autenticada: false } })
    await expect(primera).resolves.toBe(false)
  })

  it('deduplica inicios simultáneos y nunca guarda credenciales en el estado del almacén', async () => {
    const pendiente = aplazar()
    servicio.iniciarSesion.mockReturnValue(pendiente.promesa)
    const primera = almacen.iniciarSesion(credenciales)
    const segunda = almacen.iniciarSesion(credenciales)
    expect(servicio.iniciarSesion).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(pinia.state.value.sesion)).not.toContain(credenciales.contrasena)
    pendiente.resolver(crearRespuestaAutenticada())
    await expect(primera).resolves.toBe(true)
  })

  it('cierra la sesión, elimina identidad y contexto y conserva preferencias visuales', async () => {
    servicio.iniciarSesion.mockResolvedValue(crearRespuestaAutenticada())
    await almacen.iniciarSesion(credenciales)
    const preferencias = useAlmacenPreferencias(pinia)
    preferencias.cambiarTema('oscuro')
    preferencias.cambiarDensidad('amplia')
    await expect(almacen.cerrarSesion()).resolves.toBe(true)
    expect(servicio.cerrarSesion).toHaveBeenCalledTimes(1)
    expect(almacen.estado).toBe('noAutenticada')
    expect(almacen.estaAutenticado).toBe(false)
    expect(almacen.usuario).toBeNull()
    expect(almacen.sesion).toBeNull()
    expect(almacen.contextoEmpresarial).toBeNull()
    expect(almacen.cierreRemotoConfirmado).toBe(true)
    expect(preferencias.tema).toBe('oscuro')
    expect(preferencias.densidad).toBe('amplia')
  })

  it('retira acceso local desde el inicio del cierre y reporta si el servidor no lo confirmó', async () => {
    servicio.iniciarSesion.mockResolvedValue(crearRespuestaAutenticada())
    await almacen.iniciarSesion(credenciales)
    const pendiente = aplazar()
    servicio.cerrarSesion.mockReturnValue(pendiente.promesa)
    const cerrar = almacen.cerrarSesion()
    expect(almacen.estaCerrandoSesion).toBe(true)
    expect(almacen.estaAutenticado).toBe(false)
    expect(almacen.usuarioActual).toBeNull()
    pendiente.rechazar(crearErrorApi({ tipo: 'conexion' }))
    await expect(cerrar).resolves.toBe(false)
    expect(almacen.estado).toBe('noVerificable')
    expect(almacen.cierreRemotoConfirmado).toBe(false)
    expect(almacen.error.tipo).toBe('conexion')
  })

  it('una respuesta tardía de inicio no puede restaurar la sesión después de cerrar', async () => {
    const loginPendiente = aplazar()
    servicio.iniciarSesion.mockReturnValue(loginPendiente.promesa)
    const login = almacen.iniciarSesion(credenciales)
    const cerrar = almacen.cerrarSesion()
    expect(almacen.estaAutenticado).toBe(false)
    await expect(cerrar).resolves.toBe(true)
    loginPendiente.resolver(crearRespuestaAutenticada('usuario-anterior'))
    await expect(login).resolves.toBe(false)
    expect(almacen.estado).toBe('noAutenticada')
    expect(almacen.usuarioActual).toBeNull()
  })

  it('una verificación tardía después del cierre no restaura identidad antigua', async () => {
    const verificacionPendiente = aplazar()
    servicio.consultarSesion.mockReturnValue(verificacionPendiente.promesa)
    const verificar = almacen.verificarSesion()
    const cerrar = almacen.cerrarSesion()
    await expect(cerrar).resolves.toBe(true)
    verificacionPendiente.resolver(crearRespuestaAutenticada('usuario-anterior'))
    await expect(verificar).resolves.toBe(false)
    expect(almacen.estado).toBe('noAutenticada')
    expect(almacen.usuarioActual).toBeNull()
  })

  it('cancela operaciones obsoletas al limpiar sesión local', async () => {
    const pendiente = aplazar()
    servicio.consultarSesion.mockReturnValue(pendiente.promesa)
    const verificar = almacen.verificarSesion()
    const senal = servicio.consultarSesion.mock.calls[0][0].signal
    almacen.limpiarSesionLocal()
    expect(senal.aborted).toBe(true)
    pendiente.resolver(crearRespuestaAutenticada())
    await expect(verificar).resolves.toBe(false)
    expect(almacen.estado).toBe('noAutenticada')
    expect(almacen.estaAutenticado).toBe(false)
  })

  it('no reemplaza identidad cuando la consulta tardía pertenece a otro usuario', async () => {
    servicio.consultarSesion.mockResolvedValue(crearRespuestaAutenticada('usuario-actual'))
    await almacen.verificarSesion()
    servicio.consultarUsuario.mockResolvedValue({ ...crearRespuestaAutenticada('otro-usuario').usuario })
    await expect(almacen.consultarUsuario()).resolves.toBe(false)
    expect(almacen.usuarioActual.id).toBe('usuario-actual')
    expect(almacen.error.tipo).toBe('contrato')
  })

  it('comparte refs entre useSesion y useAutenticacion sin crear otro almacén', async () => {
    const sesion = useSesion()
    const autenticacion = useAutenticacion()
    expect(sesion.estaAutenticado.value).toBe(false)
    expect(autenticacion.usuarioActual.value).toBeNull()
    expect(autenticacion.limpiarErrores).toBeTypeOf('function')
    expect(crearServicioAutenticacionSimulado).toHaveBeenCalledTimes(1)
    servicio.consultarSesion.mockResolvedValue(crearRespuestaAutenticada())
    await expect(autenticacion.verificarSesion()).resolves.toBe(true)
    expect(servicio.consultarSesion).toHaveBeenCalledTimes(1)
    expect(sesion.estaAutenticado.value).toBe(true)
    expect(autenticacion.usuarioActual.value.id).toBe('usuario-1')
  })

  it('limpia los errores sin cambiar la identidad ni las preferencias', async () => {
    servicio.iniciarSesion.mockRejectedValue(crearErrorApi({ tipo: 'credencialesInvalidas', estado: 401 }))
    await almacen.iniciarSesion(credenciales)
    const preferencias = useAlmacenPreferencias(pinia)
    preferencias.cambiarIdioma('en-US')
    expect(almacen.error).not.toBeNull()
    almacen.limpiarError()
    expect(almacen.error).toBeNull()
    expect(almacen.estado).toBe('noAutenticada')
    expect(preferencias.idioma).toBe('en-US')
  })
})
