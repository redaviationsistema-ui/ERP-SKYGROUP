// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { setActivePinia } from 'pinia'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { useAlmacenContextoEmpresarial } from '@/almacenes/contexto-empresarial.almacen'
import { EmpresaEmpresarialSchema, SucursalEmpresarialSchema } from '@/modulos/autenticacion/contratos/contexto-empresarial.contratos'
import { registrarGuardiaAutorizacion } from '@/rutas/guardias/autorizacion.guardia'
import { establecerSesionSolicitud } from '@/servicios/api/gestor-solicitudes'

const { servicio } = vi.hoisted(() => ({ servicio: {} }))
vi.mock('@/modulos/autenticacion/servicios/autenticacion.servicio', () => ({
  crearServicioAutenticacion: () => servicio,
}))

const componente = { template: '<div />' }
let pinia

function autenticar({ contextoEmpresarial = null, empresasAutorizadas = null, sucursalesAutorizadas = null, permisos = ['empresa.leer'] } = {}) {
  const almacen = useAlmacenSesion(pinia)
  almacen.$patch({
    usuario: { id: 'usuario-1', empresasAutorizadas, sucursalesAutorizadas, roles: ['operador'], permisos },
    sesion: { autenticada: true, contextoEmpresarial },
    estado: 'autenticada',
  })
  establecerSesionSolicitud(almacen.usuarioActual.id)
  return almacen
}

function crearEnrutador() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: componente, meta: { zonaEmpresarial: true, requiereAutenticacion: true }, children: [
        { path: 'panel', name: 'panel', component: componente, meta: { requiereEmpresa: true, requisitosAutorizacion: { permiso: 'empresa.leer' } } },
      ] },
      { path: '/autenticacion/seleccionar-empresa', name: 'autenticacion-seleccionar-empresa', component: componente, meta: { requiereAutenticacion: true, requiereEmpresa: false } },
      { path: '/acceso-denegado', name: 'acceso-denegado', component: componente },
    ],
  })
}

