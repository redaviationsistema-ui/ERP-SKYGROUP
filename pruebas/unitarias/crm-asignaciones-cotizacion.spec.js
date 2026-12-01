// @vitest-environment jsdom
import { createPinia, setActivePinia } from 'pinia'
import { expect, it, vi } from 'vitest'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import enrutador from '@/rutas'
import { contextoDemostracion, identidadDemostracion } from '@/desarrollo/demostracion.configuracion'
import { asignacionesCotizacionDemostracionAdaptador as adaptador } from '@/desarrollo/crm/asignaciones-cotizacion.adaptador'
import { servicioAsignacionesCotizacion as servicio } from '@/modulos/crm/servicios/asignaciones-cotizacion.servicio'
import { PERMISOS_ASIGNACIONES_COTIZACION as P } from '@/modulos/crm/configuraciones/asignaciones-cotizacion.configuracion'

const contexto = contextoDemostracion
const actor = identidadDemostracion
const segundo = 'ejecutivo-cotizacion-local-2'
const id = 'cotizacion-local-801'

it('resuelve las cinco rutas diferidas y aplica permisos distintos a las rutas estáticas', () => {
  for (const [ruta, permiso] of [
    ['mis-cotizaciones', P.mias], ['asignaciones', P.consultar], ['prueba/asignaciones', P.historial],
    ['prueba/asignar', P.asignar], ['prueba/reasignar', P.reasignar],
  ]) {
    const destino = enrutador.resolve('/crm/cotizaciones/' + ruta)
    expect(destino.meta.requisitosAutorizacion.permiso).toBe(permiso)
    expect(destino.matched.at(-1).components.default).toBeTypeOf('function')
    if (!ruta.includes('/')) expect(destino.params).toEqual({})
  }
})

it('rechaza cotizaciones ajenas, ejecutivos inactivos o de otra sucursal y actor sin permiso', async () => {
  const ajeno = { ...contexto, sucursalId: 'otra' }
  for (const ejecutivoId of ['ejecutivo-cotizacion-local-inactivo', 'ejecutivo-cotizacion-local-ajeno']) {
    await expect(adaptador.guardar(contexto, id, { ejecutivoId }, { actor })).rejects.toMatchObject({ api: { estado: 422 } })
  }
  await expect(adaptador.guardar(ajeno, id, { ejecutivoId: segundo }, { actor })).rejects.toMatchObject({ api: { estado: 404 } })
  await expect(adaptador.guardar(contexto, 'id-inexistente', { ejecutivoId: segundo }, { actor })).rejects.toMatchObject({ api: { estado: 404 } })
  expect(adaptador.ejecutivos(contexto).map(({ id }) => id)).toEqual([actor.id, segundo])
  expect(adaptador.ejecutivos(contexto, { incluirInactivos: true })).toHaveLength(3)
  vi.stubEnv('VITE_MODO_DEMOSTRACION', 'true')
  const sesion = useAlmacenSesion(createPinia())
  try {
    sesion.estado = 'autenticada'
    sesion.sesion = { autenticada: true, contextoEmpresarial: contexto }
    sesion.usuario = { ...actor, roles: ['Administrador de demostración'], permisos: ['crm.consultar', P.mias] }
    sesion.modoDemostracionActivo = true
    await expect(servicio.asignar(id, { ejecutivoId: actor.id })).rejects.toMatchObject({ api: { estado: 403 } })
    await expect(servicio.ejecutivos()).rejects.toMatchObject({ api: { estado: 403 } })
    await expect(servicio.historial(id)).rejects.toMatchObject({ api: { estado: 403 } })
    await expect(servicio.mias({ actor: { id: segundo }, filter: { responsableId: segundo } })).resolves.toMatchObject({ datos: [] })
    sesion.modoDemostracionActivo = false
    await expect(servicio.mias()).rejects.toMatchObject({ name: 'ErrorServicioCrmNoDisponible' })
  } finally {
    setActivePinia(undefined)
    vi.unstubAllEnvs()
  }
})

