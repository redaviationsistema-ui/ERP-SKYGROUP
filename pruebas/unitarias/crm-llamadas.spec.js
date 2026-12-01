// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import enrutador from '@/rutas'
import { llamadasDemostracionAdaptador } from '@/desarrollo/crm/clientes-contactos.adaptador'
import { servicioLlamadas } from '@/modulos/crm/servicios/llamadas.servicio'
import {
  LlamadaActualizacionSchema,
  LlamadaCreacionSchema,
  LlamadaLecturaSchema,
  RegistroResultadoLlamadaSchema,
} from '@/modulos/crm/contratos/llamadas.contratos'
import { convertirInstanteLocal, presentarInstanteLocal } from '@/modulos/crm/utilidades/instantesCrm'

afterEach(() => vi.useRealTimers())

describe('llamadas comerciales CRM', () => {
  it('registra cinco vistas independientes con rutas diferidas y guardias para escritura', () => {
    const rutas = [
      ['/crm/llamadas', 'crm-llamadas'],
      ['/crm/llamadas/nueva', 'crm-llamada-crear'],
      ['/crm/llamadas/demo-llamada-1', 'crm-llamada-detalle'],
      ['/crm/llamadas/demo-llamada-1/editar', 'crm-llamada-editar'],
      ['/crm/llamadas/demo-llamada-1/registro', 'crm-llamada-registro'],
    ]
    for (const [path, nombre] of rutas) {
      const resuelta = enrutador.resolve(path)
      expect(resuelta.name).toBe(nombre)
      expect(typeof resuelta.matched.at(-1).components.default).toBe('function')
      expect(resuelta.meta.estadoImplementacion).toBe('desarrollo')
    }
    for (const nombre of ['crm-llamada-crear', 'crm-llamada-editar', 'crm-llamada-registro']) {
      expect(enrutador.getRoutes().find((ruta) => ruta.name === nombre).beforeEnter).toBeTypeOf('function')
    }
  })

  it('valida dirección, estado, fecha RFC 3339, referencias y campos de ciclo de vida de solo lectura', () => {
    const base = { asunto: 'Llamada de prueba', direccion: 'saliente' }
    expect(LlamadaCreacionSchema.parse(base).estado).toBe('programada')
    expect(LlamadaCreacionSchema.safeParse({ ...base, direccion: 'desconocida' }).success).toBe(false)
    expect(LlamadaCreacionSchema.safeParse({ ...base, estado: 'enCurso' }).success).toBe(false)
    expect(LlamadaCreacionSchema.safeParse({ ...base, fechaHoraProgramada: '2026-11-30T10:00:00' }).success).toBe(false)
    expect(LlamadaActualizacionSchema.safeParse({ ...base, fechaHoraInicioReal: '2026-11-30T10:00:00Z' }).success).toBe(false)
    expect(RegistroResultadoLlamadaSchema.safeParse({ resultado: 'contactoEstablecido' }).success).toBe(true)
    expect(LlamadaLecturaSchema.safeParse({ ...base, id: 'llamada-1', estado: 'completada', duracionConfirmadaSegundos: 0 }).success).toBe(true)
  })

  it('usa paginación acotada, relaciones verificadas por contexto y operaciones CRUD en memoria', async () => {
    const contexto = 'crm-llamadas-prueba'
    const pagina = await llamadasDemostracionAdaptador.listar(contexto, { page: 1, per_page: 1, search: 'Seguimiento' })
    expect(pagina.datos).toHaveLength(1)
    expect(pagina.paginacion).toMatchObject({ total: 1, porPagina: 1 })
    const creada = await llamadasDemostracionAdaptador.crear(contexto, {
      asunto: 'Llamada sintética', direccion: 'entrante', estado: 'programada',
      empresa: 'demo-empresa-1', cliente: 'demo-cliente-1', contacto: 'demo-contacto-1',
      prospecto: 'demo-prospecto-1', oportunidad: 'demo-oportunidad-1',
    })
    expect(creada.datos).toMatchObject({ id: 'demo-llamada-4', estado: 'programada' })
    expect(creada.datos.empresa).toEqual({ id: 'demo-empresa-1', nombre: 'Horizonte Demo' })
    expect(creada.datos.contacto).toEqual({ id: 'demo-contacto-1', nombre: 'Patricia Muestra' })
    const edicion = { asunto: 'Asunto actualizado', direccion: 'saliente', empresa: null, cliente: null, contacto: null, prospecto: null, oportunidad: null }
    await llamadasDemostracionAdaptador.actualizar(contexto, creada.datos.id, edicion)
    await expect(llamadasDemostracionAdaptador.consultar(contexto, creada.datos.id)).resolves.toMatchObject({ datos: { asunto: 'Asunto actualizado', estado: 'programada' } })
    await expect(llamadasDemostracionAdaptador.crear(contexto, { asunto: 'Relación externa', direccion: 'entrante', empresa: 'otra-empresa' }))
      .rejects.toMatchObject({ api: { estado: 422 } })
    await expect(llamadasDemostracionAdaptador.consultar('otro-contexto', creada.datos.id)).rejects.toMatchObject({ api: { estado: 404 } })
  })

  it('confirma inicio, fin, duración exacta, cancelación y resultado con transiciones explícitas', async () => {
    const contexto = 'crm-llamadas-ciclo'
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-29T12:00:00.000Z'))
    const iniciada = await llamadasDemostracionAdaptador.iniciar(contexto, 'demo-llamada-1')
    expect(iniciada).toMatchObject({ confirmado: true, datos: { estado: 'enCurso', fechaHoraInicioReal: '2026-11-29T12:00:00.000Z' } })
    vi.setSystemTime(new Date('2026-11-29T12:08:31.000Z'))
    const finalizada = await llamadasDemostracionAdaptador.finalizar(contexto, 'demo-llamada-1')
    expect(finalizada.datos).toMatchObject({ estado: 'completada', fechaHoraFinReal: '2026-11-29T12:08:31.000Z', duracionConfirmadaSegundos: 511 })
    await expect(llamadasDemostracionAdaptador.iniciar(contexto, 'demo-llamada-1')).rejects.toThrow(/transición/)
    const conResultado = await llamadasDemostracionAdaptador.registrarResultado(contexto, 'demo-llamada-1', { resultado: 'requiereSeguimiento' })
    expect(conResultado).toMatchObject({ confirmado: true, datos: { estado: 'completada', resultado: 'requiereSeguimiento' } })
    await expect(llamadasDemostracionAdaptador.cancelar(contexto, 'demo-llamada-1')).rejects.toThrow(/transición/)
    const programada = await llamadasDemostracionAdaptador.crear(contexto, { asunto: 'Llamada para cancelar', direccion: 'saliente' })
    const iniciadaDos = await llamadasDemostracionAdaptador.iniciar(contexto, programada.datos.id)
    expect(iniciadaDos.datos.estado).toBe('enCurso')
    const cancelada = await llamadasDemostracionAdaptador.cancelar(contexto, programada.datos.id)
    expect(cancelada.datos).toMatchObject({ estado: 'cancelada', duracionConfirmadaSegundos: 0 })
  })

  it('convierte fecha local usando zona horaria confirmada y rechaza horas inexistentes', () => {
    const instante = convertirInstanteLocal('2026-11-30T09:15', 'America/Mexico_City')
    expect(presentarInstanteLocal(instante, 'America/Mexico_City')).toBe('2026-11-30T09:15')
    expect(() => convertirInstanteLocal('2024-03-10T02:30', 'America/New_York')).toThrow(/no existe/)
  })

  it('mantiene las escrituras productivas y el servicio sin endpoint deshabilitados', async () => {
    expect(servicioLlamadas.disponible).toBe(false)
    await expect(servicioLlamadas.crear({ asunto: 'No persistir', direccion: 'entrante' }))
      .rejects.toMatchObject({ name: 'ErrorServicioCrmNoDisponible' })
  })
})