describe('contexto empresarial multiempresa', () => {
  beforeEach(() => {
    pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    Object.assign(servicio, {
      consultarEmpresasAutorizadas: vi.fn(),
      consultarSucursalesAutorizadas: vi.fn(),
      consultarContextoActivo: vi.fn(),
      seleccionarEmpresa: vi.fn(),
      seleccionarSucursal: vi.fn(),
      cambiarContextoEmpresarial: vi.fn(),
    })
  })

  afterEach(() => {
    setActivePinia(undefined)
    vi.clearAllMocks()
  })

  it('valida IDs textuales y numéricos y descarta monedas y zonas inválidas', () => {
    expect(EmpresaEmpresarialSchema.safeParse({ id: 7, moneda: 'MXN', zonaHoraria: 'America/Mexico_City' }).success).toBe(true)
    expect(EmpresaEmpresarialSchema.safeParse({ id: 'empresa-a', moneda: 'PESOS' }).success).toBe(false)
    expect(SucursalEmpresarialSchema.safeParse({ id: 'sucursal-a', empresaId: 2, zonaHoraria: 'zona-inventada' }).success).toBe(false)
  })

  it('solo permite seleccionar empresas autorizadas y filtra sucursales por empresa', async () => {
    autenticar({
      empresasAutorizadas: [{ id: 'empresa-a', nombre: 'A' }, { id: 'empresa-b', nombre: 'B' }],
      sucursalesAutorizadas: [{ id: 1, empresaId: 'empresa-a' }, { id: 2, empresaId: 'empresa-b' }],
    })
    const almacen = useAlmacenContextoEmpresarial()
    await almacen.cargarEmpresas()
    expect(almacen.seleccionarEmpresaProvisional('empresa-ajena')).toBe(false)
    expect(almacen.seleccionarEmpresaProvisional('empresa-a')).toBe(true)
    await almacen.cargarSucursales('empresa-a')
    expect(almacen.sucursalesDisponibles.map(({ id }) => id)).toEqual([1])
    expect(almacen.seleccionarSucursalProvisional(2)).toBe(false)
  })

  it('solo publica contexto y permisos después de la confirmación de servidor', async () => {
    const sesion = autenticar({ empresasAutorizadas: [{ id: 'empresa-a', nombre: 'A' }] })
    servicio.seleccionarEmpresa.mockResolvedValue({ contexto: { empresaId: 'empresa-a', moneda: 'MXN' }, permisos: ['ventas.leer'], roles: ['capturista'] })
    const almacen = useAlmacenContextoEmpresarial()
    await almacen.cargarEmpresas()
    almacen.seleccionarEmpresaProvisional('empresa-a')
    expect(sesion.contextoEmpresarial).toBeNull()
    expect(await almacen.confirmarContexto()).toBe(true)
    expect(sesion.contextoEmpresarial.empresaId).toBe('empresa-a')
    expect(sesion.permisos).toEqual(['ventas.leer'])
  })

  it('limpia contexto y permisos si el cambio queda sin confirmar', async () => {
    const sesion = autenticar({ contextoEmpresarial: { empresaId: 'empresa-a' }, empresasAutorizadas: [{ id: 'empresa-a' }, { id: 'empresa-b' }] })
    servicio.cambiarContextoEmpresarial.mockRejectedValue(new Error('servicio no configurado'))
    const almacen = useAlmacenContextoEmpresarial()
    await almacen.cargarEmpresas()
    almacen.seleccionarEmpresaProvisional('empresa-b')
    expect(await almacen.confirmarContexto()).toBe(false)
    expect(sesion.contextoEmpresarial).toBeNull()
    expect(sesion.permisos).toEqual([])
    expect(almacen.estadoCambio).toBe('error')
  })

  it('descarta respuestas tardías de sucursales tras cambiar la empresa provisional', async () => {
    autenticar({ empresasAutorizadas: [{ id: 'empresa-a' }, { id: 'empresa-b' }] })
    let responderEmpresaA
    servicio.consultarSucursalesAutorizadas.mockImplementation((empresaId) => (
      empresaId === 'empresa-a'
        ? new Promise((resolver) => { responderEmpresaA = resolver })
        : Promise.resolve([{ id: 'sucursal-b', empresaId: 'empresa-b' }])
    ))
    const almacen = useAlmacenContextoEmpresarial()
    await almacen.cargarEmpresas()
    almacen.seleccionarEmpresaProvisional('empresa-a')
    const respuestaObsoleta = almacen.cargarSucursales('empresa-a')
    almacen.seleccionarEmpresaProvisional('empresa-b')
    await almacen.cargarSucursales('empresa-b')
    responderEmpresaA([{ id: 'sucursal-a', empresaId: 'empresa-a' }])
    await respuestaObsoleta
    expect(almacen.sucursalesDisponibles.map(({ id }) => id)).toEqual(['sucursal-b'])
  })

  it('verifica el contexto activo contra el conjunto de empresas autorizadas', async () => {
    const sesion = autenticar({ empresasAutorizadas: [{ id: 0, nombre: 'Empresa cero' }] })
    servicio.consultarContextoActivo.mockResolvedValue({ contexto: { empresaId: 0, moneda: 'MXN' }, roles: ['operador'], permisos: ['panel.consultar'] })
    const almacen = useAlmacenContextoEmpresarial()
    expect(await almacen.verificarContextoActivo()).toBe(true)
    expect(sesion.contextoEmpresarial).toMatchObject({ empresaId: 0, moneda: 'MXN' })
    expect(sesion.permisos).toEqual(['panel.consultar'])
  })

  it('redirige a selección una sola vez, acepta el identificador cero y no crea un ciclo', async () => {
    const sesion = autenticar()
    const router = crearEnrutador()
    const retirar = registrarGuardiaAutorizacion(router, pinia)
    await router.push({ name: 'panel' })
    expect(router.currentRoute.value.name).toBe('autenticacion-seleccionar-empresa')
    expect(router.currentRoute.value.query).toEqual({ destino: 'panel' })
    await router.push({ name: 'autenticacion-seleccionar-empresa' })
    expect(router.currentRoute.value.name).toBe('autenticacion-seleccionar-empresa')
    expect(sesion.confirmarContextoEmpresarial({ contexto: { empresaId: 0 }, permisos: ['empresa.leer'] })).toBe(true)
    await router.push({ name: 'panel' })
    expect(router.currentRoute.value.name).toBe('panel')
    retirar()
  })
})
