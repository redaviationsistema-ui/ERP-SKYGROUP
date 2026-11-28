// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { defineComponent } from 'vue'
import PrimeVue from 'primevue/config'
import InputNumber from 'primevue/inputnumber'
import DatePicker from 'primevue/datepicker'
import Select from 'primevue/select'
import MultiSelect from 'primevue/multiselect'
import Checkbox from 'primevue/checkbox'
import ToggleSwitch from 'primevue/toggleswitch'
import RadioButton from 'primevue/radiobutton'
import PrimePassword from 'primevue/password'
import EntradaTexto from '@/compartido/componentes/formularios/EntradaTexto.vue'
import EntradaNumero from '@/compartido/componentes/formularios/EntradaNumero.vue'
import EntradaMoneda from '@/compartido/componentes/formularios/EntradaMoneda.vue'
import EntradaFecha from '@/compartido/componentes/formularios/EntradaFecha.vue'
import EntradaHora from '@/compartido/componentes/formularios/EntradaHora.vue'
import EntradaContrasena from '@/compartido/componentes/formularios/EntradaContrasena.vue'
import AreaTexto from '@/compartido/componentes/formularios/AreaTexto.vue'
import SelectorBase from '@/compartido/componentes/formularios/SelectorBase.vue'
import SelectorMultiple from '@/compartido/componentes/formularios/SelectorMultiple.vue'
import CasillaBase from '@/compartido/componentes/formularios/CasillaBase.vue'
import InterruptorBase from '@/compartido/componentes/formularios/InterruptorBase.vue'
import RadioBase from '@/compartido/componentes/formularios/RadioBase.vue'
import GrupoCampos from '@/compartido/componentes/formularios/GrupoCampos.vue'
import CampoBase from '@/compartido/componentes/formularios/CampoBase.vue'
import { compararDecimalesCanonicos, validarCodigoMoneda, validarDecimalCanonico, validarFechaCalendario, validarHoraCivil } from '@/compartido/contratos/formularios.contratos'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { montarComponente } from '../utilidades/montarComponente'

globalThis.matchMedia ??= (consulta) => ({
  matches: false,
  media: consulta,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent() { return false },
})

const idioma = () => crearI18nPrueba()
async function montar(componente, opciones = {}) {
  return montarComponente(componente, {
    complementos: [PrimeVue], pinia: crearPiniaPrueba(), internacionalizacion: idioma(), ...opciones,
  })
}

