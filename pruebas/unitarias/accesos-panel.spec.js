// @vitest-environment jsdom
import { defineComponent } from 'vue'
import { setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, describe, expect, it } from 'vitest'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { montarComponente } from '../utilidades/montarComponente'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { useAccesosPanel } from '@/modulos/panel/composables/useAccesosPanel'

let pinia
let router

async function prepararAccesos() {
  pinia = crearPiniaPrueba()
  setActivePinia(pinia)
  useAlmacenSesion(pinia).$patch({
    usuario: { id: 'usuario-accesos', permisos: ['ventas.consultar'], roles: [] },
    sesion: { autenticada: true, contextoEmpresarial: { empresaId: 'empresa-accesos', sucursalId: 'sucursal-accesos' } },
    estado: 'autenticada',
  })
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/crm', name: 'crm', component: { template: '<div />' }, meta: { requiereAutenticacion: true, requiereEmpresa: true, requisitosAutorizacion: { permiso: 'crm.consultar' } } },
      { path: '/ventas', name: 'ventas', component: { template: '<div />' }, meta: { requiereAutenticacion: true, requiereEmpresa: true, requisitosAutorizacion: { permiso: 'ventas.consultar' } } },
      { path: '/externa', name: 'destino-externo', component: { template: '<div />' } },
    ],
  })
  await router.push('/ventas')
  await router.isReady()
  let resultado
  const consumidor = defineComponent({ setup() { resultado = useAccesosPanel(); return () => null } })
  await montarComponente(consumidor, { pinia, enrutador: router, internacionalizacion: crearI18nPrueba() })
  return () => resultado
}

afterEach(() => {
  setActivePinia(undefined)
  pinia = null
  router = null
})

describe('accesos rápidos del panel', () => {
  it('reutiliza el registro, limita accesos a rutas existentes y muestra estado del módulo', async () => {
    const obtener = await prepararAccesos()
    const accesos = obtener().accesos.value
    expect(accesos.map(({ moduloId }) => moduloId)).toEqual(['ventas'])
    expect(accesos[0].modulo.tituloEstado).toBeTruthy()
    expect(obtener().estado.value).toBe('disponible')
    expect(obtener().puedeNavegar(accesos[0].identificador)).toBe(true)
  })

  it('revalida permisos al ejecutar navegación y rechaza destinos y operaciones pendientes', async () => {
    const obtener = await prepararAccesos()
    const sesion = useAlmacenSesion(pinia)
    await obtener().navegar('modulo-ventas')
    expect(router.currentRoute.value.name).toBe('ventas')
    sesion.usuario = { ...sesion.usuario, permisos: [] }
    expect(obtener().puedeNavegar('modulo-ventas')).toBe(false)
    expect(await obtener().navegar('nuevo-cliente')).toBe(false)
    expect(router.currentRoute.value.name).toBe('ventas')
  })
})
