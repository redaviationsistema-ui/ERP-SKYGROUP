// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import enrutador from '@/rutas'
import { ProspectoCreacionSchema, ProspectoFormularioCreacionSchema, ProspectoLecturaSchema } from '@/modulos/crm/contratos/prospectos.contratos'
import { prospectosDemostracionAdaptador } from '@/desarrollo/crm/clientes-contactos.adaptador'
import { servicioProspectos } from '@/modulos/crm/servicios/prospectos.servicio'
import { presentarPresupuesto } from '@/modulos/crm/utilidades/presentarPresupuesto'

describe('CRUD y calificación de prospectos CRM', () => {
  it('registra las cuatro vistas independientes con nombres estables y escritura protegida', () => {
    const rutas = [
      ['/crm/prospectos', 'crm-prospectos'],
      ['/crm/prospectos/nuevo', 'crm-prospecto-crear'],
      ['/crm/prospectos/prospecto-demo/editar', 'crm-prospecto-editar'],
      ['/crm/prospectos/prospecto-demo', 'crm-prospecto-detalle'],
    ]
    for (const [path, name] of rutas) {
      const resuelta = enrutador.resolve(path)
      expect(resuelta.name).toBe(name)
      expect(typeof resuelta.matched.at(-1).components.default).toBe('function')
      if (name.endsWith('-crear') || name.endsWith('-editar')) expect(resuelta.matched.at(-1).beforeEnter).toBeTypeOf('function')
      expect(resuelta.meta.estadoImplementacion).toBe('desarrollo')
    }
    expect(enrutador.resolve('/crm/prospectos/nuevo').params).toEqual({})
    expect(enrutador.resolve('/crm/prospectos/prospecto-demo/convertir').name).toBe('pagina-no-encontrada')
  })

  it('valida campos mínimos, presupuesto decimal y estado opcional sin convertir ausencias en cero', () => {
    expect(ProspectoCreacionSchema.safeParse({ nombre: 'Consulta de muestra' }).success).toBe(true)
    expect(ProspectoCreacionSchema.safeParse({ nombre: 'Prospecto', presupuestoEstimado: { valor: '0', moneda: 'MXN' } }).success).toBe(true)
    expect(ProspectoCreacionSchema.safeParse({ nombre: 'Prospecto', presupuestoEstimado: { valor: '1e3', moneda: 'MXN' } }).success).toBe(false)
    expect(ProspectoFormularioCreacionSchema.parse({ nombre: 'Prospecto', presupuestoEstimado: { valor: '', moneda: '' }, datosContacto: { correoElectronico: '', telefono: '' } }))
      .toMatchObject({ presupuestoEstimado: null, datosContacto: null })
    expect(ProspectoFormularioCreacionSchema.safeParse({ nombre: 'Prospecto', presupuestoEstimado: { valor: '100', moneda: '' } }).success).toBe(false)
    expect(ProspectoLecturaSchema.safeParse({ id: 'demo-prospecto-1', nombre: 'Prueba', calificacionComercial: 'calificacion-manual', estado: 'estado-manual' }).success).toBe(true)
  })

  it('presenta presupuestos sin perder decimales ni confundir cero con dato ausente', () => {
    const presentado = presentarPresupuesto({ valor: '12345678901234567890.25001', moneda: 'USD' }, 'en-US')
    expect(presentado.replaceAll(',', '')).toContain('12345678901234567890.25001')
    expect(presentarPresupuesto({ valor: '0', moneda: 'MXN' }, 'es-MX')).toContain('MXN')
    expect(presentarPresupuesto(null, 'es-MX')).toBe('—')
  })

  it('aísla la demostración, consulta, filtra, pagina, crea y edita prospectos con relación empresarial validada', async () => {
    const contexto = 'prospectos-contexto-prueba'
    const iniciales = await prospectosDemostracionAdaptador.listar(contexto, { search: 'demostración', page: 1, per_page: 1 })
    expect(iniciales.paginacion.total).toBe(1)
    expect(iniciales.datos[0].presupuestoEstimado).toEqual({ valor: '0', moneda: 'MXN' })

    const creado = await prospectosDemostracionAdaptador.crear(contexto, {
      nombre: 'Solicitud sintética adicional', empresaComercial: 'demo-empresa-1',
      presupuestoEstimado: { valor: '12345678901234567890.25', moneda: 'USD' },
      estado: 'estado-autorizado-demo', calificacionComercial: 'calificacion-manual-demo',
    })
    expect(creado.datos.id).toBe('demo-prospecto-3')
    expect(creado.datos.presupuestoEstimado.valor).toBe('12345678901234567890.25')
    await prospectosDemostracionAdaptador.actualizar(contexto, creado.datos.id, { nombre: 'Prospecto actualizado', presupuestoEstimado: null })
    await expect(prospectosDemostracionAdaptador.consultar(contexto, creado.datos.id)).resolves.toMatchObject({ datos: { nombre: 'Prospecto actualizado', presupuestoEstimado: null } })
    await expect(prospectosDemostracionAdaptador.crear(contexto, { nombre: 'Relación no autorizada', empresaComercial: 'empresa-de-otro-contexto' })).rejects.toMatchObject({ api: { estado: 422 } })
    await expect(prospectosDemostracionAdaptador.listar('otro-contexto-prospectos', { search: 'Solicitud sintética adicional' })).resolves.toMatchObject({ datos: [], paginacion: { total: 0 } })
  })

  it('mantiene el endpoint productivo no configurado sin degradarse a datos de demostración', () => {
    expect(servicioProspectos.disponible).toBe(false)
    expect(servicioProspectos.estadoDisponibilidad).toBe('noConfigurado')
    return expect(servicioProspectos.crear({ nombre: 'No debe persistir' })).rejects.toMatchObject({ name: 'ErrorServicioCrmNoDisponible' })
  })
})
