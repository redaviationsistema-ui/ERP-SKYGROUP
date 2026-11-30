// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import enrutador from '@/rutas'
import { SECCIONES_CRM } from '@/modulos/crm/configuraciones/crm.configuracion'
import { servicioTareas } from '@/modulos/crm/servicios/tareas.servicio'
import { actividadesDemostracionAdaptador, tareasDemostracionAdaptador } from '@/desarrollo/crm/clientes-contactos.adaptador'
import { TareaCreacionSchema, TareaActualizacionSchema, TareaActualizacionParcialSchema } from '@/modulos/crm/contratos/tareas.contratos'
import { tareaVencida } from '@/modulos/crm/configuraciones/tareas.configuracion'
import { IDENTIFICADOR_USUARIO_DEMOSTRACION } from '@/desarrollo/demostracion.configuracion'

const contexto = Object.freeze({ empresaId: 'demo:empresa-sky-group', sucursalId: 'demo:sucursal-oficina-central', zonaHoraria: 'America/Mexico_City', usuarioId: IDENTIFICADOR_USUARIO_DEMOSTRACION })

describe('tareas y asignaciones comerciales', () => {
  it('registra seis vistas independientes con rutas estáticas antes del parámetro dinámico', () => {
    const expected = [
      ['/crm/tareas', 'crm-tareas'], ['/crm/tareas/nueva', 'crm-tarea-crear'], ['/crm/tareas/demo-tarea-1', 'crm-tarea-detalle'],
      ['/crm/tareas/demo-tarea-1/editar', 'crm-tarea-editar'], ['/crm/tareas/mis-tareas', 'crm-tareas-mias'], ['/crm/tareas/asignaciones', 'crm-tareas-asignaciones'],
    ]
    for (const [path, name] of expected) {
      const route = enrutador.resolve(path)
      expect(route.name).toBe(name)
      expect(route.meta.estadoImplementacion).toBe('desarrollo')
      expect(typeof route.matched.at(-1).components.default).toBe('function')
    }
    expect(SECCIONES_CRM.find(({ id }) => id === 'tareas').estadoImplementacion).toBe('desarrollo')
  })

  it('valida campos adaptables, relaciones opcionales y coherencia temporal', () => {
    const tarea = { titulo: 'Preparar propuesta', tipo: 'documentacion', prioridad: 'alta', inicioPrevisto: '2026-11-29T16:00:00-06:00', venceEn: '2026-11-30T16:00:00-06:00' }
    expect(TareaCreacionSchema.safeParse(tarea).success).toBe(true)
    expect(TareaCreacionSchema.safeParse({ ...tarea, inicioPrevisto: '2026-12-01T16:00:00-06:00' }).success).toBe(false)
    expect(TareaActualizacionSchema.safeParse(tarea).success).toBe(true)
    expect(TareaActualizacionSchema.safeParse({ ...tarea, estado: 'completada' }).success).toBe(false)
    expect(TareaActualizacionParcialSchema.safeParse({ prioridad: 'urgente' }).success).toBe(true)
  })

  it('lista, busca, pagina y filtra mis tareas dentro del adaptador local antes de devolver la página', async () => {
    const mine = await tareasDemostracionAdaptador.consultarMias(contexto, { usuarioId: contexto.usuarioId, per_page: 1 })
    expect(mine.datos).toHaveLength(1)
    expect(mine.paginacion.total).toBe(2)
    expect(mine.datos[0].responsableAsignado.id).toBe('demo-usuario-local')
    expect(() => tareasDemostracionAdaptador.consultarMias(contexto, { usuarioId: 'demo:responsable-ventas' })).toThrow()
    expect(() => tareasDemostracionAdaptador.consultarMias(contexto, { usuarioId: 'demo:usuario-ajeno' })).toThrow()
  })

  it('crea una tarea sin generar actividades y aísla sus relaciones por empresa, sesión y sucursal', async () => {
    const antes = await tareasDemostracionAdaptador.listar(contexto, { per_page: 50 })
    const actividadesAntes = await actividadesDemostracionAdaptador.listar(contexto, { per_page: 50 })
    const creadas = await tareasDemostracionAdaptador.crear(contexto, { titulo: 'Validar propuesta sintética', tipo: 'revision', prioridad: 'normal', estado: 'pendiente', empresa: 'demo-empresa-1', cliente: 'demo-cliente-1', inicioPrevisto: null, venceEn: null })
    expect(creadas.datos).toMatchObject({ id: 'demo-tarea-4', estado: 'pendiente', usuarioCreador: { id: 'demo-usuario-local' }, contextoEmpresaId: contexto.empresaId, empresa: { id: 'demo-empresa-1' } })
    expect((await tareasDemostracionAdaptador.listar(contexto, { per_page: 50 })).datos).toHaveLength(antes.datos.length + 1)
    expect((await actividadesDemostracionAdaptador.listar(contexto, { per_page: 50 })).datos).toHaveLength(actividadesAntes.datos.length)
    const distinto = { ...contexto, sucursalId: 'demo-sucursal-ajena' }
    await expect(tareasDemostracionAdaptador.consultar(distinto, creadas.datos.id)).rejects.toMatchObject({ api: { estado: 404 } })
    await expect(tareasDemostracionAdaptador.crear(contexto, { titulo: 'Referencia inválida', tipo: 'otro', prioridad: 'normal', empresa: 'empresa-ajena' })).rejects.toMatchObject({ api: { estado: 422 } })
  })

  it('asigna y reasigna solo a responsables habilitados para el contexto, exigiendo la operación correcta', async () => {
    const nueva = await tareasDemostracionAdaptador.crear(contexto, { titulo: 'Asignación de prueba', tipo: 'otro', prioridad: 'normal' })
    const responsable = tareasDemostracionAdaptador.listarResponsables(contexto).datos.find(({ id }) => id === 'demo-responsable-ventas')
    const asignada = tareasDemostracionAdaptador.asignar(contexto, nueva.datos.id, { responsableAsignado: responsable.id, motivo: 'Distribución comercial' })
    expect(asignada).toMatchObject({ confirmado: true, datos: { responsableAsignado: { id: responsable.id } } })
    expect(() => tareasDemostracionAdaptador.asignar(contexto, nueva.datos.id, { responsableAsignado: 'demo-usuario-local' })).toThrow(/operación/)
    const reasignada = tareasDemostracionAdaptador.reasignar(contexto, nueva.datos.id, { responsableAsignado: 'demo-usuario-local', motivo: 'Cobertura autorizada' })
    expect(reasignada.datos.responsableAsignado.id).toBe('demo-usuario-local')
    expect(() => tareasDemostracionAdaptador.reasignar(contexto, nueva.datos.id, { responsableAsignado: 'demo:usuario-ajeno' })).toThrow()
  })

  it('aplica el ciclo de vida explícito, resultado confirmado y vencimiento visual sin mutación', async () => {
    const inicial = (await tareasDemostracionAdaptador.consultar(contexto, 'demo-tarea-1')).datos
    expect(tareaVencida({ ...inicial, venceEn: '2026-11-20T12:00:00.000Z' }, Date.parse('2026-11-29T12:00:00.000Z'))).toBe(true)
    expect(inicial.estado).toBe('pendiente')
    const iniciada = tareasDemostracionAdaptador.iniciar(contexto, inicial.id)
    expect(iniciada.datos.estado).toBe('enProceso')
    const finalizada = tareasDemostracionAdaptador.completar(contexto, inicial.id, { resultado: 'requiereSeguimiento' })
    expect(finalizada).toMatchObject({ confirmado: true, datos: { estado: 'completada', resultado: 'requiereSeguimiento', finalizadaEn: expect.any(String) } })
    expect(() => tareasDemostracionAdaptador.completar(contexto, inicial.id)).toThrow(/operación/)
    expect(tareasDemostracionAdaptador.reabrir(contexto, inicial.id).datos).toMatchObject({ estado: 'pendiente', finalizadaEn: null, resultado: null })
    const reprogramada = tareasDemostracionAdaptador.reprogramar(contexto, inicial.id, { venceEn: '2026-12-02T17:00:00-06:00' })
    expect(reprogramada.datos.venceEn).toBe('2026-12-02T17:00:00-06:00')
    expect(() => tareasDemostracionAdaptador.cancelar(contexto, inicial.id)).not.toThrow()
  })

  it('mantiene sin endpoint productivo ni fallback y requiere el adaptador local para escrituras', async () => {
    expect(servicioTareas.disponible).toBe(false)
    await expect(servicioTareas.crear({ titulo: 'No persistir' })).rejects.toMatchObject({ name: 'ErrorServicioCrmNoDisponible' })
    await expect(servicioTareas.consultarMias({ page: 1 })).rejects.toMatchObject({ name: 'ErrorServicioCrmNoDisponible' })
  })
})
