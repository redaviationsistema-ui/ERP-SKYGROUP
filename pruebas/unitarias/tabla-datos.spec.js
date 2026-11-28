// @vitest-environment jsdom
import { expect, it } from 'vitest'
import PrimeVue from 'primevue/config'
import TablaDatos from '@/compartido/componentes/tablas/TablaDatos.vue'
import { prepararColumnas } from '@/compartido/contratos/tablas.contratos'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { montarComponente } from '../utilidades/montarComponente'

const columna = { identificador: 'nombre', claveTitulo: 'tabla.nombre', campo: 'nombre', ordenable: true }
const registros = [{ id: 0, nombre: 'Zeta' }, { id: '0', nombre: 'Alfa' }]
async function montar(props = {}) {
  const { wrapper } = await montarComponente(TablaDatos, {
    props: { columnas: [columna], ...props },
    complementos: [[PrimeVue, { unstyled: true }]],
    pinia: crearPiniaPrueba(),
    internacionalizacion: crearI18nPrueba(),
  })
  return wrapper
}

it('rechaza columnas ambiguas y filtra columnas ocultas', () => {
  expect(() => prepararColumnas([columna, columna])).toThrow(TypeError)
  expect(prepararColumnas([{ ...columna, visible: false }])).toEqual([])
  expect(prepararColumnas([{ ...columna, tipo: 'numero' }])[0].alineacion).toBe('fin')
})

it('emite intenciones controladas de orden y selección individual preservando tipos', async () => {
  const tabla = await montar({ registros, modoSeleccion: 'individual', seleccionados: ['0'] })
  const filas = tabla.findAll('tbody tr')
  expect(filas.map((fila) => fila.text())).toEqual(['Zeta', 'Alfa'])
  await filas[0].get('input').setValue(true)
  expect(tabla.emitted('actualizarSeleccion')).toEqual([[[0]]])
  await tabla.get('button').trigger('click')
  expect(tabla.emitted('cambiarOrdenamiento')).toEqual([['nombre']])
  expect(tabla.find('th[aria-sort]').exists()).toBe(false)
  await tabla.setProps({ ordenamiento: [{ campo: 'nombre', direccion: 'asc' }] })
  expect(tabla.get('th[aria-sort]').attributes('aria-sort')).toBe('ascending')
  expect(tabla.findAll('tbody tr').map((fila) => fila.text())).toEqual(['Zeta', 'Alfa'])
})

it('representa vacío, carga inicial, recarga con datos, error recuperable y cancelación', async () => {
  const tabla = await montar({ permitirReintentar: true })
  expect(tabla.text()).toContain('No se encontraron registros')
  await tabla.setProps({ cargando: true })
  expect(tabla.text()).toContain('Cargando registros')
  expect(tabla.find('table').exists()).toBe(false)
  await tabla.setProps({ registros })
  expect(tabla.find('table').exists()).toBe(true)
  expect(tabla.text()).toContain('Cargando registros')
  await tabla.setProps({ cargando: false, error: { claveMensaje: 'errores.api.servicioNoDisponible' } })
  expect(tabla.get('[role=alert]').exists()).toBe(true)
  await tabla.get('button').trigger('click')
  expect(tabla.emitted('reintentar')).toHaveLength(1)
  await tabla.setProps({ error: undefined, estado: 'cancelado' })
  expect(tabla.find('[role=alert]').exists()).toBe(false)
})