describe('controles de formularios reutilizables', () => {
  it.each([
    ['CampoBase', CampoBase, { props: { etiqueta: 'Nombre', ayuda: 'Nombre completo' } }],
    ['EntradaTexto', EntradaTexto, { props: { etiqueta: 'Correo', tipo: 'correo', modelValue: 'a@b.mx' } }],
    ['EntradaNumero', EntradaNumero, { props: { etiqueta: 'Cantidad', modelValue: 0 } }],
    ['EntradaMoneda', EntradaMoneda, { props: { etiqueta: 'Importe', moneda: 'MXN', modelValue: '0.00' } }],
    ['EntradaFecha', EntradaFecha, { props: { etiqueta: 'Fecha', modelValue: '2024-02-29' } }],
    ['EntradaHora', EntradaHora, { props: { etiqueta: 'Hora', modelValue: '09:30' } }],
    ['EntradaContrasena', EntradaContrasena, { props: { etiqueta: 'Contraseña', modelValue: 'secreta' } }],
    ['AreaTexto', AreaTexto, { props: { etiqueta: 'Observaciones', modelValue: 'Línea uno\nLínea dos', contador: true } }],
    ['SelectorBase', SelectorBase, { props: { etiqueta: 'Estado', opciones: [{ etiqueta: 'Activo', valor: 0 }], modelValue: 0 } }],
    ['SelectorMultiple', SelectorMultiple, { props: { etiqueta: 'Permisos', opciones: [{ etiqueta: 'Consulta', valor: 'ver' }], modelValue: ['ver'] } }],
    ['CasillaBase', CasillaBase, { props: { etiqueta: 'Acepto', modelValue: true } }],
    ['InterruptorBase', InterruptorBase, { props: { etiqueta: 'Activo', modelValue: false } }],
    ['RadioBase', RadioBase, { props: { etiqueta: 'Tipo', opciones: [{ etiqueta: 'A', valor: 'a' }] } }],
    ['GrupoCampos', GrupoCampos, { props: { titulo: 'Datos', columnas: 2 }, slots: { default: '<span>Campo</span>' } }],
  ])('monta %s y conserva su etiqueta o encabezado', async (nombre, componente, opciones) => {
    const { wrapper } = await montar(componente, opciones)
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.text()).toMatch(nombre === 'GrupoCampos' ? 'Datos' : nombre === 'CampoBase' ? 'Nombre' : opciones.props.etiqueta)
  })

  it('asocia etiqueta, ayuda y errores normalizados del contrato Laravel 422', async () => {
    const { wrapper } = await montar(EntradaTexto, {
      props: { id: 'correo', nombreCampo: 'correo', etiqueta: 'Correo', ayuda: 'Formato institucional', error: { correo: ['El correo es obligatorio.'] } },
    })
    const control = wrapper.get('#correo')
    expect(wrapper.get('label').attributes('for')).toBe('correo')
    expect(control.attributes('aria-invalid')).toBe('true')
    expect(control.attributes('aria-describedby')).toContain('correo-ayuda')
    expect(control.attributes('aria-describedby')).toContain('correo-error')
    expect(wrapper.text()).toContain('El correo es obligatorio.')
  })

  it('genera identificadores únicos cuando no se proporcionan', async () => {
    const Contenedor = defineComponent({
      components: { CampoBase },
      template: '<div><CampoBase etiqueta="Uno"><template #default="campo"><input :id="campo.id"></template></CampoBase><CampoBase etiqueta="Dos"><template #default="campo"><input :id="campo.id"></template></CampoBase></div>',
    })
    const { wrapper } = await montar(Contenedor)
    const ids = wrapper.findAll('input').map((entrada) => entrada.attributes('id'))
    expect(new Set(ids).size).toBe(2)
  })

  it('mantiene null distinto de cero y nunca emite NaN ni infinito', async () => {
    const { wrapper } = await montar(EntradaNumero, { props: { etiqueta: 'Saldo', modelValue: 0 } })
    expect(wrapper.props('modelValue')).toBe(0)
    wrapper.findComponent(InputNumber).vm.$emit('update:modelValue', 0)
    wrapper.findComponent(InputNumber).vm.$emit('update:modelValue', null)
    wrapper.findComponent(InputNumber).vm.$emit('update:modelValue', Number.NaN)
    wrapper.findComponent(InputNumber).vm.$emit('update:modelValue', Number.POSITIVE_INFINITY)
    expect(wrapper.emitted('update:modelValue').map(([valor]) => valor)).toEqual([0, null, null, null])
  })

  it('define un contrato decimal monetario explícito sin conversiones ni redondeo', async () => {
    const { wrapper } = await montar(EntradaMoneda, { props: { moneda: 'MXN', precision: 4, modelValue: '12345678901234567890.1234' } })
    const input = wrapper.get('input')
    expect(input.element.value).toBe('12345678901234567890.1234')
    await input.setValue('0.0001')
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['0.0001'])
    await input.setValue('0.00001')
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['0.0001'])
    expect(validarCodigoMoneda('MXN')).toBe(true)
    expect(validarCodigoMoneda('ZZZ')).toBe(false)
    expect(validarDecimalCanonico('0.0001', 4)).toBe(true)
    expect(validarDecimalCanonico('0.00001', 4)).toBe(false)
    expect(compararDecimalesCanonicos('1000000000000000000.01', '1000000000000000000.1')).toBe(-1)
    const { wrapper: acotada } = await montar(EntradaMoneda, { props: { moneda: 'MXN', modelValue: '2.00', minimo: '1.00', maximo: '3.00' } })
    await acotada.get('input').setValue('3.01')
    expect(acotada.emitted('update:modelValue')).toBeUndefined()
  })

  it('adapta fechas calendario localmente sin interpretar el texto como UTC', async () => {
    const { wrapper } = await montar(EntradaFecha, { props: { etiqueta: 'Fecha', modelValue: '2024-02-29' } })
    const calendario = wrapper.findComponent(DatePicker)
    expect(calendario.props('modelValue').getFullYear()).toBe(2024)
    expect(calendario.props('modelValue').getMonth()).toBe(1)
    expect(calendario.props('modelValue').getDate()).toBe(29)
    calendario.vm.$emit('update:modelValue', new Date(2024, 2, 1))
    expect(wrapper.emitted('update:modelValue')).toEqual([['2024-03-01']])
    expect(validarFechaCalendario('2024-02-29')).toBe(true)
    expect(validarFechaCalendario('2023-02-29')).toBe(false)
  })

  it('valida horas civiles sin inventar fecha ni zona horaria', async () => {
    const { wrapper } = await montar(EntradaHora, { props: { etiqueta: 'Hora', modelValue: null } })
    const input = wrapper.get('input[type="time"]')
    await input.setValue('23:59')
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['23:59'])
    await input.setValue('')
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([null])
    expect(validarHoraCivil('23:59')).toBe(true)
    expect(validarHoraCivil('24:00')).toBe(false)
  })

  it('conserva identificadores numéricos y textuales y clona selecciones múltiples', async () => {
    const opciones = [{ etiqueta: 'Cero', valor: 0 }, { etiqueta: 'Texto', valor: '01' }]
    const { wrapper: individual } = await montar(SelectorBase, { props: { etiqueta: 'Opción', campoEtiqueta: 'etiqueta', campoValor: 'valor', opciones, modelValue: 0 } })
    expect(individual.findComponent(Select).props('emptyMessage')).toBe('No se encontraron resultados.')
    individual.findComponent(Select).vm.$emit('update:modelValue', '01')
    expect(individual.emitted('update:modelValue')).toEqual([['01']])
    const seleccion = [0, '01']
    const { wrapper: multiple } = await montar(SelectorMultiple, { props: { etiqueta: 'Opciones', opciones, campoEtiqueta: 'etiqueta', campoValor: 'valor', modelValue: seleccion } })
    multiple.findComponent(MultiSelect).vm.$emit('update:modelValue', seleccion)
    expect(multiple.emitted('update:modelValue')[0][0]).toEqual(seleccion)
    expect(multiple.emitted('update:modelValue')[0][0]).not.toBe(seleccion)
    expect(seleccion).toEqual([0, '01'])
  })

  it('emite booleanos desde casilla e interruptor y conserva controles deshabilitados', async () => {
    const { wrapper: casilla } = await montar(CasillaBase, { props: { etiqueta: 'Aceptar', deshabilitado: true } })
    expect(casilla.findComponent(Checkbox).props('disabled')).toBe(true)
    casilla.findComponent(Checkbox).vm.$emit('update:modelValue', true)
    expect(casilla.emitted('update:modelValue')).toEqual([[true]])
    const { wrapper: interruptor } = await montar(InterruptorBase, { props: { etiqueta: 'Habilitado' } })
    interruptor.findComponent(ToggleSwitch).vm.$emit('update:modelValue', true)
    expect(interruptor.emitted('update:modelValue')).toEqual([[true]])
  })

  it('mantiene radio agrupado, contraseña sin guardar y contenido multilinea', async () => {
    const { wrapper: radios } = await montar(RadioBase, { props: { etiqueta: 'Modalidad', opciones: [{ etiqueta: 'Uno', valor: 1 }, { etiqueta: 'Dos', valor: 2 }] } })
    expect(radios.get('[role="radiogroup"]').attributes('aria-labelledby')).toBeTruthy()
    radios.findComponent(RadioButton).vm.$emit('update:modelValue', 2)
    expect(radios.emitted('update:modelValue')).toEqual([[2]])
    const { wrapper: contrasena } = await montar(EntradaContrasena, { props: { etiqueta: 'Clave', modelValue: 'privada' } })
    expect(contrasena.findComponent(PrimePassword).props('modelValue')).toBe('privada')
    expect(contrasena.find('input').attributes('autocomplete')).toBe('current-password')
    expect(contrasena.find('input').attributes('type')).toBe('password')
    const { wrapper: area } = await montar(AreaTexto, { props: { etiqueta: 'Notas', modelValue: 'uno\ndos', contador: true } })
    expect(area.find('textarea').element.value).toBe('uno\ndos')
    expect(area.text()).toContain('7')
  })
})
