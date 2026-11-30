// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clienteApi } from '@/servicios/api/cliente'
import { obtenerClaveMensajeErrorApi } from '@/servicios/api/errores'
import { crearConfiguracionAutenticacion } from '@/modulos/autenticacion/configuraciones/autenticacion.configuracion'
import {
  CredencialesInicioSesionSchema,
  RespuestaAutenticacionSchema,
  RespuestaSesionSchema,
  RestablecimientoContrasenaSchema,
  SolicitudRecuperacionContrasenaSchema,
} from '@/modulos/autenticacion/contratos/autenticacion.contratos'
import {
  crearServicioAutenticacion,
  iniciarSesion as iniciarSesionSinRutas,
} from '@/modulos/autenticacion/servicios/autenticacion.servicio'
import { crearErrorApiSimulado, crearRespuestaApiSimulada, crearSolicitudSimulada } from '../utilidades/solicitudSimulada'

const BASE_API = 'https://api.example.test/api/v1'
const rutas = {
  iniciarSesion: 'autenticacion/iniciar-sesion',
  cerrarSesion: 'autenticacion/cerrar-sesion',
  consultarSesion: 'autenticacion/sesion',
  consultarUsuario: 'usuario-actual',
  solicitarRecuperacionContrasena: 'autenticacion/recuperacion',
  restablecerContrasena: 'autenticacion/restablecimiento',
}
const identidad = { id: 0, nombre: 'Usuario de prueba', correo: 'persona@example.test' }
const respuestaAutenticacion = {
  usuario: identidad,
  sesion: { autenticada: true },
  camposIgnorados: 'no exponer datos arbitrarios',
}

const baseUrlOriginal = clienteApi.defaults.baseURL
let simulacion

function prepararCliente(respuestas = []) {
  clienteApi.defaults.baseURL = BASE_API
  simulacion = crearSolicitudSimulada({ respuestas })
  return simulacion.solicitudes
}

function crearServicio(ajustes = {}) {
  return crearServicioAutenticacion(crearConfiguracionAutenticacion({
    urlBase: BASE_API,
    rutas,
    ...ajustes,
  }))
}

afterEach(() => {
  simulacion?.restaurar()
  simulacion = null
  clienteApi.defaults.baseURL = baseUrlOriginal
  vi.restoreAllMocks()
})

describe('contratos de autenticación', () => {
  it('valida credenciales sin transformar la contraseña ni imponer longitud máxima', () => {
    const contrasena = ` ${'x'.repeat(700)} `
    expect(CredencialesInicioSesionSchema.parse({ correo: 'persona@example.test', contrasena }).contrasena).toBe(contrasena)
    expect(CredencialesInicioSesionSchema.safeParse({ correo: 'no-es-correo', contrasena: 'x' }).success).toBe(false)
  })

  it('valida recuperación y restablecimiento sin reglas locales de contraseña', () => {
    expect(SolicitudRecuperacionContrasenaSchema.safeParse({ correo: 'persona@example.test' }).success).toBe(true)
    expect(RestablecimientoContrasenaSchema.safeParse({
      correo: 'persona@example.test', token: 'token-de-prueba', contrasena: 'x', confirmacionContrasena: 'x',
    }).success).toBe(true)
    expect(RestablecimientoContrasenaSchema.safeParse({
      correo: 'persona@example.test', token: 'token', contrasena: 'x', confirmacionContrasena: 'y',
    }).success).toBe(false)
  })

  it('exige identidad y sesión autenticada completas y conserva el estado no autenticado', () => {
    expect(RespuestaAutenticacionSchema.safeParse(respuestaAutenticacion).success).toBe(true)
    expect(RespuestaAutenticacionSchema.safeParse({ usuario: {}, sesion: { autenticada: true } }).success).toBe(false)
    expect(RespuestaSesionSchema.safeParse({ sesion: { autenticada: false } }).success).toBe(true)
    expect(RespuestaSesionSchema.safeParse({ sesion: { autenticada: true } }).success).toBe(false)
  })
})

