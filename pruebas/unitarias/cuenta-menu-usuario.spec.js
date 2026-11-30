// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createMemoryHistory, createRouter } from 'vue-router'
import { setActivePinia } from 'pinia'
import PrimeVue from 'primevue/config'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import mensajesEspanol from '@/idiomas/es-MX.json'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { establecerSesionSolicitud } from '@/servicios/api/gestor-solicitudes'
import VistaMiCuenta from '@/modulos/autenticacion/vistas/VistaMiCuenta.vue'
import MenuUsuario from '@/layouts/componentes/barra-superior/MenuUsuario.vue'
import MenuAcciones from '@/compartido/componentes/interacciones/MenuAcciones.vue'

const { servicioAutenticacion } = vi.hoisted(() => ({ servicioAutenticacion: {} }))
vi.mock('@/modulos/autenticacion/servicios/autenticacion.servicio', () => ({
  crearServicioAutenticacion: () => servicioAutenticacion,
}))

function crearContexto(pinia) {
  const almacen = useAlmacenSesion(pinia)
  almacen.$patch({
    usuario: {
      id: 'usuario-1', nombre: 'María López', correo: 'maria@example.test',
      roles: ['capturista'], permisos: [],
      empresasAutorizadas: [{ id: 'empresa-1', nombre: 'Grupo Empresarial' }],
      sucursalesAutorizadas: [{ id: 'sucursal-1', empresaId: 'empresa-1', nombre: 'Matriz' }],
    },
    sesion: {
      autenticada: true,
      expiraEn: '2027-01-01T00:00:00Z',
      contextoEmpresarial: { empresaId: 'empresa-1', sucursalId: 'sucursal-1', moneda: 'MXN', zonaHoraria: 'America/Mexico_City' },
    },
    estado: 'autenticada',
  })
  establecerSesionSolicitud('usuario-1')
  expect(almacen.confirmarContextoEmpresarial({
    contexto: { empresaId: 'empresa-1', sucursalId: 'sucursal-1', moneda: 'MXN', zonaHoraria: 'America/Mexico_City' },
    roles: ['capturista'], permisos: [],
  })).toBe(true)
}

function crearPlugins(pinia) {
  const internacionalizacion = createI18n({ legacy: false, locale: 'es-MX', messages: { 'es-MX': mensajesEspanol } })
  const enrutador = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/', name: 'inicio', component: { template: '<div />' } },
    { path: '/mi-cuenta', name: 'mi-cuenta', component: { template: '<div />' } },
    { path: '/autenticacion/seleccionar-empresa', name: 'autenticacion-seleccionar-empresa', component: { template: '<div />' } },
    { path: '/autenticacion/iniciar-sesion', name: 'autenticacion-iniciar-sesion', component: { template: '<div />' } },
  ] })
  return { internacionalizacion, enrutador, global: { plugins: [pinia, internacionalizacion, PrimeVue, enrutador] } }
}

describe('cuenta de usuario e integración de la barra superior', () => {
  afterEach(() => {
    setActivePinia(undefined)
    document.body.innerHTML = ''
    vi.clearAllMocks()
  })

  it('muestra solo identidad, roles, contexto y preferencias confirmados', () => {
    const pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    crearContexto(pinia)
    const { global } = crearPlugins(pinia)
    const vista = mount(VistaMiCuenta, { global })
    expect(vista.text()).toContain('María López')
    expect(vista.text()).toContain('maria@example.test')
    expect(vista.text()).toContain('capturista')
    expect(vista.text()).toContain('Grupo Empresarial')
    expect(vista.text()).toContain('Matriz')
    expect(vista.text()).toContain('MXN')
    expect(vista.text()).not.toMatch(/token|credencial/i)
    vista.unmount()
  })

  it('representa identidad y correo y permite navegar a Mi cuenta desde el menú', async () => {
    const pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    crearContexto(pinia)
    const { global, enrutador } = crearPlugins(pinia)
    await enrutador.push({ name: 'inicio' })
    const menu = mount(MenuUsuario, { global, attachTo: document.body })
    expect(menu.text()).toContain('María López')
    expect(menu.text()).toContain('maria@example.test')
    menu.findComponent(MenuAcciones).vm.$emit('seleccionar', 'cuenta')
    await flushPromises()
    expect(enrutador.currentRoute.value.name).toBe('mi-cuenta')
    menu.unmount()
  })
})