it('acepta una sola mutación concurrente, exige motivo y quita la cotización de la colección anterior', async () => {
  const inicial = await Promise.allSettled([
    adaptador.guardar(contexto, id, { ejecutivoId: actor.id }, { actor }),
    adaptador.guardar(contexto, id, { ejecutivoId: segundo }, { actor }),
  ])
  expect(inicial.filter(({ status }) => status === 'fulfilled')).toHaveLength(1)
  expect(inicial.find(({ status }) => status === 'rejected').reason.api.estado).toBe(409)
  const asignacion = (await adaptador.consultar(contexto, id)).asignacion
  expect(asignacion.ejecutivo.id).toBe(actor.id)
  const { datos: mias } = await adaptador.listar(contexto, { search: 'COT-LOCAL-801', per_page: 1 }, { soloMias: true, actor })
  expect(mias.map(({ id }) => id)).toEqual([id])
  const nueva = { ejecutivoId: segundo, asignacionEsperadaId: asignacion.id, motivo: '  Cambio de cartera  ' }
  await expect(adaptador.guardar(contexto, id, { ...nueva, motivo: ' ' }, { actor, reasignar: true })).rejects.toMatchObject({ api: { estado: 422 } })
  const concurrentes = await Promise.allSettled([
    adaptador.guardar(contexto, id, nueva, { actor, reasignar: true }),
    adaptador.guardar(contexto, id, nueva, { actor, reasignar: true }),
  ])
  expect(concurrentes.filter(({ status }) => status === 'fulfilled')).toHaveLength(1)
  expect(concurrentes.find(({ status }) => status === 'rejected').reason.api.estado).toBe(409)
  expect((await adaptador.listar(contexto, {}, { soloMias: true, actor })).datos).toEqual([])
  expect((await adaptador.listar(contexto, { filter: { estadoAsignacion: 'vigente', responsableId: segundo } })).paginacion.total).toBe(1)
  const { historial } = await adaptador.historial(contexto, id)
  expect(historial).toMatchObject([
    { motivo: 'Cambio de cartera', estado: 'vigente', responsableAnterior: { id: actor.id }, ejecutivo: { id: segundo }, usuario: { id: actor.id }, origen: { empresaId: contexto.empresaId, sucursalId: contexto.sucursalId } },
    { id: asignacion.id, estado: 'reemplazada', responsableAnterior: null },
  ])
})

it('asigna otra cotización sin depender de su folio', async () => {
  const { asignacion } = await adaptador.consultar(contexto, 'cotizacion-local-802')
  if (!asignacion) await adaptador.guardar(contexto, 'cotizacion-local-802', { ejecutivoId: segundo }, { actor })
  const { historial: [datos] } = await adaptador.historial(contexto, 'cotizacion-local-802')
  expect(datos).toMatchObject({ folio: 'COT-LOCAL-802', origen: { identificador: 'quote-sintetica-b' } })
})

it('consulta Mis cotizaciones con el ID de sesión y excluye al nuevo responsable para el usuario anterior', async () => {
  vi.stubEnv('VITE_MODO_DEMOSTRACION', 'true')
  const sesion = useAlmacenSesion(createPinia())
  try {
    sesion.estado = 'autenticada'
    sesion.sesion = { autenticada: true, contextoEmpresarial: contexto }
    sesion.usuario = { ...actor, permisos: [P.mias, P.consultar, P.historial] }
    sesion.modoDemostracionActivo = true
    if (!(await adaptador.consultar(contexto, 'cotizacion-local-802')).asignacion) {
      await adaptador.guardar(contexto, 'cotizacion-local-802', { ejecutivoId: segundo }, { actor })
    }
    const parametros = { search: 'COT-LOCAL-802', actor: { id: segundo }, filter: { responsableId: segundo } }
    await expect(servicio.mias(parametros)).resolves.toMatchObject({ datos: [], paginacion: { total: 0 } })
    sesion.usuario = { id: segundo, nombre: 'Otro usuario de prueba', permisos: [P.mias] }
    await expect(servicio.mias({ ...parametros, actor: { id: actor.id } })).resolves.toMatchObject({
      datos: [{ folio: 'COT-LOCAL-802', asignacion: { ejecutivo: { id: segundo } } }],
    })
    await expect(servicio.consultar('cotizacion-local-802')).rejects.toMatchObject({ api: { estado: 403 } })
  } finally {
    setActivePinia(undefined)
    vi.unstubAllEnvs()
  }
})
