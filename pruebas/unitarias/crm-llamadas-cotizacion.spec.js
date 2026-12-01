// @vitest-environment jsdom
import { createPinia, setActivePinia } from 'pinia'
import { expect, it, vi } from 'vitest'
import enrutador from '@/rutas'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { servicioLlamadas } from '@/modulos/crm/servicios/llamadas.servicio'
import { PERMISOS_LLAMADAS_COTIZACION as P } from '@/modulos/crm/configuraciones/llamadas.configuracion'
import { llamadasDemostracionAdaptador as llamadas } from '@/desarrollo/crm/clientes-contactos.adaptador'
import { cotizacionesCrmDemostracionAdaptador as cotizaciones } from '@/desarrollo/crm/cotizaciones-crm.adaptador'
import { asignacionesCotizacionDemostracionAdaptador as asignaciones } from '@/desarrollo/crm/asignaciones-cotizacion.adaptador'
import { contextoDemostracion, identidadDemostracion as actor } from '@/desarrollo/demostracion.configuracion'

const contexto = { ...contextoDemostracion, usuarioId: actor.id, actorLlamada: actor, accesoLlamadasCotizacion: { consultar: true, todas: true, vincular: true } }
const cotizacionId = 'cotizacion-local-801'
const segundo = 'ejecutivo-cotizacion-local-2'
const datos = () => ({ asunto: 'Prueba vinculada', direccion: 'saliente', cotizacionId, fechaHoraProgramada: '2026-11-29T12:00:00Z', claveProgramacion: crypto.randomUUID() })

it('registra solo la vista contextual nueva con autorización independiente', () => {
  const ruta = enrutador.resolve('/crm/cotizaciones/prueba/llamadas')
  expect(ruta.name).toBe('crm-cotizacion-llamadas')
  expect(ruta.meta.requisitosAutorizacion.permiso).toBe(P.consultar)
  expect(ruta.matched.at(-1).components.default).toBeTypeOf('function')
})

it('valida la cotización y el alcance antes de devolver o crear registros', async () => {
  await expect(llamadas.crear({ ...contexto, sucursalId: 'ajena' }, datos())).rejects.toMatchObject({ api: { estado: 404 } })
  await expect(llamadas.crear(contexto, { ...datos(), cotizacionId: 'inexistente' })).rejects.toMatchObject({ api: { estado: 404 } })
  await expect(llamadas.crear({ ...contexto, accesoLlamadasCotizacion: { consultar: true, todas: true } }, datos())).rejects.toMatchObject({ api: { estado: 403 } })
  await expect(llamadas.crear(contexto, { ...datos(), fechaHoraProgramada: null })).rejects.toThrow()
  expect((await llamadas.consultar(contexto, 'demo-llamada-1')).datos.cotizacion).toBeUndefined()
})

it('conserva autor, responsable y duración tras reasignar, y controla permisos y duplicados', async () => {
  await cotizaciones.vincular(contexto, cotizacionId, { clienteId: 'demo-cliente-1', contactoId: 'demo-contacto-1', lineaNegocioId: 'demo-linea-negocio-1' })
  const { datos: inicial } = await asignaciones.guardar(contexto, cotizacionId, { ejecutivoId: actor.id }, { actor })
  const entrada = datos()
  const envios = await Promise.allSettled([llamadas.crear(contexto, entrada), llamadas.crear(contexto, entrada)])
  expect(envios.filter(({ status }) => status === 'fulfilled')).toHaveLength(1)
  expect(envios.find(({ status }) => status === 'rejected').reason.api.estado).toBe(409)
  const vinculada = envios.find(({ status }) => status === 'fulfilled').value.datos
  const { id } = vinculada
  expect(vinculada).toMatchObject({
    cliente: { id: 'demo-cliente-1' }, contacto: { id: 'demo-contacto-1' },
    cotizacion: { lineaNegocio: { id: 'demo-linea-negocio-1', nombre: 'Renta de aviones' } },
  })
  expect((await llamadas.listar(contexto, { filter: { 'cotizacion.id': 'COTIZACION-LOCAL-801' } })).paginacion.total).toBe(0)
  expect((await llamadas.listar(contexto, { search: 'COT-LOCAL-801', per_page: 1 })).paginacion.total).toBe(1)
  vi.useFakeTimers()
  try {
    vi.setSystemTime(new Date('2026-11-29T12:00:00Z'))
    const operaciones = await Promise.allSettled([llamadas.iniciar(contexto, id), llamadas.iniciar(contexto, id)])
    expect(operaciones.filter(({ status }) => status === 'fulfilled')).toHaveLength(1)
    vi.setSystemTime(new Date('2026-11-29T12:00:28Z'))
    await expect(llamadas.finalizar(contexto, id)).resolves.toMatchObject({ datos: { duracionConfirmadaSegundos: 28 } })
  } finally { vi.useRealTimers() }
  await llamadas.registrarResultado(contexto, id, { resultado: 'contactoEstablecido', observaciones: 'Respuesta confirmada' })
  await asignaciones.guardar(contexto, cotizacionId, { asignacionEsperadaId: inicial.id, ejecutivoId: segundo, motivo: 'Cambio autorizado' }, { actor, reasignar: true })

  vi.stubEnv('VITE_MODO_DEMOSTRACION', 'true')
  const sesion = useAlmacenSesion(createPinia())
  try {
    sesion.estado = 'autenticada'
    sesion.sesion = { autenticada: true, contextoEmpresarial: contextoDemostracion }
    sesion.modoDemostracionActivo = true
    const permisos = ['crm.consultar', 'crm.cotizaciones.consultar', P.consultar]
    sesion.usuario = { ...actor, permisos }
    await expect(servicioLlamadas.consultar(id)).rejects.toMatchObject({ api: { estado: 403 } })
    sesion.usuario = { id: segundo, nombre: 'Ejecutivo de prueba', permisos }
    await expect(servicioLlamadas.consultar(id)).resolves.toMatchObject({
      datos: {
        cotizacion: { id: cotizacionId, folio: 'COT-LOCAL-801', origen: { sistema: 'quotes-demostracion' } },
        autorRegistro: { id: actor.id }, ejecutivoHistorico: { id: actor.id }, ejecutorLlamada: { id: actor.id },
        resultado: 'contactoEstablecido', observaciones: 'Respuesta confirmada',
      },
    })
    await expect(servicioLlamadas.listar({ filter: { ejecutivoHistorico: actor.id } })).resolves.toMatchObject({ paginacion: { total: 1 } })
    await expect(servicioLlamadas.cancelar(id)).rejects.toBeDefined()
    sesion.usuario = { ...sesion.usuario, permisos: ['crm.consultar'] }
    await expect(servicioLlamadas.consultar(id)).rejects.toBeDefined()
  } finally {
    setActivePinia(undefined)
    vi.unstubAllEnvs()
  }
  const { datos: segunda } = await llamadas.crear(contexto, datos())
  await expect(llamadas.cancelar(contexto, segunda.id)).resolves.toMatchObject({ datos: { estado: 'cancelada' } })
})
