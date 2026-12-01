// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { evaluarModoDemostracion } from '@/aplicacion/configuracion/demostracion'
import { registrarSolicitudAxios, establecerTransporteDemostracion } from '@/servicios/api/gestor-solicitudes'
import { crearServicioDemostracion } from '@/desarrollo/demostracion.servicio'
import { RespuestaAutenticacionSchema } from '@/modulos/autenticacion/contratos/autenticacion.contratos'
import { ContextoConfirmadoSchema } from '@/modulos/autenticacion/contratos/contexto-empresarial.contratos'

afterEach(() => establecerTransporteDemostracion(false))

describe('aislamiento del modo demostración', () => {
  it('requiere simultáneamente desarrollo, modo development y bandera explícita', () => {
    const entornoDemo = { DEV: true, PROD: false, MODE: 'development', VITE_MODO_DEMOSTRACION: 'true' }
    expect(evaluarModoDemostracion(entornoDemo, 'localhost')).toBe(true)
    expect(evaluarModoDemostracion(entornoDemo, '127.0.0.1')).toBe(true)
    expect(evaluarModoDemostracion(entornoDemo, '::1')).toBe(true)
    expect(evaluarModoDemostracion(entornoDemo, 'erp.example.com')).toBe(false)
    expect(evaluarModoDemostracion(entornoDemo, '192.168.1.20')).toBe(false)
    expect(evaluarModoDemostracion({ DEV: false, PROD: true, MODE: 'production', VITE_MODO_DEMOSTRACION: 'true' })).toBe(false)
    expect(evaluarModoDemostracion({ DEV: true, PROD: false, MODE: 'test', VITE_MODO_DEMOSTRACION: 'true' })).toBe(false)
    expect(evaluarModoDemostracion({ DEV: true, PROD: false, MODE: 'development', VITE_MODO_DEMOSTRACION: 'false' })).toBe(false)
  })

  it('produce una identidad local compatible con Zod, sin credenciales ni persistencia', async () => {
    const servicio = crearServicioDemostracion()
    const respuesta = await servicio.iniciarSesionDemostracion()
    expect(RespuestaAutenticacionSchema.safeParse(respuesta).success).toBe(true)
    expect(respuesta.usuario.id).toMatch(/^demo:/)
    expect(respuesta.usuario.correo).toBe('admin@erp.local')
    expect(respuesta.usuario.roles).toEqual(['Administrador de demostración'])
    expect(respuesta).not.toHaveProperty('credencial')
    expect(localStorage.length).toBe(0)
    const empresas = await servicio.consultarEmpresasAutorizadas()
    const sucursales = await servicio.consultarSucursalesAutorizadas(empresas[0].id)
    expect(empresas[0].nombre).toBe('Sky Group')
    expect(sucursales[0].nombre).toBe('Oficina central')
    expect(ContextoConfirmadoSchema.safeParse(await servicio.cambiarContextoEmpresarial(empresas[0].id, sucursales[0].id)).success).toBe(true)
  })

  it('bloquea Axios antes del adaptador y no intenta una ruta de respaldo', () => {
    establecerTransporteDemostracion(true)
    expect(() => registrarSolicitudAxios({ method: 'get', url: '/api/privado', __erpSolicitudIgnorada: true }))
      .toThrow('El transporte HTTP está bloqueado durante la sesión de demostración.')
  })
})
