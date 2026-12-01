// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { setActivePinia } from 'pinia'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import CuadriculaPanel from '@/modulos/panel/componentes/CuadriculaPanel.vue'
import WidgetPanel from '@/modulos/panel/componentes/WidgetPanel.vue'
import { seccionesPanel, obtenerWidgetsPanel, widgetsPanel } from '@/modulos/panel/configuraciones/panel.configuracion'
import { validarConfiguracionPanel } from '@/modulos/panel/contratos/panel.contratos'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { montarComponente } from '../utilidades/montarComponente'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'

let piniaActivo

function autenticar(pinia, permisos = []) {
  const almacen = useAlmacenSesion(pinia)
  almacen.$patch({
    usuario: { id: 'usuario-panel-prueba', permisos, roles: [] },
    sesion: { autenticada: true, contextoEmpresarial: { empresaId: 'empresa-prueba' } },
    estado: 'autenticada',
  })
}

afterEach(() => {
  setActivePinia(undefined)
  piniaActivo = undefined
})

describe('infraestructura del panel', () => {
  it('declara los 14 widgets por área con identificadores únicos y sin permisos inventados', () => {
    expect(validarConfiguracionPanel(widgetsPanel).success).toBe(true)
    expect(seccionesPanel.map(({ id }) => id)).toEqual(['indicadores', 'accesos', 'graficos', 'operaciones', 'resumenes'])
    expect(obtenerWidgetsPanel('indicadores')).toHaveLength(6)
    expect(obtenerWidgetsPanel('resumenes')).toHaveLength(1)
    expect(obtenerWidgetsPanel('accesos')).toHaveLength(1)
    expect(obtenerWidgetsPanel('graficos')).toHaveLength(3)
    expect(obtenerWidgetsPanel('operaciones')).toHaveLength(3)
    expect(widgetsPanel.every((widget) => widget.requiereContextoEmpresarial)).toBe(true)
    expect(widgetsPanel.every((widget) => widget.requisitosAutorizacion === null)).toBe(true)
    expect(widgetsPanel.every((widget) => widget.disponibilidad === 'pendiente')).toBe(true)
  })

  it('rechaza identificadores duplicados, dimensiones inválidas y requisitos de autorización mal formados', () => {
    const [widget] = widgetsPanel
    expect(validarConfiguracionPanel([widget, { ...widget }]).errores).toContain(`Identificador de widget duplicado: ${widget.id}.`)
    expect(validarConfiguracionPanel([{ ...widget, dimensiones: { columnas: 13, filas: 1 } }]).success).toBe(false)
    expect(validarConfiguracionPanel([{ ...widget, requisitosAutorizacion: { permiso: '*' } }]).success).toBe(false)
  })

  it('ordena de forma estable y limita las dimensiones de cada elemento', async () => {
    const elementos = [
      { id: 'segundo', orden: 20, dimensiones: { columnas: 8, filas: 2 } },
      { id: 'primero', orden: 10, dimensiones: { columnas: 2, filas: 1 } },
    ]
    const { wrapper } = await montarComponente(CuadriculaPanel, { props: { widgets: elementos, columnas: 6 } })
    const hijos = wrapper.findAll('[data-widget]')
    expect(hijos.map((hijo) => hijo.attributes('data-widget'))).toEqual(['primero', 'segundo'])
    expect(hijos[1].attributes('data-columnas')).toBe('6')
    expect(hijos[0].element.style.getPropertyValue('--panel-span-configurado')).toBe('span 2')
    expect(hijos[0].element.style.gridRow).toBe('span 1')
  })

  it('muestra indisponibilidad sin cifras y hace cumplir requisitos explícitos', async () => {
    piniaActivo = crearPiniaPrueba()
    setActivePinia(piniaActivo)
    autenticar(piniaActivo)
    const opciones = {
      props: { titulo: 'Ventas', estado: 'noDisponible', requisitosAutorizacion: { permiso: 'panel.prueba' } },
      pinia: piniaActivo,
      internacionalizacion: crearI18nPrueba(),
    }
    const denegado = await montarComponente(WidgetPanel, opciones)
    expect(denegado.wrapper.find('[data-testid="widget-panel"]').exists()).toBe(false)

    piniaActivo = crearPiniaPrueba()
    setActivePinia(piniaActivo)
    autenticar(piniaActivo, ['panel.prueba'])
    const opcionesAutorizadas = { ...opciones, pinia: piniaActivo }
    const autorizado = await montarComponente(WidgetPanel, opcionesAutorizadas)
    expect(autorizado.wrapper.find('[data-testid="widget-panel"]').exists()).toBe(true)
    expect(autorizado.wrapper.text()).toContain('Información no disponible')
    expect(autorizado.wrapper.text()).not.toMatch(/\$\s?0|\b0\.00\b/)
  })

  it.each([
    ['cargando', 'Cargando'],
    ['vacio', 'Sin información para mostrar'],
    ['error', 'No se pudo cargar esta información.'],
    ['disponible', 'Contenido disponible'],
  ])('representa el estado %s mediante la retroalimentación compartida', async (estado, mensaje) => {
    piniaActivo = crearPiniaPrueba()
    setActivePinia(piniaActivo)
    autenticar(piniaActivo)
    const { wrapper } = await montarComponente(WidgetPanel, {
      props: { titulo: 'Widget de prueba', estado },
      slots: { default: 'Contenido disponible' },
      pinia: piniaActivo,
      internacionalizacion: crearI18nPrueba(),
    })
    expect(wrapper.text()).toContain(mensaje)
  })
})
