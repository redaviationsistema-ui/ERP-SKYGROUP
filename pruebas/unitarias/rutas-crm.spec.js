// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import enrutador from '@/rutas'
import { moduloCrm } from '@/modulos/crm/modulo'
import { GRUPOS_CRM, SECCIONES_CRM } from '@/modulos/crm/configuraciones/crm.configuracion'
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

  it('define doce secciones independientes, agrupadas y con permisos de recurso no inventados', () => {
    expect(GRUPOS_CRM.map(({ id }) => id)).toEqual([
      'gestionComercial', 'oportunidades', 'actividades', 'analisis',
    ])
    expect(SECCIONES_CRM).toHaveLength(12)
    expect(new Set(SECCIONES_CRM.map(({ nombreRuta }) => nombreRuta)).size).toBe(12)
    expect(SECCIONES_CRM.every(({ id, requisitosAutorizacion, estadoImplementacion }) => (
      requisitosAutorizacion === null && estadoImplementacion === (id === 'historial' || id === 'reportes' || ['empresas', 'clientes', 'contactos', 'prospectos', 'oportunidades', 'pipeline', 'llamadas', 'seguimientos', 'actividades', 'tareas'].includes(id) ? 'desarrollo' : 'pendiente')
    ))).toBe(true)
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
        requisitosAutorizacion: moduloCrm.requisitosAutorizacion,
        claveTitulo: seccion.id === 'historial' ? 'crm.historial.titulo' : `${seccion.clave}.titulo`,
        estadoImplementacion: seccion.id === 'historial' || seccion.id === 'reportes' || ['empresas', 'clientes', 'contactos', 'prospectos', 'oportunidades', 'pipeline', 'llamadas', 'seguimientos', 'actividades', 'tareas'].includes(seccion.id) ? 'desarrollo' : 'pendiente',
      })
    }
  })

  it('mantiene el 404 para subrutas CRM que no están registradas', () => {
    expect(enrutador.resolve('/crm/crear').name).toBe('pagina-no-encontrada')
  })

  it('registra los ocho informes comerciales con rutas independientes y diferidas', () => {
    const informes = [
      ['clientes', 'crm-reporte-clientes'], ['prospectos', 'crm-reporte-prospectos'],
      ['oportunidades', 'crm-reporte-oportunidades'], ['conversion', 'crm-reporte-conversion'],
      ['llamadas', 'crm-reporte-llamadas'], ['seguimientos', 'crm-reporte-seguimientos'],
      ['tareas', 'crm-reporte-tareas'], ['ejecutivos', 'crm-reporte-ejecutivos'],
    ]
    expect(rutaCrm.children.filter(({ name }) => name?.startsWith('crm-reporte-'))).toHaveLength(8)
    expect(enrutador.getRoutes().map(({ name }) => name)).toContain('crm-reporte-clientes')
    informes.forEach(([segmento, nombre]) => {
      const ruta = enrutador.resolve({ name: nombre })
      expect(ruta.path).toBe(`/crm/reportes/${segmento}`)
      expect(ruta.meta).toMatchObject({ requiereAutenticacion: true, requiereEmpresa: true, estadoImplementacion: 'desarrollo' })
      expect(ruta.matched.at(-1).components.default).toBeTypeOf('function')
    })
  })
})
