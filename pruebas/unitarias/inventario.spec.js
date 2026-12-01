// @vitest-environment jsdom

import { describe, expect, it } from 'vitest'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { evaluarPermisos } from '@/compartido/utilidades/evaluarPermisos'
import { obtenerModulos } from '@/modulos'
import { GRUPOS_INVENTARIO, REQUISITOS_INVENTARIO, SECCIONES_INVENTARIO } from '@/modulos/inventario/configuraciones/inventario.configuracion'
import { rutas } from '@/rutas'
import { registrarGuardiaAutorizacion } from '@/rutas/guardias/autorizacion.guardia'

const direcciones = [
  'partes', 'motores', 'componentes', 'partes-alternativas', 'fabricantes', 'modelos-aeronaves',
  'modelos-motores', 'compatibilidad', 'condiciones', 'certificaciones', 'documentacion-tecnica',
  'precios', 'modalidades-comerciales', 'core-value', 'almacenes', 'ubicaciones', 'existencias',
  'reservas', 'entradas', 'salidas', 'transferencias', 'ajustes', 'historial', 'trazabilidad', 'reportes',
]
const raiz = REQUISITOS_INVENTARIO.permiso

describe('Arquitectura de Inventario aeronáutico', () => {
  it('registra un solo módulo empresarial y conserva su enlace principal', () => {
    expect(obtenerModulos().filter(({ id }) => id === 'inventario')).toEqual([expect.objectContaining({
      rutaBase: '/inventario', alcanceEmpresarial: 'sucursal', estadoImplementacion: 'desarrollo',
      requisitosAutorizacion: REQUISITOS_INVENTARIO,
    })])
  })

  it('resuelve las 26 rutas registradas con vistas diferidas diferentes y conserva CRM', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: rutas })
    const registros = ['', ...direcciones].map((ruta) => {
      const destino = router.resolve(ruta ? `/inventario/${ruta}` : '/inventario')
      expect(destino.name).toBe(ruta ? `inventario-${ruta}` : 'inventario')
      expect(destino.meta).toMatchObject({
        clasificacionAcceso: 'privada', requiereEmpresa: true, alcanceEmpresarial: 'sucursal',
        estadoImplementacion: ruta && ruta !== 'partes' ? 'pendiente' : 'desarrollo',
        requisitosAutorizacion: { permiso: ruta ? `inventario.${ruta}.consultar` : raiz },
      })
      expect(destino.matched.at(-1).components.default).toBeTypeOf('function')
      return destino.matched.at(-1).components.default
    })
    expect(new Set(await Promise.all(registros.map(async (cargar) => (await cargar()).default))).size).toBe(26)
    expect(router.resolve('/inventario/sin-seccion').name).toBe('pagina-no-encontrada')
    expect(router.resolve('/crm').name).toBe('crm')
    expect(router.resolve('/crm/clientes').name).toBe('crm-clientes')
  })

  it('agrupa recursos en siete categorías y separa permisos por área, recurso y operación', () => {
    expect(GRUPOS_INVENTARIO).toEqual(['catalogo', 'informacionTecnica', 'certificaciones', 'precios', 'almacenes', 'movimientos', 'analisis'])
    expect(new Set(SECCIONES_INVENTARIO.map(({ area }) => area)).size).toBe(4)
    const permisos = SECCIONES_INVENTARIO.flatMap(({ permisos }) => Object.values(permisos))
    expect(new Set(permisos).size).toBe(permisos.length)
    expect(SECCIONES_INVENTARIO.find(({ id }) => id === 'existencias').permisos).toEqual({ consultar: 'inventario.existencias.consultar' })
    const partes = SECCIONES_INVENTARIO.find(({ id }) => id === 'partes')
    const contextoEmpresarial = { empresaId: 'empresa-a', sucursalId: 'sucursal-a' }
    const requisitos = { permiso: partes.permisos.crear, alcanceEmpresarial: 'sucursal' }
    expect(evaluarPermisos(requisitos, {
      estaAutenticado: true, permisos: [raiz, partes.permisos.consultar], contextoEmpresarial,
    }).autorizado).toBe(false)
  })

  it('aplica las guardias a la ruta principal y la sección según los permisos y la sucursal activos', async () => {
    const pinia = createPinia()
    const sesion = useAlmacenSesion(pinia)
    sesion.estado = 'autenticada'
    sesion.sesion = { autenticada: true, expiraEn: null, contextoEmpresarial: null }
    sesion.usuario = { id: 'operador', permisos: [raiz, 'inventario.partes.consultar'], roles: [] }
    const confirmar = (contexto, permisos = sesion.permisos) => {
      expect(sesion.confirmarContextoEmpresarial({ contexto, permisos })).toBe(true)
    }
    const router = createRouter({ history: createMemoryHistory(), routes: rutas })
    const retirar = registrarGuardiaAutorizacion(router, pinia)
    try {
      await router.push('/inventario/partes')
      expect(router.currentRoute.value.name).toBe('autenticacion-seleccionar-empresa')

      confirmar({ empresaId: 'empresa-a' })
      await router.push('/inventario/partes')
      expect(router.currentRoute.value.name).toBe('acceso-denegado')

      confirmar({ empresaId: 'empresa-a', sucursalId: 'sucursal-a' })
      await router.push('/inventario/partes')
      expect(router.currentRoute.value.name).toBe('inventario-partes')
      await router.push('/inventario/motores')
      expect(router.currentRoute.value.name).toBe('acceso-denegado')

      confirmar({ empresaId: 'empresa-b', sucursalId: 'sucursal-b' }, ['inventario.partes.consultar'])
      await router.push('/inventario/partes')
      expect(router.currentRoute.value.name).toBe('acceso-denegado')
    } finally {
      retirar()
    }
  })
})
