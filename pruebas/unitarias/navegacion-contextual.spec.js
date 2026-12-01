// @vitest-environment jsdom
import { defineComponent, nextTick, ref } from 'vue'
import { expect, it } from 'vitest'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { useBusquedaModulos } from '@/compartido/composables/useBusquedaModulos'
import { registrarVisitaModulo, useModulosRecientes } from '@/compartido/composables/useModulosRecientes'
import Breadcrumbs from '@/layouts/componentes/navegacion/Breadcrumbs.vue'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { crearRouterPrueba } from '../utilidades/crearRouterPrueba'
import { montarComponente } from '../utilidades/montarComponente'

it('busca sin acentos y reacciona al idioma sin incluir módulos transversales', async () => {
  const internacionalizacion = crearI18nPrueba()
  const consulta = ref('  FACTURACION   ')
  const pinia = crearPiniaPrueba()
  useAlmacenSesion(pinia).$patch({
    usuario: { id: 'usuario-busqueda-prueba', permisos: ['crm.consultar'], roles: [] },
    sesion: { autenticada: true, contextoEmpresarial: { empresaId: 'empresa-busqueda-prueba', sucursalId: 'sucursal-busqueda-prueba' } },
    estado: 'autenticada',
  })
  let resultados
  await montarComponente(defineComponent({
    setup() {
      resultados = useBusquedaModulos(consulta)
      return () => null
    },
  }), { pinia, internacionalizacion })
  const ids = () => resultados.value.map(({ id }) => id)
  expect(ids()).toEqual(['facturacion'])
  consulta.value = 'comer'
  expect(ids()).toEqual(['crm', 'ventas'])
  consulta.value = 'pdf autenticacion'
  expect(ids()).toEqual([])
  internacionalizacion.global.locale.value = 'en-US'
  consulta.value = 'sales'
  expect(ids()).toEqual(['ventas'])
})

it('arma enlaces existentes y títulos traducidos para rutas descendientes', async () => {
  const component = { template: '<div />' }
  const enrutador = await crearRouterPrueba({
    rutas: [
      { path: '/', name: 'inicio', component },
      { path: '/ventas', name: 'ventas', component, meta: { moduloId: 'ventas' }, children: [
        { path: 'detalle/:id', name: 'detalle', component, meta: { claveTitulo: 'acciones.consultar' } },
      ] },
    ],
    ubicacion: '/ventas/detalle/42',
  })
  const internacionalizacion = crearI18nPrueba()
  const { wrapper } = await montarComponente(Breadcrumbs, { enrutador, internacionalizacion })
  expect(wrapper.findAll('a').map((a) => a.attributes('href'))).toEqual(['/', '/ventas'])
  expect(wrapper.get('[aria-current]').text()).toBe(internacionalizacion.global.t('acciones.consultar'))
  expect(wrapper.text()).not.toContain('42')
  internacionalizacion.global.locale.value = 'en-US'
  await nextTick()
  expect(wrapper.text()).toContain('Sales')
  await enrutador.push('/ventas')
  expect(wrapper.get('[aria-current]').text()).toBe('Sales')
})

it('conserva hasta ocho visitas válidas sin duplicados y permite limpiar', () => {
  const { recientes, limpiarHistorial } = useModulosRecientes()
  limpiarHistorial()
  for (const moduloId of ['panel', 'crm', 'ventas', 'inventario', 'compras', 'finanzas', 'facturacion', 'activos', 'proyectos', 'crm', 'pdf', 'autenticacion', undefined]) {
    registrarVisitaModulo({ meta: { moduloId }, query: { pagina: 2 } })
  }
  expect(recientes.value).toEqual(['crm', 'proyectos', 'activos', 'facturacion', 'finanzas', 'compras', 'inventario', 'ventas'])
  limpiarHistorial()
  expect(recientes.value).toEqual([])
})
