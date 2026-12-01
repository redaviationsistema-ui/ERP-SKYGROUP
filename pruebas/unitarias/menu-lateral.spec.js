// @vitest-environment jsdom
import { expect, it } from 'vitest'
import { nextTick } from 'vue'
import NavegacionModulos from '@/compartido/componentes/navegacion/NavegacionModulos.vue'
import { GRUPOS_MODULOS } from '@/compartido/contratos/modulos.contratos'
import { obtenerModulosNavegables } from '@/modulos'
import { rutasModulos } from '@/rutas/modulos'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { crearRouterPrueba } from '../utilidades/crearRouterPrueba'
import { montarComponente } from '../utilidades/montarComponente'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'

const vista = { template: '<div />' }

async function montarNavegacion(ubicacion) {
  const rutas = rutasModulos.map((ruta) => ({ ...ruta, component: vista }))
  rutas.find(({ name }) => name === 'ventas').children = [{ path: 'detalle', name: 'detalle-ventas', component: vista }]
  rutas.push({ path: '/ventas-adicionales', component: vista })
  const enrutador = await crearRouterPrueba({ rutas, ubicacion })
  const pinia = crearPiniaPrueba()
  useAlmacenSesion(pinia).$patch({
    usuario: { id: 'usuario-menu-prueba', permisos: ['crm.consultar'], roles: [] },
    sesion: { autenticada: true, contextoEmpresarial: { empresaId: 'empresa-menu-prueba', sucursalId: 'sucursal-menu-prueba' } },
    estado: 'autenticada',
  })
  const internacionalizacion = crearI18nPrueba()
  const montaje = await montarComponente(NavegacionModulos, { pinia, enrutador, internacionalizacion, attachTo: document.body })
  return { ...montaje, enrutador, internacionalizacion }
}

it('respeta los grupos y el orden del registro sin incluir rutas transversales ni autenticación', async () => {
  const { wrapper, internacionalizacion } = await montarNavegacion('/panel')
  const modulos = obtenerModulosNavegables()
  const grupos = wrapper.findAll('[data-grupo-menu]')
  expect(grupos.map((grupo) => grupo.attributes('data-grupo-menu'))).toEqual(GRUPOS_MODULOS)
  expect(wrapper.findAll('a')).toHaveLength(15)
  for (const grupo of grupos) {
    const enlaces = grupo.findAll('a')
    const esperados = modulos.filter(({ grupo: id }) => id === grupo.attributes('data-grupo-menu'))
    expect(enlaces.map((enlace) => enlace.attributes('href'))).toEqual(esperados.map(({ rutaBase }) => rutaBase))
  }
  expect(wrapper.find('a[href="/autenticacion"]').exists()).toBe(false)
  expect(wrapper.find('a[href="/pdf"]').exists()).toBe(false)
  expect(wrapper.get('a[href="/ventas"]').text()).toContain('Pendiente')
  internacionalizacion.global.locale.value = 'en-US'
  await nextTick()
  expect(wrapper.get('a[href="/ventas"]').text()).toContain('Sales')
  expect(wrapper.get('a[href="/ventas"]').text()).toContain('Pending')
})

it('marca una ruta descendiente real y evita marcar coincidencias por prefijo', async () => {
  const { wrapper, enrutador } = await montarNavegacion('/ventas/detalle')
  const enlace = wrapper.get('a[href="/ventas"]')
  expect(enlace.attributes('aria-current')).toBe('location')
  expect(wrapper.get('[data-grupo-menu=comercial]').classes()).toContain('grupo-menu--activo')
  await enrutador.push('/ventas-adicionales')
  expect(enlace.attributes('aria-current')).toBeUndefined()
  await enrutador.push('/ventas')
  expect(enlace.attributes('aria-current')).toBe('page')
})

it('pliega grupos, los reabre al activarse y conserva los enlaces en modo compacto', async () => {
  const { wrapper, enrutador } = await montarNavegacion('/panel')
  const grupo = wrapper.get('[data-grupo-menu=comercial]')
  const boton = grupo.get('button')
  await boton.trigger('click')
  expect(boton.attributes('aria-expanded')).toBe('false')
  expect(grupo.get('.erp-acordeon').attributes('aria-hidden')).toBe('true')
  expect(grupo.get('.erp-acordeon').attributes('inert')).toBeDefined()
  await wrapper.setProps({ compacta: true })
  expect(grupo.find('button').exists()).toBe(false)
  expect(grupo.get('.erp-acordeon').attributes('aria-hidden')).toBe('false')
  expect(grupo.get('.erp-acordeon').attributes('inert')).toBeUndefined()
  expect(grupo.get('a[href="/ventas"]').attributes('title')).toBe('Ventas')
  await wrapper.setProps({ compacta: false })
  expect(grupo.get('button').attributes('aria-expanded')).toBe('false')
  await enrutador.push('/ventas')
  expect(grupo.get('button').attributes('aria-expanded')).toBe('true')
})