describe('servicio de autenticación', () => {
  it('no realiza solicitudes al importarse y bloquea operaciones sin rutas configuradas', async () => {
    const solicitudes = prepararCliente()
    expect(solicitudes).toHaveLength(0)
    await expect(iniciarSesionSinRutas({ correo: 'persona@example.test', contrasena: 'secreto' }))
      .rejects.toMatchObject({ tipo: 'configuracion', name: 'ErrorServicioAutenticacion' })
    expect(solicitudes).toHaveLength(0)
  })

  it('mantiene las operaciones multiempresa configurables y usa Axios centralizado', async () => {
    const rutasContexto = {
      ...rutas,
      consultarEmpresasAutorizadas: 'empresas-autorizadas',
      consultarSucursalesAutorizadas: 'empresas/:empresaId/sucursales-autorizadas',
      consultarContextoActivo: 'contexto-empresarial',
      seleccionarEmpresa: 'contexto-empresarial/empresa',
      seleccionarSucursal: 'contexto-empresarial/sucursal',
      cambiarContextoEmpresarial: 'contexto-empresarial',
    }
    const solicitudes = prepararCliente([
      { cuerpo: { empresas: [{ id: 0, nombre: 'Empresa autorizada' }] } },
      { cuerpo: { sucursales: [{ id: 'sucursal-1', empresaId: 0 }] } },
      { cuerpo: { contexto: { empresaId: 0 } } },
      { cuerpo: { contexto: { empresaId: 0 } } },
      { cuerpo: { contexto: { empresaId: 0, sucursalId: 'sucursal-1' } } },
      { cuerpo: { contexto: { empresaId: 0, sucursalId: null } } },
    ])
    const servicio = crearServicio({ rutas: rutasContexto })

    await expect(servicio.consultarEmpresasAutorizadas()).resolves.toEqual([{ id: 0, nombre: 'Empresa autorizada' }])
    await expect(servicio.consultarSucursalesAutorizadas(0)).resolves.toEqual([{ id: 'sucursal-1', empresaId: 0 }])
    await expect(servicio.consultarContextoActivo()).resolves.toMatchObject({ contexto: { empresaId: 0 } })
    await expect(servicio.seleccionarEmpresa(0)).resolves.toMatchObject({ contexto: { empresaId: 0 } })
    await expect(servicio.seleccionarSucursal(0, 'sucursal-1')).resolves.toMatchObject({ contexto: { sucursalId: 'sucursal-1' } })
    await expect(servicio.cambiarContextoEmpresarial(0, null)).resolves.toMatchObject({ contexto: { empresaId: 0 } })

    expect(solicitudes.map(({ metodo, ruta }) => [metodo, ruta])).toEqual([
      ['GET', 'empresas-autorizadas'],
      ['GET', 'empresas/:empresaId/sucursales-autorizadas'],
      ['GET', 'contexto-empresarial'],
      ['POST', 'contexto-empresarial/empresa'],
      ['POST', 'contexto-empresarial/sucursal'],
      ['POST', 'contexto-empresarial'],
    ])
    expect(solicitudes[1].parametros).toEqual({ empresaId: 0 })
    expect(JSON.parse(solicitudes[3].cuerpo)).toEqual({ empresaId: 0 })
    expect(JSON.parse(solicitudes[4].cuerpo)).toEqual({ empresaId: 0, sucursalId: 'sucursal-1' })
    expect(solicitudes.every(({ configuracion }) => configuracion.withCredentials === false)).toBe(true)
  })

  it('rechaza operaciones de contexto sin endpoint configurado y no genera tráfico', async () => {
    const solicitudes = prepararCliente()
    await expect(crearServicio().consultarEmpresasAutorizadas())
      .rejects.toMatchObject({ tipo: 'configuracion', name: 'ErrorServicioAutenticacion' })
    expect(solicitudes).toHaveLength(0)
  })

  it('usa Axios centralizado en las seis operaciones y serializa campos configurables', async () => {
    const solicitudes = prepararCliente([
      { cuerpo: respuestaAutenticacion },
      crearRespuestaApiSimulada({ estado: 204 }),
      { cuerpo: { sesion: { autenticada: true }, usuario: identidad } },
      { cuerpo: identidad },
      { cuerpo: { message: 'No revelar si existe el correo.' } },
      { cuerpo: { token: 'no regresar el cuerpo sensible.' } },
    ])
    const servicio = crearServicio()
    const datosAutenticacion = await servicio.iniciarSesion({ correo: 'persona@example.test', contrasena: ' SeCreTo ' })
    expect(datosAutenticacion.usuario.id).toBe(0)
    expect(datosAutenticacion.camposIgnorados).toBeUndefined()
    await expect(servicio.cerrarSesion()).resolves.toEqual({ cerrada: true })
    await expect(servicio.consultarSesion()).resolves.toMatchObject({ sesion: { autenticada: true }, usuario: identidad })
    await expect(servicio.consultarUsuario()).resolves.toEqual(identidad)
    await expect(servicio.solicitarRecuperacionContrasena({ correo: 'persona@example.test' })).resolves.toEqual({ solicitada: true })
    await expect(servicio.restablecerContrasena({
      correo: 'persona@example.test', token: 'token-privado', contrasena: 'NuevaClave', confirmacionContrasena: 'NuevaClave',
    })).resolves.toEqual({ restablecida: true })

    expect(solicitudes.map(({ metodo, ruta }) => [metodo, ruta])).toEqual([
      ['POST', rutas.iniciarSesion], ['POST', rutas.cerrarSesion], ['GET', rutas.consultarSesion],
      ['GET', rutas.consultarUsuario], ['POST', rutas.solicitarRecuperacionContrasena], ['POST', rutas.restablecerContrasena],
    ])
    expect(JSON.parse(solicitudes[0].cuerpo)).toEqual({ email: 'persona@example.test', password: ' SeCreTo ' })
    expect(JSON.parse(solicitudes[5].cuerpo)).toEqual({
      email: 'persona@example.test', token: 'token-privado', password: 'NuevaClave', password_confirmation: 'NuevaClave',
    })
    expect(solicitudes.every(({ configuracion }) => configuracion.withCredentials === false)).toBe(true)
  })

  it('permite adaptadores para respuestas Laravel sin aceptar identidad incompleta', async () => {
    prepararCliente([{ cuerpo: { data: { user_id: 17, full_name: 'María' }, authenticated: true } }])
    const servicio = crearServicio({
      adaptadores: {
        autenticacion: (cuerpo) => ({
          usuario: { id: cuerpo.data.user_id, nombre: cuerpo.data.full_name },
          sesion: { autenticada: cuerpo.authenticated },
        }),
      },
    })
    await expect(servicio.iniciarSesion({ correo: 'persona@example.test', contrasena: 'secreto' }))
      .resolves.toMatchObject({ usuario: { id: 17, nombre: 'María' } })
  })

  it('no revela respuestas de recuperación y no escribe credenciales en almacenamiento web', async () => {
    const solicitudes = prepararCliente([{ cuerpo: { message: 'correo registrado', token: 'secreto-respuesta' } }])
    const guardar = vi.spyOn(Storage.prototype, 'setItem')
    const servicio = crearServicio()
    const respuesta = await servicio.solicitarRecuperacionContrasena({ correo: 'persona@example.test' })
    expect(respuesta).toEqual({ solicitada: true })
    expect(solicitudes).toHaveLength(1)
    expect(guardar).not.toHaveBeenCalled()
    expect(JSON.stringify(respuesta)).not.toContain('secreto-respuesta')
  })

  it('rechaza URLs externas, rutas no configuradas y configuración de credenciales ambigua', async () => {
    const solicitudes = prepararCliente()
    expect(() => crearConfiguracionAutenticacion({ urlBase: BASE_API, rutas: { iniciarSesion: 'https://evil.test/login' } })).toThrow(TypeError)
    expect(crearConfiguracionAutenticacion({
      urlBase: BASE_API, estrategiaSesion: 'bearer', enviarCredenciales: true,
    }).enviarCredenciales).toBe(false)
    expect(() => crearConfiguracionAutenticacion({
      urlBase: BASE_API, estrategiaSesion: 'cookie', protegerCSRF: true, enviarCredenciales: true,
    })).toThrow(/ruta CSRF/)
    await expect(crearServicio({ rutas: {} }).consultarSesion()).rejects.toMatchObject({ tipo: 'configuracion' })
    expect(solicitudes).toHaveLength(0)
  })

  it('habilita cookies y CSRF solo con estrategia y configuración explícitas', async () => {
    const solicitudes = prepararCliente([
      crearRespuestaApiSimulada({ estado: 204 }),
      { cuerpo: respuestaAutenticacion },
    ])
    const servicio = crearServicio({
      estrategiaSesion: 'cookie', enviarCredenciales: true, protegerCSRF: true,
      rutas: { ...rutas, csrf: 'sanctum/csrf-cookie' },
    })
    await servicio.iniciarSesion({ correo: 'persona@example.test', contrasena: 'secreto' })
    expect(solicitudes.map(({ metodo, ruta, configuracion }) => [metodo, ruta, configuracion.withCredentials]))
      .toEqual([['GET', 'sanctum/csrf-cookie', true], ['POST', rutas.iniciarSesion, true]])
  })

  it('usa token Bearer solo desde un proveedor en memoria y nunca envía cookies en esa estrategia', async () => {
    const solicitudes = prepararCliente([crearRespuestaApiSimulada({ estado: 204 })])
    const servicio = crearServicio({ estrategiaSesion: 'bearer', obtenerTokenEnMemoria: () => 'token-en-memoria' })
    await servicio.cerrarSesion()
    expect(solicitudes[0].configuracion.headers.Authorization).toBe('Bearer token-en-memoria')
    expect(solicitudes[0].configuracion.withCredentials).toBe(false)
  })

  it('no conserva la credencial Bearer de una respuesta de inicio cancelada', async () => {
    clienteApi.defaults.baseURL = BASE_API
    let completarSolicitud
    const adaptador = vi.fn((configuracion) => new Promise((resolver) => {
      completarSolicitud = () => resolver({
        data: { ...respuestaAutenticacion, credencial: 'credencial-obsoleta' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: configuracion,
        request: {},
      })
    }))
    clienteApi.defaults.adapter = adaptador
    const servicio = crearServicio({ estrategiaSesion: 'bearer', obtenerTokenEnMemoria: () => null })
    const controlador = new AbortController()
    const inicio = servicio.iniciarSesion({ correo: 'persona@example.test', contrasena: 'secreto' }, { signal: controlador.signal })
    await vi.waitFor(() => expect(completarSolicitud).toBeTypeOf('function'))
    controlador.abort()
    completarSolicitud()
    await expect(inicio).rejects.toMatchObject({ api: { cancelado: true } })
    await expect(servicio.consultarSesion()).rejects.toMatchObject({ tipo: 'noAutenticado' })
    expect(adaptador).toHaveBeenCalledTimes(1)
  })

  it.each([
    [401, 'noAutenticado', 'errores.api.autenticacion'],
    [403, 'accesoDenegado', 'errores.api.accesoDenegado'],
    [419, 'sesionExpirada', 'errores.api.sesionExpirada'],
    [422, 'validacion', 'errores.api.validacion'],
    [429, 'limite', 'errores.api.demasiadasSolicitudes'],
  ])('normaliza HTTP %i sin revelar el cuerpo técnico ni reintentar', async (estado, tipo, claveMensaje) => {
    const solicitudes = prepararCliente([{
      estado,
      cuerpo: { code: 'AUTH-RECHAZADA', message: 'Secreto de servidor', errors: { password: ['Valor SeCreTo enviado.'] } },
    }])
    const servicio = crearServicio({ codigosError: estado === 401 ? { 'AUTH-RECHAZADA': 'credencialesInvalidas' } : {} })
    try {
      await servicio.iniciarSesion({ correo: 'persona@example.test', contrasena: 'SeCreTo' })
      throw new Error('Se esperaba el rechazo HTTP.')
    } catch (error) {
      expect(error.tipo).toBe(estado === 401 ? 'credencialesInvalidas' : tipo)
      expect(error.api.claveMensaje).toBe(estado === 401 ? 'errores.api.credencialesInvalidas' : claveMensaje)
      expect(error.api.mensajeServidor).toBeNull()
      expect(error.api.erroresCampos.password).toBeUndefined()
      expect(JSON.stringify(error)).not.toContain('SeCreTo')
      expect(JSON.stringify(error)).not.toContain('Secreto de servidor')
      expect(error.api.reintentable).toBe(false)
    }
    expect(solicitudes).toHaveLength(1)
  })

  it('no interpreta un 401 sin código contractual como credenciales inválidas', async () => {
    prepararCliente([{ estado: 401, cuerpo: { message: 'Respuesta sensible' } }])
    const servicio = crearServicio()
    try {
      await servicio.iniciarSesion({ correo: 'persona@example.test', contrasena: 'secreto' })
    } catch (error) {
      expect(error.tipo).toBe('noAutenticado')
      expect(error.api.claveMensaje).toBe('errores.api.autenticacion')
      expect(obtenerClaveMensajeErrorApi(error.api)).toBe('errores.api.autenticacion')
    }
  })

  it.each(['red', 'tiempo', 'cancelacion'])('normaliza %s sin reintentos', async (tipo) => {
    const solicitudes = prepararCliente([crearErrorApiSimulado(tipo)])
    const servicio = crearServicio()
    await expect(servicio.consultarSesion()).rejects.toMatchObject({ name: 'ErrorServicioAutenticacion', api: { reintentable: false } })
    expect(solicitudes).toHaveLength(1)
  })

  it('propaga cancelación del consumidor y rechaza respuestas de contrato incompatibles', async () => {
    const solicitudes = prepararCliente([{ cuerpo: { usuario: { nombre: 'Sin id' }, sesion: { autenticada: true } } }])
    const servicio = crearServicio()
    const controlador = new AbortController()
    controlador.abort()
    await expect(servicio.consultarSesion({ signal: controlador.signal })).rejects.toMatchObject({ api: { cancelado: true } })
    expect(solicitudes).toHaveLength(0)

    await expect(servicio.iniciarSesion({ correo: 'persona@example.test', contrasena: 'secreto' }))
      .rejects.toMatchObject({ name: 'ErrorContratoAutenticacion', tipo: 'contrato' })
    expect(solicitudes).toHaveLength(1)
  })
})
