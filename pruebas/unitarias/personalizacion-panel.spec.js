// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { setActivePinia } from 'pinia'
import { effectScope, ref } from 'vue'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { widgetsPanel } from '@/modulos/panel/configuraciones/panel.configuracion'
import { normalizarDistribucion } from '@/modulos/panel/utilidades/normalizarDistribucion'
import { validarDistribucionPanel } from '@/modulos/panel/contratos/personalizacion-panel.contratos'
import { usePersonalizacionPanel } from '@/modulos/panel/composables/usePersonalizacionPanel'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'

let pinia
let ambitos = []

function autenticar({ usuarioId = 'usuario-prueba', empresaId = 'empresa-prueba', sucursalId = 'sucursal-prueba', demostracion = false } = {}) {
  const almacen = useAlmacenSesion(pinia)
  almacen.$patch({
    usuario: { id: usuarioId, roles: [], permisos: [] },
    sesion: { autenticada: true, contextoEmpresarial: { empresaId, sucursalId } },
    estado: 'autenticada',
    modoDemostracionActivo: demostracion,
  })
}

function crearPersonalizacion(autorizados = ref(widgetsPanel.map(({ id }) => id))) {
  const ambito = effectScope()
  ambitos.push(ambito)
  return ambito.run(() => usePersonalizacionPanel({ widgetsDisponibles: widgetsPanel, identificadoresAutorizados: autorizados }))
}

afterEach(() => {
  setActivePinia(undefined)
  ambitos.forEach((ambito) => ambito.stop())
  ambitos = []
  localStorage.clear()
  pinia = undefined
})

describe('personalización del panel', () => {
  it('normaliza widgets nuevos, descarta widgets eliminados y vuelve a valores predeterminados con versiones o configuraciones inválidas', () => {
    const datos = {
      version: 1,
      widgets: [
        { identificador: 'indicador-ventas', orden: 40, visible: false, dimensiones: { columnas: 6, filas: 1 } },
        { identificador: 'widget-eliminado', orden: 1, visible: true, dimensiones: { columnas: 12, filas: 1 } },
      ],
    }
    const normalizada = normalizarDistribucion(datos, widgetsPanel.slice(0, 2))
    expect(normalizada.widgets.map(({ identificador }) => identificador)).toEqual(['indicador-compras', 'indicador-ventas'])
    expect(normalizada.widgets.find(({ identificador }) => identificador === 'indicador-ventas')).toMatchObject({ visible: false, dimensiones: { columnas: 6 } })
    expect(normalizarDistribucion({ ...datos, version: 9 }, widgetsPanel.slice(0, 1)).widgets[0].visible).toBe(true)
    expect(normalizarDistribucion({ ...datos, widgets: [...datos.widgets, datos.widgets[0]] }, widgetsPanel.slice(0, 1)).widgets[0].visible).toBe(true)
    expect(validarDistribucionPanel(datos).success).toBe(true)
    expect(validarDistribucionPanel({ version: 1, widgets: [{ ...datos.widgets[0], dimensiones: { columnas: 5, filas: 1 } }] }).success).toBe(false)
  })

  it('mantiene cambios provisionales al margen de la vista aplicada hasta guardar y cancela sin alterar preferencias', () => {
    pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    autenticar()
    const panel = crearPersonalizacion()
    expect(panel.iniciar()).toBe(true)
    panel.cambiarVisibilidad('indicador-ventas', false)
    panel.cambiarColumnas('grafico-resumen-ventas', 12)
    expect(panel.aplicada.value.widgets.find(({ identificador }) => identificador === 'indicador-ventas').visible).toBe(true)
    panel.cancelar()
    expect(panel.aplicada.value.widgets.find(({ identificador }) => identificador === 'indicador-ventas').visible).toBe(true)
    expect(panel.iniciar()).toBe(true)
    panel.cambiarVisibilidad('indicador-ventas', false)
    expect(panel.guardar()).toBe(true)
    expect(panel.aplicada.value.widgets.find(({ identificador }) => identificador === 'indicador-ventas').visible).toBe(false)
    expect(JSON.parse(localStorage.getItem(`erp:${panel.claveAlmacenamiento.value}`))).toEqual(expect.objectContaining({ version: 1 }))
  })

  it('aísla las preferencias por usuario, empresa, sucursal y espacio de demostración', () => {
    pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    autenticar({ demostracion: true })
    const claveDemo = crearPersonalizacion().claveAlmacenamiento.value
    expect(claveDemo).toContain(':demostracion:')
    expect(claveDemo).not.toContain('correo')

    const almacen = useAlmacenSesion(pinia)
    almacen.usuario = { id: 'otro-usuario', roles: [], permisos: [] }
    expect(crearPersonalizacion().claveAlmacenamiento.value).not.toBe(claveDemo)
    almacen.usuario = { id: 'usuario-prueba', roles: [], permisos: [] }
    almacen.sesion = { autenticada: true, contextoEmpresarial: { empresaId: 'otra-empresa', sucursalId: 'sucursal-prueba' } }
    expect(crearPersonalizacion().claveAlmacenamiento.value).not.toBe(claveDemo)
    almacen.sesion = { autenticada: true, contextoEmpresarial: { empresaId: 'empresa-prueba', sucursalId: 'otra-sucursal' } }
    expect(crearPersonalizacion().claveAlmacenamiento.value).not.toBe(claveDemo)
  })

  it('revalida preferencias ante denegaciones y no reactiva un widget al restituirse su permiso', () => {
    pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    autenticar()
    const inicial = crearPersonalizacion()
    inicial.iniciar()
    inicial.cambiarVisibilidad('indicador-ventas', false)
    inicial.guardar()

    const autorizados = ref(['indicador-compras'])
    const panel = crearPersonalizacion(autorizados)
    expect(panel.widgetsConfigurables.value.map(({ id }) => id)).toEqual(['indicador-compras'])
    expect(panel.iniciar()).toBe(true)
    expect(panel.borrador.value.widgets.map(({ identificador }) => identificador)).toEqual(['indicador-compras'])
    expect(panel.cambiarVisibilidad('indicador-ventas', true)).toBe(false)
    autorizados.value = ['indicador-ventas']
    expect(panel.aplicada.value.widgets).toEqual([expect.objectContaining({ identificador: 'indicador-ventas', visible: false })])
  })

  it('permite usar la distribución en memoria si localStorage está bloqueado', () => {
    pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    autenticar()
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() { throw new DOMException('Almacenamiento bloqueado', 'SecurityError') },
    })
    try {
      const panel = crearPersonalizacion()
      expect(() => panel.iniciar()).not.toThrow()
      expect(panel.cambiarVisibilidad('indicador-ventas', false)).toBe(true)
      expect(() => panel.guardar()).not.toThrow()
      expect(panel.aplicada.value.widgets.find(({ identificador }) => identificador === 'indicador-ventas').visible).toBe(false)
      expect(panel.errorPersistencia.value).toBe(true)
      expect(() => panel.restablecer()).not.toThrow()
    } finally {
      if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    }
  })
})
