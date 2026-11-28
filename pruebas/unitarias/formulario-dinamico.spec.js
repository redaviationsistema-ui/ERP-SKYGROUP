// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import PrimeVue from 'primevue/config'
import { FormularioDinamico, CampoDinamico } from '@/compartido/componentes/formularios'
import { useFormulario } from '@/compartido/composables/useFormulario'
import { prepararConfiguracionFormulario, crearValoresInicialesFormulario } from '@/compartido/contratos/formulario-dinamico.contratos'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { montarComponente } from '../utilidades/montarComponente'

const campo = (id, tipo, valorInicial, extras = {}) => ({ id, tipo, ruta: id, valorInicial, ...extras })
const configuracion = {
  columnas: 2,
  campos: [
    campo('texto', 'texto', '', { ruta: 'contactos.0.nombre', orden: 1 }),
    campo('numero', 'numero', 0),
    campo('moneda', 'moneda', '9007199254740993.23', { propiedades: { moneda: 'USD', id: 'externo', modelValue: '1.00' } }),
    campo('fecha', 'fecha', '2024-02-29'),
    campo('hora', 'hora', '09:30'),
    campo('contrasena', 'contrasena', ''),
    campo('area', 'areaTexto', null, { propiedades: { contador: true } }),
    campo('selector', 'selector', 0, { opciones: [{ etiqueta: 'Cero', valor: 0 }] }),
    campo('multiple', 'selectorMultiple', ['0', 0]),
    campo('casilla', 'casilla', false),
    campo('interruptor', 'interruptor', false),
    campo('radio', 'radio', '0', { opciones: [{ etiqueta: 'Cero', valor: '0' }] }),
    campo('especial', 'personalizado', null),
  ],
}

globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} })

describe('formulario dinámico', () => {
  it.each([
    { campos: [campo('sin-tipo', 'inventado', '')] },
    { campos: [campo('a', 'texto', '', { ruta: '__proto__.dato' })] },
    { campos: [campo('a', 'texto', ''), campo('a', 'texto', '')] },
    { campos: [campo('a', 'texto', ''), campo('b', 'texto', '', { ruta: 'a' })] },
    { campos: [campo('a', 'texto', '', { seccion: 'inexistente' })] },
    { campos: [campo('a', 'texto', '', { columnas: 2 })] },
    { campos: [campo('a', 'texto', '', { visible: 'valores.a' })] },
    { campos: [campo('moneda', 'moneda', '1.00')] },
  ])('rechaza configuraciones inválidas (%#)', (invalida) => {
    expect(() => prepararConfiguracionFormulario(invalida)).toThrow(TypeError)
  })

  it('ordena campos, limita las propiedades y respeta los valores ya suministrados', () => {
    const [grupo] = prepararConfiguracionFormulario(configuracion)
    expect(grupo.campos.at(-1).id).toBe('texto')
    expect(grupo.campos.find(({ id }) => id === 'moneda').propiedades).toEqual({ moneda: 'USD' })
    const base = { contactos: [{ nombre: 'Ya existe' }], numero: null, casilla: false }
    const valores = crearValoresInicialesFormulario(configuracion, base)
    expect(valores).toMatchObject({ ...base, selector: 0, radio: '0', multiple: ['0', 0], area: null })
    expect(crearValoresInicialesFormulario(configuracion).contactos).toEqual([{ nombre: '' }])
    expect(() => crearValoresInicialesFormulario(configuracion, { contactos: [null] })).toThrow(TypeError)
    expect(base).toEqual({ contactos: [{ nombre: 'Ya existe' }], numero: null, casilla: false })
  })

  it('monta los tipos admitidos y modifica una única instancia con rutas anidadas', async () => {
    let formulario
    const anfitrion = defineComponent({
      setup() {
        formulario = useFormulario({ valoresIniciales: crearValoresInicialesFormulario(configuracion) })
        return () => h(FormularioDinamico, { configuracion, formulario, acciones: { guardar: true } }, {
          'campo-especial': ({ id, valor }) => h('input', { id, value: valor ?? '' }),
        })
      },
    })
    const { wrapper } = await montarComponente(anfitrion, {
      complementos: [PrimeVue], internacionalizacion: crearI18nPrueba(), pinia: crearPiniaPrueba(),
    })
    const dinamico = wrapper.getComponent(FormularioDinamico)
    const campos = dinamico.findAllComponents(CampoDinamico)
    expect(campos).toHaveLength(13)
    expect(campos.find((item) => item.props('campo').id === 'area').get('textarea').element.value).toBe('')
    const texto = campos.find((item) => item.props('campo').id === 'texto')
    await texto.get('input').setValue('Modificado')
    expect(formulario.valores.value.contactos[0].nombre).toBe('Modificado')
    expect(formulario.valores.value).toMatchObject({ numero: 0, casilla: false, especial: null, moneda: '9007199254740993.23' })
    await dinamico.trigger('submit')
    expect(dinamico.emitted('guardar')).toEqual([[]])
    expect(formulario.modificado.value).toBe(true)
  })
})
