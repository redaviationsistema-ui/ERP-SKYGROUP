// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import PrimeVue from 'primevue/config'
import { CampoDetalle, DetalleDinamico } from '@/compartido/componentes/detalles'
import {
  prepararConfiguracionDetalle,
  obtenerValorDetalle,
} from '@/compartido/contratos/detalles.contratos'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { montarComponente } from '../utilidades/montarComponente'

globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} })

describe('detalle dinámico', () => {
  it('prepara campos y secciones sin convertir cero, false ni null', () => {
    const preparada = prepararConfiguracionDetalle({
      columnas: 2,
      secciones: [{ id: 'general', claveTitulo: 'formulario.datosGenerales' }],
      campos: [
        { id: 'nombre', campo: 'contacto.nombre', tipo: 'texto', seccion: 'general' },
        { id: 'cantidad', campo: 'cantidad', tipo: 'numero', seccion: 'general' },
        { id: 'activo', campo: 'activo', tipo: 'booleano', seccion: 'general' },
        { id: 'fecha', campo: 'fecha', tipo: 'fecha', seccion: 'general' },
      ],
    })
    const registro = { contacto: { nombre: 'Cero' }, cantidad: 0, activo: false, fecha: null }
    expect(preparada.campos).toHaveLength(4)
    expect(obtenerValorDetalle(registro, preparada.campos[0])).toBe('Cero')
    expect(obtenerValorDetalle(registro, preparada.campos[1])).toBe(0)
    expect(obtenerValorDetalle(registro, preparada.campos[2])).toBe(false)
    expect(obtenerValorDetalle(registro, preparada.campos[3])).toBe(null)
  })

  it('rechaza configuraciones inválidas', () => {
    expect(() => prepararConfiguracionDetalle({ campos: null })).toThrow(TypeError)
    expect(() => prepararConfiguracionDetalle({ campos: [{ id: 'a', tipo: 'inventado' }] })).toThrow(TypeError)
    expect(() => prepararConfiguracionDetalle({ campos: [{ id: 'a' }, { id: 'a' }] })).toThrow(TypeError)
  })

  it('representa formatos regionales, estados, valores múltiples y datos sensibles', async () => {
    const anfitrion = defineComponent({
      setup: () => () => h(DetalleDinamico, {
        configuracion: {
          columnas: 2,
          secciones: [{ id: 'general', claveTitulo: 'formulario.datosGenerales' }],
          campos: [
            { id: 'cantidad', campo: 'cantidad', tipo: 'numero', seccion: 'general' },
            { id: 'importe', campo: 'importe', tipo: 'moneda', seccion: 'general', formato: { moneda: 'MXN' } },
            { id: 'fecha', campo: 'fecha', tipo: 'fecha', seccion: 'general' },
            { id: 'activo', campo: 'activo', tipo: 'booleano', seccion: 'general' },
            { id: 'valores', campo: 'valores', tipo: 'multiple', seccion: 'general' },
            { id: 'secreto', campo: 'secreto', tipo: 'texto', seccion: 'general', sensible: true },
          ],
        },
        registro: {
          cantidad: 0,
          importe: '9007199254740993.23',
          fecha: '2024-02-29',
          activo: false,
          valores: ['A', 'B'],
          secreto: 'confidencial',
        },
      }),
    })
    const { wrapper } = await montarComponente(anfitrion, {
      complementos: [PrimeVue],
      internacionalizacion: crearI18nPrueba(),
      pinia: crearPiniaPrueba(),
    })
    expect(wrapper.text()).toContain('0')
    expect(wrapper.text()).toContain('MXN')
    expect(wrapper.text()).toContain('9,007,199,254,740,993.23')
    expect(wrapper.text()).toContain('29 feb 2024')
    expect(wrapper.text()).toContain('No')
    expect(wrapper.text()).toContain('A, B')
    expect(wrapper.text()).toContain('***')
    expect(wrapper.text()).not.toContain('confidencial')
  })
})
