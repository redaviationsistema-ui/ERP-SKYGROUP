// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { establecerSesionSolicitud, invalidarSesionSolicitud } from '@/servicios/api/gestor-solicitudes'
import { crearServicioInventario } from '@/modulos/inventario/servicios/inventario.servicio'
import { rutas } from '@/rutas'
import { crearGuardiaAutorizacion } from '@/rutas/guardias/autorizacion.guardia'

vi.mock('@/aplicacion/configuracion/demostracion', () => ({ modoDemostracionDisponible: true }))

const contexto = { empresaId: 'empresa-prueba', sucursalId: 'sucursal-prueba' }
const lectura = ['inventario.consultar', 'inventario.partes.consultar']
const permisos = [...lectura, 'inventario.partes.crear', 'inventario.partes.editar', 'inventario.partes.desactivar']
const parte = { numeroParte: 'PN-PRUEBA-903', descripcion: 'Registro sintético' }

describe('Catálogo local de partes', () => {
  let pinia
  let sesion
  let servicio

  function confirmar(actual = contexto, autorizados = permisos) {
    expect(sesion.confirmarContextoEmpresarial({ contexto: actual, permisos: autorizados })).toBe(true)
  }

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    sesion = useAlmacenSesion(pinia)
    sesion.sesion = { autenticada: true }
    sesion.usuario = { id: 'usuario-prueba-903', permisos, roles: [] }
    sesion.estado = 'autenticada'
    sesion.modoDemostracionActivo = true
    establecerSesionSolicitud('usuario-prueba-903')
    confirmar()
    servicio = crearServicioInventario('partes')
  })

  afterEach(invalidarSesionSolicitud)

  it('registra cuatro vistas diferidas y protege acceso directo a alta y edición', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: rutas })
    router.beforeEach(crearGuardiaAutorizacion({ pinia, router }))
    const caminos = ['partes', 'partes/nueva', 'partes/id-prueba', 'partes/id-prueba/editar']
    const componentes = await Promise.all(caminos.map(async (camino) => {
      const registro = router.resolve(`/inventario/${camino}`).matched.at(-1)
      expect(registro.components.default).toBeTypeOf('function')
      return (await registro.components.default()).default
    }))
    expect(new Set(componentes).size).toBe(4)
    confirmar(contexto, lectura)
    await router.push('/inventario/partes/nueva')
    expect(router.currentRoute.value.name).toBe('acceso-denegado')
    await router.push('/inventario/partes/id-prueba/editar')
    expect(router.currentRoute.value.name).toBe('acceso-denegado')
    await router.push('/inventario/partes/id-prueba')
    expect(router.currentRoute.value.name).toBe('inventario-parte-detalle')
  })

  it('conserva Part Numbers repetidos y aplica búsqueda, filtros, orden y paginación', async () => {
    const primero = (await servicio.crear(parte)).datos
    const segundo = (await servicio.crear({ ...parte, descripcion: 'Otro registro sintético' })).datos
    expect(primero.id).not.toBe(segundo.id)
    expect((await servicio.consultar(primero.id)).coincidencias).toBe(true)
    const pagina = await servicio.listar({ search: parte.numeroParte, sort: 'descripcion', per_page: 1, page: 2 })
    expect(pagina.paginacion).toMatchObject({ total: 2, paginaActual: 2, tieneAnterior: true })
    expect(pagina.datos[0].id).toBe(primero.id)
    expect((await servicio.listar({ search: 'Otro registro' })).datos.map(({ id }) => id)).toEqual([segundo.id])

    await servicio.actualizarParcial(primero.id, { ...parte, unidadMedida: 'EA' })
    await servicio.desactivar(primero.id)
    expect((await servicio.consultar(primero.id)).datos).toMatchObject({ id: primero.id, activo: false, unidadMedida: 'EA' })
    expect((await servicio.listar({ filter: { activo: 'false' } })).datos.map(({ id }) => id)).toEqual([primero.id])
  })

  it('rechaza referencias no autorizadas y protege estado, origen y datos ajenos al formulario técnico', async () => {
    const creada = (await servicio.crear(parte)).datos
    await expect(servicio.crear({ ...parte, fabricanteId: 'fabricante-ajeno' })).rejects.toMatchObject({ api: { estado: 422 } })
    await expect(servicio.actualizarParcial(creada.id, { ...parte, modeloMotorId: 'modelo-no-confirmado' })).rejects.toMatchObject({ api: { estado: 422 } })
    await expect(servicio.actualizarParcial(creada.id, { ...parte, activo: false, cantidad: 1 })).rejects.toMatchObject({ api: { estado: 422 } })
    expect((await servicio.consultar(creada.id)).datos).toEqual(creada)
  })

  it('aísla escrituras de empresa y sucursal y exige cada permiso por separado', async () => {
    const { datos } = await servicio.crear(parte)
    for (const alternativo of [{ ...contexto, sucursalId: 'sucursal-ajena' }, { ...contexto, empresaId: 'empresa-ajena' }]) {
      confirmar(alternativo)
      await expect(servicio.consultar(datos.id)).rejects.toMatchObject({ api: { estado: 404 } })
      expect((await servicio.listar()).datos).toEqual([])
    }
    confirmar(contexto, [...lectura, 'inventario.partes.crear'])
    await expect(servicio.actualizarParcial(datos.id, parte)).rejects.toMatchObject({ api: { estado: 403 } })
    await expect(servicio.desactivar(datos.id)).rejects.toMatchObject({ api: { estado: 403 } })
    confirmar(contexto, lectura)
    await expect(servicio.crear(parte)).rejects.toMatchObject({ api: { estado: 403 } })
    confirmar({ empresaId: contexto.empresaId })
    await expect(servicio.listar()).rejects.toMatchObject({ api: { estado: 403 } })
  })

  it('bloquea doble envío y descarta una lectura al cambiar de sucursal durante la carga', async () => {
    const primera = servicio.crear(parte)
    await expect(servicio.crear(parte)).rejects.toMatchObject({ api: { estado: 409 } })
    await primera
    expect((await servicio.listar()).datos).toHaveLength(1)
    const lecturaPendiente = servicio.listar()
    confirmar({ ...contexto, sucursalId: 'sucursal-ajena' })
    await expect(lecturaPendiente).rejects.toMatchObject({ name: 'RespuestaObsoletaError' })
  })

  it('mantiene el catálogo sin servicio fuera de una sesión de demostración', async () => {
    sesion.modoDemostracionActivo = false
    await expect(servicio.listar()).rejects.toMatchObject({ api: { estado: 503 } })
    await expect(servicio.crear(parte)).rejects.toMatchObject({ api: { estado: 503 } })
  })
})
