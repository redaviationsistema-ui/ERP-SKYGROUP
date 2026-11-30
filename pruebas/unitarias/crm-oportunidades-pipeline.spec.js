// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import enrutador from '@/rutas'
import { OportunidadCreacionSchema, OportunidadFormularioCreacionSchema } from '@/modulos/crm/contratos/oportunidades.contratos'
import { EtapaPipelineSchema, validarTransicionPipeline } from '@/modulos/crm/contratos/pipeline.contratos'
import { validarCatalogoEtapas, validarTransicionesPipeline } from '@/modulos/crm/configuraciones/pipeline.configuracion'
import { catalogoPipelineDemostracion, oportunidadesDemostracionAdaptador } from '@/desarrollo/crm/clientes-contactos.adaptador'
import { servicioOportunidades } from '@/modulos/crm/servicios/oportunidades.servicio'
import { presentarPresupuesto } from '@/modulos/crm/utilidades/presentarPresupuesto'

describe('oportunidades y pipeline del CRM', () => {
  it('registra rutas independientes y diferidas para CRUD y pipeline', () => {
    const rutas = [
      ['/crm/oportunidades', 'crm-oportunidades'],
      ['/crm/oportunidades/nueva', 'crm-oportunidad-crear'],
      ['/crm/oportunidades/oportunidad-demo', 'crm-oportunidad-detalle'],
      ['/crm/oportunidades/oportunidad-demo/editar', 'crm-oportunidad-editar'],
      ['/crm/pipeline', 'crm-pipeline'],
    ]
    for (const [path, name] of rutas) {
      const resuelta = enrutador.resolve(path)
      expect(resuelta.name).toBe(name)
      expect(typeof resuelta.matched.at(-1).components.default).toBe('function')
      expect(resuelta.meta.estadoImplementacion).toBe('desarrollo')
      if (name.endsWith('-crear') || name.endsWith('-editar')) expect(resuelta.matched.at(-1).beforeEnter).toBeTypeOf('function')
    }
    expect(enrutador.resolve('/crm/oportunidades/nueva').params).toEqual({})
    expect(enrutador.resolve('/crm/oportunidades/oportunidad-demo/convertir').name).toBe('pagina-no-encontrada')
  })

  it('valida etapa requerida, probabilidad 0–100 e importes opcionales exactos', () => {
    const base = { titulo: 'Negociación de muestra', etapaComercial: 'nueva' }
    expect(OportunidadCreacionSchema.safeParse(base).success).toBe(true)
    expect(OportunidadCreacionSchema.safeParse({ ...base, probabilidad: 0, importeEstimado: { valor: '0', moneda: 'MXN' } }).success).toBe(true)
    expect(OportunidadCreacionSchema.safeParse({ ...base, probabilidad: 100.01 }).success).toBe(false)
    expect(OportunidadCreacionSchema.safeParse({ titulo: 'Sin etapa' }).success).toBe(false)
    expect(OportunidadFormularioCreacionSchema.parse({ ...base, importeEstimado: { valor: '', moneda: '' }, probabilidad: '' }))
      .toMatchObject({ importeEstimado: null, probabilidad: null })
    expect(OportunidadFormularioCreacionSchema.safeParse({ ...base, importeEstimado: { valor: '100', moneda: '' } }).success).toBe(false)
    const importe = presentarPresupuesto({ valor: '12345678901234567890.25001', moneda: 'USD' }, 'en-US')
    expect(importe.replaceAll(',', '')).toContain('12345678901234567890.25001')
  })

  it('valida catálogo y transiciones configuradas sin asumir movimiento libre', () => {
    const etapas = validarCatalogoEtapas(catalogoPipelineDemostracion.etapas)
    const transiciones = validarTransicionesPipeline(catalogoPipelineDemostracion.transiciones, etapas)
    expect(etapas.map(({ id }) => id)).toEqual(['nueva', 'calificada', 'negociacion', 'propuesta', 'ganada', 'perdida'])
    expect(validarTransicionPipeline(transiciones, 'negociacion', 'propuesta')).toBe(true)
    expect(validarTransicionPipeline(transiciones, 'nueva', 'ganada')).toBe(false)
    expect(EtapaPipelineSchema.safeParse({ id: 'etapa-x', nombre: 'Etapa', claveNombre: 'crm.pipeline.etapas.nueva', orden: 1, color: 'red', activa: true }).success).toBe(true)
    expect(() => validarCatalogoEtapas([{ ...etapas[0] }, { ...etapas[0] }])).toThrow(/duplicados/)
  })

  it('lista con paginación acotada, valida relaciones por contexto y crea y edita oportunidades', async () => {
    const contexto = 'crm-oportunidades-contexto-prueba'
    const pagina = await oportunidadesDemostracionAdaptador.listar(contexto, { page: 1, per_page: 1 })
    expect(pagina.datos).toHaveLength(1)
    expect(pagina.paginacion).toMatchObject({ total: 3, tieneSiguiente: true })

    const creado = await oportunidadesDemostracionAdaptador.crear(contexto, {
      titulo: 'Oportunidad sintética', empresa: 'demo-empresa-1', cliente: 'demo-cliente-1', prospecto: 'demo-prospecto-1',
      etapaComercial: 'nueva', estado: 'abierta', importeEstimado: { valor: '98765432101234567890.25', moneda: 'USD' }, probabilidad: 35.5,
    })
    expect(creado.datos.id).toBe('demo-oportunidad-4')
    expect(creado.datos.importeEstimado.valor).toBe('98765432101234567890.25')
    const datosEditables = Object.fromEntries(Object.entries(creado.datos).filter(([campo]) => !['id', 'metadatos'].includes(campo)))
    await oportunidadesDemostracionAdaptador.actualizar(contexto, creado.datos.id, { ...datosEditables, titulo: 'Oportunidad editada' })
    await expect(oportunidadesDemostracionAdaptador.consultar(contexto, creado.datos.id)).resolves.toMatchObject({ datos: { titulo: 'Oportunidad editada' } })
    await expect(oportunidadesDemostracionAdaptador.crear(contexto, { titulo: 'Referencia ajena', etapaComercial: 'nueva', empresa: 'empresa-ajena' }))
      .rejects.toMatchObject({ api: { estado: 422 } })
    await expect(oportunidadesDemostracionAdaptador.listar('crm-otro-contexto', { search: 'Oportunidad sintética' }))
      .resolves.toMatchObject({ datos: [], paginacion: { total: 0 } })
  })

  it('confirma solo transiciones permitidas y conserva el estado abierto al llegar a la etapa Ganada', async () => {
    const contexto = 'crm-oportunidades-transiciones'
    const respuesta = await oportunidadesDemostracionAdaptador.cambiarEtapa(contexto, 'demo-oportunidad-1', 'negociacion', 'propuesta')
    expect(respuesta).toMatchObject({ confirmado: true, datos: { etapaComercial: 'propuesta', estado: 'abierta' } })
    const ganada = await oportunidadesDemostracionAdaptador.cambiarEtapa(contexto, 'demo-oportunidad-1', 'propuesta', 'ganada')
    expect(ganada.datos).toMatchObject({ etapaComercial: 'ganada', estado: 'abierta' })
    await expect(oportunidadesDemostracionAdaptador.cambiarEtapa(contexto, 'demo-oportunidad-1', 'ganada', 'nueva'))
      .rejects.toMatchObject({ api: { estado: 422 } })
    await expect(oportunidadesDemostracionAdaptador.cambiarEtapa(contexto, 'demo-oportunidad-1', 'propuesta', 'perdida'))
      .rejects.toMatchObject({ api: { estado: 409 } })
  })

  it('no tiene endpoint productivo ni simula escrituras fuera de la demostración', async () => {
    expect(servicioOportunidades.disponible).toBe(false)
    await expect(servicioOportunidades.crear({ titulo: 'No persistir', etapaComercial: 'nueva' }))
      .rejects.toMatchObject({ name: 'ErrorServicioCrmNoDisponible' })
  })
})
