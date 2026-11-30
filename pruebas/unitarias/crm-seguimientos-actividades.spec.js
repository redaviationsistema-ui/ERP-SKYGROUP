// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import enrutador from '@/rutas'
import { seguimientosDemostracionAdaptador, actividadesDemostracionAdaptador, llamadasDemostracionAdaptador } from '@/desarrollo/crm/clientes-contactos.adaptador'
import { servicioSeguimientos } from '@/modulos/crm/servicios/seguimientos.servicio'
import { servicioActividades } from '@/modulos/crm/servicios/actividades.servicio'
import { SeguimientoCreacionSchema, SeguimientoActualizacionSchema } from '@/modulos/crm/contratos/seguimientos.contratos'
import { ActividadCreacionSchema, ActividadActualizacionSchema } from '@/modulos/crm/contratos/actividades.contratos'
import { seguimientoVencido } from '@/modulos/crm/configuraciones/seguimientos.configuracion'

afterEach(() => vi.useRealTimers())

describe('seguimientos y actividades CRM', () => {
  it('registra las nueve rutas, con las rutas estáticas antes de los identificadores', () => {
    const rutas = [
      ['/crm/seguimientos', 'crm-seguimientos'], ['/crm/seguimientos/nuevo', 'crm-seguimiento-crear'],
      ['/crm/seguimientos/agenda', 'crm-seguimientos-agenda'], ['/crm/seguimientos/demo-seguimiento-1', 'crm-seguimiento-detalle'],
      ['/crm/seguimientos/demo-seguimiento-1/editar', 'crm-seguimiento-editar'], ['/crm/actividades', 'crm-actividades'],
      ['/crm/actividades/nueva', 'crm-actividad-crear'], ['/crm/actividades/demo-actividad-1', 'crm-actividad-detalle'],
      ['/crm/actividades/demo-actividad-1/editar', 'crm-actividad-editar'],
    ]
    for (const [path, name] of rutas) {
      const route = enrutador.resolve(path)
      expect(route.name).toBe(name)
      expect(typeof route.matched.at(-1).components.default).toBe('function')
      expect(route.meta.estadoImplementacion).toBe('desarrollo')
    }
    expect(enrutador.resolve('/crm/seguimientos/nuevo').name).toBe('crm-seguimiento-crear')
    expect(enrutador.getRoutes().find(({ name }) => name === 'crm-seguimiento-crear').beforeEnter).toBeTypeOf('function')
  })

  it('valida contratos independientes, campos opcionales y fechas con zona horaria', () => {
    const seguimiento = { asunto: 'Revisar propuesta', tipo: 'llamada', fechaHoraProgramada: '2026-12-01T10:00:00-06:00', prioridad: 'normal', empresa: '', llamada: '' }
    expect(SeguimientoCreacionSchema.safeParse(seguimiento).success).toBe(true)
    expect(SeguimientoActualizacionSchema.safeParse({ ...seguimiento, fechaHoraProgramada: '2026-12-01T10:00:00' }).success).toBe(false)
    expect(SeguimientoActualizacionSchema.safeParse({ ...seguimiento, estado: 'completado' }).success).toBe(false)
    expect(ActividadCreacionSchema.safeParse({ tipo: 'nota', asunto: 'Nota comercial', fechaHora: '2026-12-01T10:00:00Z', empresa: '', seguimiento: '' }).success).toBe(true)
    expect(ActividadActualizacionSchema.safeParse({ tipo: 'otro', asunto: '', fechaHora: '2026-12-01T10:00:00Z' }).success).toBe(false)
  })

  it('aísla relaciones por contexto y aplica CRUD en memoria sin crear actividades implícitas', async () => {
    const contexto = 'crm-seguimientos-relaciones-test'
    const antes = await actividadesDemostracionAdaptador.listar(contexto, { per_page: 10 })
    await llamadasDemostracionAdaptador.iniciar(contexto, 'demo-llamada-1')
    await llamadasDemostracionAdaptador.finalizar(contexto, 'demo-llamada-1')
    expect((await actividadesDemostracionAdaptador.listar(contexto, { per_page: 10 })).datos).toHaveLength(antes.datos.length)
    const creado = await seguimientosDemostracionAdaptador.crear(contexto, {
      asunto: 'Seguimiento vinculado a llamada', tipo: 'llamada', fechaHoraProgramada: '2026-12-02T16:00:00Z', prioridad: 'alta',
      llamada: 'demo-llamada-1', empresa: 'demo-empresa-1', cliente: 'demo-cliente-1', contacto: 'demo-contacto-1',
    })
    expect(creado.datos).toMatchObject({ id: 'demo-seguimiento-4', estado: 'programado', llamada: { id: 'demo-llamada-1', nombre: 'Seguimiento de propuesta comercial' }, empresa: { nombre: 'Horizonte Demo' } })
    expect(await actividadesDemostracionAdaptador.listar(contexto, { per_page: 10 })).toMatchObject({ datos: expect.arrayContaining(antes.datos) })
    await expect(seguimientosDemostracionAdaptador.crear(contexto, { asunto: 'Relación externa', tipo: 'otro', fechaHoraProgramada: '2026-12-02T16:00:00Z', prioridad: 'normal', empresa: 'otra-empresa' })).rejects.toMatchObject({ api: { estado: 422 } })
    await expect(seguimientosDemostracionAdaptador.consultar('otro-contexto', creado.datos.id)).rejects.toMatchObject({ api: { estado: 404 } })
    const actividad = await actividadesDemostracionAdaptador.crear(contexto, { tipo: 'nota', asunto: 'Actividad independiente', fechaHora: '2026-12-02T16:00:00Z' })
    await actividadesDemostracionAdaptador.actualizar(contexto, actividad.datos.id, { tipo: 'nota', asunto: 'Actividad editada', fechaHora: '2026-12-02T17:00:00Z' })
    await expect(actividadesDemostracionAdaptador.consultar(contexto, actividad.datos.id)).resolves.toMatchObject({ datos: { asunto: 'Actividad editada' } })
  })

  it('pagina agenda acotada, marca vencimiento sin mutar estado y rechaza rangos inválidos', async () => {
    const contexto = 'crm-agenda-periodo-test'
    const agenda = await seguimientosDemostracionAdaptador.consultarAgenda(contexto, { desde: '2026-11-01T00:00:00Z', hasta: '2026-12-01T00:00:00Z', page: 1, per_page: 1 })
    expect(agenda.datos).toHaveLength(1)
    expect(agenda.paginacion).toMatchObject({ tipo: 'completa', total: 2, porPagina: 1, tieneSiguiente: true })
    const vencido = (await seguimientosDemostracionAdaptador.consultar(contexto, 'demo-seguimiento-2')).datos
    expect(seguimientoVencido(vencido, Date.parse('2026-11-29T18:00:00Z'))).toBe(true)
    expect(vencido.estado).toBe('pendiente')
    expect(() => seguimientosDemostracionAdaptador.consultarAgenda(contexto, { desde: '2026-01-01T00:00:00Z', hasta: '2026-03-01T00:00:00Z' })).toThrow(/rango/)
  })

  it('confirma, reprograma, completa, cancela y registra resultados con transiciones explícitas', async () => {
    const contexto = 'crm-seguimiento-ciclo-test'
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-29T12:00:00Z'))
    const reprogramado = await seguimientosDemostracionAdaptador.reprogramar(contexto, 'demo-seguimiento-1', { fechaHoraProgramada: '2026-12-04T16:00:00Z' })
    expect(reprogramado).toMatchObject({ confirmado: true, datos: { estado: 'programado', fechaHoraProgramada: '2026-12-04T16:00:00Z' } })
    const completado = await seguimientosDemostracionAdaptador.completar(contexto, 'demo-seguimiento-1')
    expect(completado.datos).toMatchObject({ estado: 'completado', fechaHoraFinalizacion: '2026-11-29T12:00:00.000Z' })
    const resultado = await seguimientosDemostracionAdaptador.registrarResultado(contexto, 'demo-seguimiento-1', { resultado: 'interesComercial' })
    expect(resultado.datos.resultado).toBe('interesComercial')
    expect(() => seguimientosDemostracionAdaptador.completar(contexto, 'demo-seguimiento-1')).toThrow(/transición/)
    const cancelado = await seguimientosDemostracionAdaptador.cancelar(contexto, 'demo-seguimiento-2')
    expect(cancelado.datos.estado).toBe('cancelado')
  })

  it('mantiene ambos servicios productivos sin endpoint ni fallback HTTP', async () => {
    expect(servicioSeguimientos.disponible).toBe(false)
    expect(servicioActividades.disponible).toBe(false)
    await expect(servicioSeguimientos.crear({ asunto: 'No persistir' })).rejects.toMatchObject({ name: 'ErrorServicioCrmNoDisponible' })
    await expect(servicioActividades.crear({ asunto: 'No persistir' })).rejects.toMatchObject({ name: 'ErrorServicioCrmNoDisponible' })
    await expect(servicioSeguimientos.consultarAgenda({ desde: '2026-12-01T00:00:00Z', hasta: '2026-12-02T00:00:00Z' })).rejects.toMatchObject({ name: 'ErrorServicioCrmNoDisponible' })
    expect(llamadasDemostracionAdaptador).toBeDefined()
  })
})
