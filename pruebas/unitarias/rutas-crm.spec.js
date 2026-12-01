// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import enrutador from '@/rutas'
import { moduloCrm } from '@/modulos/crm/modulo'
import { ACCESOS_CRM, GRUPOS_CRM, SECCIONES_CRM } from '@/modulos/crm/configuraciones/crm.configuracion'
import { rutaCrm } from '@/modulos/crm/rutas'

describe('arquitectura y navegación del CRM', () => {
  it('registra el CRM en desarrollo con autorización explícita y contexto empresarial', () => {
    expect(moduloCrm.estadoImplementacion).toBe('desarrollo')
    expect(moduloCrm.requisitosAutorizacion).toEqual({
      permiso: 'crm.consultar',
      alcanceEmpresarial: 'empresa',
    })
    expect(rutaCrm.meta).toMatchObject({
      requiereAutenticacion: true,
      requiereEmpresa: true,
      alcanceEmpresarial: 'empresa',
      requisitosAutorizacion: moduloCrm.requisitosAutorizacion,
    })
  })

  it('define 16 secciones independientes en seis categorías con permisos explícitos', () => {
    expect(GRUPOS_CRM).toEqual(['gestionComercial', 'captacion', 'oportunidades', 'cotizaciones', 'actividades', 'analisis'])
    expect(SECCIONES_CRM).toHaveLength(16)
    expect(new Set(SECCIONES_CRM.map(({ nombreRuta }) => nombreRuta)).size).toBe(16)
    const permisos = {
      lineasNegocio: 'crm.lineas-negocio.consultar',
      solicitudesComerciales: 'crm.solicitudes-comerciales.consultar',
      solicitudesWeb: 'crm.solicitudes-comerciales.consultar',
      cotizaciones: 'crm.cotizaciones.consultar',
    }
    for (const seccion of SECCIONES_CRM) {
      expect(GRUPOS_CRM).toContain(seccion.grupo)
      expect(seccion.estadoImplementacion).toBe('desarrollo')
      expect(seccion.requisitosAutorizacion).toEqual(permisos[seccion.id]
        ? { permiso: permisos[seccion.id], alcanceEmpresarial: 'empresa', requiereContextoEmpresarial: true } : null)
    }
  })

  it('resuelve rutas propias, nombres estables, metadatos de seguridad y vistas diferidas', async () => {
    expect(rutaCrm.name).toBe('crm')
    expect(rutaCrm.path).toBe('/crm')
    expect(typeof rutaCrm.component).toBe('function')
    expect((await rutaCrm.component()).default.__name).toBe('VistaCrm')

    for (const seccion of SECCIONES_CRM) {
      const registro = rutaCrm.children.find(({ name }) => name === seccion.nombreRuta)
      const resuelta = enrutador.resolve({ name: seccion.nombreRuta })
      expect(registro).toBeDefined()
      expect(registro.path).toBe(seccion.ruta)
      expect(typeof registro.component).toBe('function')
      expect(resuelta.path).toBe(`/crm/${seccion.ruta}`)
      expect(resuelta.name).toBe(seccion.nombreRuta)
      expect(resuelta.meta).toMatchObject({
        moduloId: 'crm',
        requiereAutenticacion: true,
        requiereEmpresa: true,
        alcanceEmpresarial: 'empresa',
        requisitosAutorizacion: seccion.requisitosAutorizacion ?? moduloCrm.requisitosAutorizacion,
        claveTitulo: ({
          historial: 'crm.historial.titulo', solicitudesWeb: 'crm.solicitudesWeb.titulo',
        })[seccion.id] ?? `${seccion.clave}.titulo`,
        estadoImplementacion: 'desarrollo',
      })
    }
  })

  it('registra una sola ruta por nombre y ruta física, incluidos los accesos contextuales', () => {
    const nombres = rutaCrm.children.map(({ name }) => name)
    const rutas = rutaCrm.children.map(({ path }) => path)
    expect(new Set(nombres).size).toBe(nombres.length)
    expect(new Set(rutas).size).toBe(rutas.length)
    for (const { nombreRuta } of ACCESOS_CRM) {
      const ruta = enrutador.resolve({ name: nombreRuta })
      expect(ruta.path).toMatch(/^\/crm\//)
      expect(ruta.matched.at(-1).components.default).toBeTypeOf('function')
    }
    expect((enrutador.resolve('/crm/solicitudes-web')).name).toBe('crm-solicitudes-web')
  })

  it('mantiene el 404 para subrutas CRM que no están registradas', () => {
    expect(enrutador.resolve('/crm/crear').name).toBe('pagina-no-encontrada')
  })

  it('registra los doce informes comerciales con rutas independientes y diferidas', () => {
    const informes = [
      ['clientes', 'crm-reporte-clientes'], ['prospectos', 'crm-reporte-prospectos'],
      ['oportunidades', 'crm-reporte-oportunidades'], ['conversion', 'crm-reporte-conversion'],
      ['llamadas', 'crm-reporte-llamadas'], ['seguimientos', 'crm-reporte-seguimientos'],
      ['tareas', 'crm-reporte-tareas'], ['ejecutivos', 'crm-reporte-ejecutivos'],
      ['solicitudes-comerciales', 'crm-reporte-solicitudes-comerciales'], ['cotizaciones', 'crm-reporte-cotizaciones'],
      ['asignaciones', 'crm-reporte-asignaciones'], ['lineas-negocio', 'crm-reporte-lineas-negocio'],
    ]
    expect(rutaCrm.children.filter(({ name }) => name?.startsWith('crm-reporte-'))).toHaveLength(12)
    expect(enrutador.getRoutes().map(({ name }) => name)).toContain('crm-reporte-clientes')
    informes.forEach(([segmento, nombre]) => {
      const ruta = enrutador.resolve({ name: nombre })
      expect(ruta.path).toBe(`/crm/reportes/${segmento}`)
      expect(ruta.meta).toMatchObject({ requiereAutenticacion: true, requiereEmpresa: true, estadoImplementacion: 'desarrollo' })
      expect(ruta.matched.at(-1).components.default).toBeTypeOf('function')
      if (informes.findIndex(([, id]) => id === nombre) >= 8) {
        expect(ruta.meta.requisitosAutorizacion).toMatchObject({
          alcanceEmpresarial: 'sucursal', permisos: expect.arrayContaining(['crm.reportes.especializados.consultar']),
        })
      }
    })
  })
})
