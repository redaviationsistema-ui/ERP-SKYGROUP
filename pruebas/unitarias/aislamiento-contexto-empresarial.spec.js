// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setActivePinia } from 'pinia'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { useColeccion } from '@/compartido/composables/useColeccion'
import {
  establecerSesionSolicitud,
  obtenerEstadoGestorSolicitudes,
  registrarManejadorRespuesta401,
  registrarSolicitudContextual,
  registrarSolicitudAxios,
  finalizarSolicitudAxios,
} from '@/servicios/api/gestor-solicitudes'

const { servicioAutenticacion } = vi.hoisted(() => ({ servicioAutenticacion: {} }))
vi.mock('@/modulos/autenticacion/servicios/autenticacion.servicio', () => ({
  crearServicioAutenticacion: () => servicioAutenticacion,
}))

let pinia

function autenticar(empresaId) {
  const sesion = useAlmacenSesion(pinia)
  sesion.$patch({
    usuario: { id: 'usuario-contexto', nombre: 'Operador', permisos: ['registros.consultar'], roles: [] },
    sesion: { autenticada: true, contextoEmpresarial: { empresaId } },
    estado: 'autenticada',
  })
  establecerSesionSolicitud('usuario-contexto')
  expect(sesion.confirmarContextoEmpresarial({ contexto: { empresaId }, permisos: ['registros.consultar'], roles: [] })).toBe(true)
  return sesion
}

describe('aislamiento transversal de solicitudes por contexto', () => {
  beforeEach(() => {
    pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    for (const nombre of ['consultarEmpresasAutorizadas', 'consultarSucursalesAutorizadas', 'consultarContextoActivo', 'seleccionarEmpresa', 'seleccionarSucursal', 'cambiarContextoEmpresarial']) {
      servicioAutenticacion[nombre] = vi.fn()
    }
  })

  afterEach(() => setActivePinia(undefined))

  it('descarta una lectura tardía de A y conserva el registro homónimo de B', async () => {
    const sesion = autenticar('empresa-a')
    let resolverEmpresaA
    const servicio = {
      listar: vi.fn(() => {
        const empresaId = obtenerEstadoGestorSolicitudes().empresaId
        if (empresaId === 'empresa-a') {
          return new Promise((resolver) => { resolverEmpresaA = () => resolver({ datos: [{ id: 1, nombre: 'Dato A' }] }) })
        }
        return Promise.resolve({ datos: [{ id: 1, nombre: 'Dato B' }] })
      }),
    }
    const coleccion = useColeccion(servicio)
    const consultaA = coleccion.cargar()
    expect(typeof resolverEmpresaA).toBe('function')

    expect(sesion.iniciarCambioContextoEmpresarial()).toBe(true)
    expect(coleccion.registros.value).toEqual([])
    expect(sesion.confirmarContextoEmpresarial({ contexto: { empresaId: 'empresa-b' }, permisos: ['registros.consultar'], roles: [] })).toBe(true)
    await coleccion.cargar()
    expect(coleccion.registros.value).toEqual([{ id: 1, nombre: 'Dato B' }])

    resolverEmpresaA()
    await consultaA
    expect(coleccion.registros.value).toEqual([{ id: 1, nombre: 'Dato B' }])
  })

  it('no inicia un cambio voluntario mientras exista una escritura abierta', async () => {
    const sesion = autenticar('empresa-a')
    // El seguimiento de escritura representa operaciones que no exponen una cancelación segura.
    const escritura = registrarSolicitudContextual(undefined, { tipo: 'escritura' })
    expect(sesion.iniciarCambioContextoEmpresarial()).toBe(false)
    escritura.cerrar()
    expect(sesion.iniciarCambioContextoEmpresarial()).toBe(true)
  })

  it('no invalida una sesión nueva por el 401 tardío de la anterior', () => {
    const manejar401 = vi.fn()
    const retirar = registrarManejadorRespuesta401(manejar401)
    establecerSesionSolicitud('persona-anterior')
    const solicitudAntigua = registrarSolicitudAxios({ method: 'get', __erpAlcanceSolicitud: 'sesion' })
    establecerSesionSolicitud('persona-nueva')
    const resultado = finalizarSolicitudAxios(solicitudAntigua, { response: { status: 401 } })
    expect(resultado.vigente).toBe(false)
    expect(manejar401).not.toHaveBeenCalled()
    retirar()
  })

  it('invalida la sesión actual ante un 401 empresarial vigente', () => {
    const manejar401 = vi.fn()
    const retirar = registrarManejadorRespuesta401(manejar401)
    establecerSesionSolicitud('persona-actual')
    const solicitud = registrarSolicitudAxios({ method: 'get', __erpAlcanceSolicitud: 'sesion' })
    const resultado = finalizarSolicitudAxios(solicitud, { response: { status: 401 } })
    expect(resultado.vigente).toBe(true)
    expect(manejar401).toHaveBeenCalledWith(expect.objectContaining({ usuarioId: 'persona-actual' }))
    retirar()
  })
})
