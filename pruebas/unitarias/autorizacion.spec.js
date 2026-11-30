// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { setActivePinia } from 'pinia'
import { evaluarPermisos } from '@/compartido/utilidades/evaluarPermisos'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { usePermisos } from '@/compartido/composables/usePermisos'
import { useRoles } from '@/compartido/composables/useRoles'
import ControlPermiso from '@/compartido/componentes/seguridad/ControlPermiso.vue'
import VistaAccesoDenegado from '@/modulos/autenticacion/vistas/VistaAccesoDenegado.vue'
import { registrarGuardiaAutorizacion } from '@/rutas/guardias/autorizacion.guardia'
import { useAccionesRecurso } from '@/compartido/composables/useAccionesRecurso'
import { useAccionesMasivas } from '@/compartido/composables/useAccionesMasivas'
import { useModulos } from '@/compartido/composables/useModulos'
import { accionDisponible } from '@/compartido/contratos/acciones.contratos'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { establecerSesionSolicitud } from '@/servicios/api/gestor-solicitudes'

const componente = { template: '<div />' }
const { modulosPrueba } = vi.hoisted(() => ({ modulosPrueba: [
  { id: 'ventas', claveTitulo: 'modulos.ventas', grupo: 'comercial', estadoImplementacion: 'pendiente', requisitosAutorizacion: { permiso: 'ventas.consultar' } },
  { id: 'crm', claveTitulo: 'modulos.crm', grupo: 'comercial', estadoImplementacion: 'pendiente', requisitosAutorizacion: { permiso: 'crm.consultar' } },
] }))
vi.mock('@/modulos', () => ({
  obtenerModulos: () => modulosPrueba,
  obtenerModulosNavegables: () => modulosPrueba,
}))
let pinia

function iniciarSesion({ permisos = [], roles = [], contextoEmpresarial = null } = {}) {
  const almacen = useAlmacenSesion(pinia)
  almacen.$patch({
    usuario: { id: 'usuario-prueba', permisos, roles },
    sesion: { autenticada: true, contextoEmpresarial },
    estado: 'autenticada',
  })
  return almacen
}

describe('autorización empresarial', () => {
  afterEach(() => setActivePinia(undefined))

  it('evalúa coincidencias exactas y permisos individuales', () => {
    const contexto = { estaAutenticado: true, permisos: ['inventario.leer', 'ventas.consultar'], roles: [] }
    expect(evaluarPermisos({ permiso: 'inventario.leer' }, contexto).estado).toBe('autorizado')
    expect(evaluarPermisos({ permiso: 'inventario' }, contexto).estado).toBe('denegado')
    expect(evaluarPermisos({ permiso: '*' }, contexto).estado).toBe('denegado')
  })

  it('aplica todos o cualquiera y combina los grupos de roles y permisos', () => {
    const contexto = { estaAutenticado: true, permisos: ['inventario.leer'], roles: ['capturista'] }
    expect(evaluarPermisos({ permisos: ['inventario.leer', 'ventas.leer'] }, contexto).autorizado).toBe(false)
    expect(evaluarPermisos({ permisos: ['inventario.leer', 'ventas.leer'], modo: 'cualquiera' }, contexto).autorizado).toBe(true)
    expect(evaluarPermisos({ rol: 'capturista', permiso: 'inventario.leer' }, contexto).autorizado).toBe(true)
    expect(evaluarPermisos({ rol: 'admin', permiso: 'inventario.leer' }, contexto).autorizado).toBe(false)
  })

  it('deniega requisitos inválidos, comodines y permisos no confirmados', () => {
    const contexto = { estaAutenticado: true, permisos: ['*'], roles: ['administrador'] }
    expect(evaluarPermisos({ permiso: '' }, contexto).estado).toBe('denegado')
    expect(evaluarPermisos({ permiso: 'ventas.*' }, contexto).estado).toBe('denegado')
    expect(evaluarPermisos({ permiso: 'ventas.eliminar' }, contexto).estado).toBe('denegado')
    expect(evaluarPermisos({ permiso: 'ventas.leer' }, { estado: 'noVerificable' }).estado).toBe('noVerificable')
    expect(evaluarPermisos({ permiso: 'ventas.leer' }, { estado: 'noAutenticada' }).estado).toBe('denegado')
    expect(evaluarPermisos(null, { estaAutenticado: true }).estado).toBe('autorizado')
  })

  it('aísla requisitos empresariales al contexto confirmado', () => {
    const regla = { permiso: 'inventario.leer', alcanceEmpresarial: 'empresa', empresaId: 'empresa-1' }
    expect(evaluarPermisos(regla, { estaAutenticado: true, permisos: ['inventario.leer'] }).estado).toBe('noVerificable')
    expect(evaluarPermisos(regla, { estaAutenticado: true, permisos: ['inventario.leer'], contextoEmpresarial: { empresaId: 'empresa-2' } }).estado).toBe('denegado')
    expect(evaluarPermisos(regla, { estaAutenticado: true, permisos: ['inventario.leer'], contextoEmpresarial: { empresaId: 'empresa-1' } }).estado).toBe('autorizado')
  })

  it('expone composables reactivos sin derivar permisos de los roles', () => {
    pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    const almacen = iniciarSesion({ permisos: ['crm.consultar'], roles: ['administrador'] })
    const permisos = usePermisos()
    const roles = useRoles()
    expect(permisos.tienePermiso('crm.consultar')).toBe(true)
    expect(permisos.tienePermiso('ventas.eliminar')).toBe(false)
    expect(roles.tieneRol('administrador')).toBe(true)
    expect(permisos.tienePermiso('administrador')).toBe(false)
    almacen.limpiarSesionLocal()
    expect(permisos.permisosActuales.value).toEqual([])
    expect(roles.rolesActuales.value).toEqual([])
  })

  it('ControlPermiso oculta contenido y expone un slot alternativo cuando se deniega', () => {
    pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    iniciarSesion({ permisos: ['crm.consultar'] })
    const vista = mount({
      components: { ControlPermiso },
      template: '<ControlPermiso permiso="ventas.eliminar" mostrar-denegado><span>privado</span><template #alternativo><span>restringido</span></template></ControlPermiso>',
    }, { global: { plugins: [pinia] } })
    expect(vista.text()).toBe('restringido')
    vista.unmount()
  })

  it('filtra módulos denegados de navegación y búsqueda, y acciones con requisitos explícitos', () => {
    pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    iniciarSesion({ permisos: ['ventas.consultar'] })
    const internacionalizacion = createI18n({ legacy: false, locale: 'es-MX', messages: { 'es-MX': { modulos: { ventas: 'Ventas', crm: 'CRM', grupos: { comercial: 'Comercial' }, estadosImplementacion: { pendiente: 'Pendiente' } } } } })
    const vista = mount({
      setup() { return useModulos() },
      template: '<ul><li v-for="modulo in modulosNavegables" :key="modulo.id">{{ modulo.titulo }}</li></ul>',
    }, { global: { plugins: [pinia, internacionalizacion] } })
    expect(vista.text()).toContain('Ventas')
    expect(vista.text()).not.toContain('CRM')
    expect(accionDisponible({ id: 'eliminar', requisitosAutorizacion: { permiso: 'crm.eliminar' } }, {}, () => false)).toBe(false)
    vista.unmount()
  })

  it('muestra acceso denegado sin detalles internos y ofrece un destino autorizado', async () => {
    pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    iniciarSesion({ permisos: ['ventas.consultar'] })
    const internacionalizacion = createI18n({
      legacy: false,
      locale: 'es-MX',
      messages: { 'es-MX': { autorizacion: { accesoDenegado: {
        titulo: 'Acceso denegado',
        descripcion: 'Tu sesión no tiene acceso a esta opción.',
        estado: 'Acceso restringido',
        regresar: 'Continuar al inicio',
      } }, modulos: { ventas: 'Ventas', crm: 'CRM', grupos: { comercial: 'Comercial' }, estadosImplementacion: { pendiente: 'Pendiente' } } } },
    })
    const router = createRouter({ history: createMemoryHistory(), routes: [
      { path: '/acceso-denegado', name: 'acceso-denegado', component: VistaAccesoDenegado },
      { path: '/ventas', name: 'ventas', component: componente },
      { path: '/', name: 'inicio', component: componente },
    ] })
    await router.push({ name: 'acceso-denegado' })
    const vista = mount(VistaAccesoDenegado, { global: { plugins: [pinia, router, internacionalizacion] } })
    expect(vista.get('h1').text()).toBe('Acceso denegado')
    expect(vista.text()).not.toContain('ventas.consultar')
    expect(vista.get('a').attributes('href')).toBe('/ventas')
    vista.unmount()
  })

  it('conserva las restricciones de las rutas padre y redirige sin ciclos', async () => {
    pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    iniciarSesion({ permisos: ['padre.ver'] })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/privado', component: componente, meta: { requisitosAutorizacion: { permiso: 'padre.ver' } }, children: [
          { path: 'hijo', name: 'hijo', component: componente, meta: { requisitosAutorizacion: { permiso: 'hijo.ver' } } },
        ] },
        { path: '/acceso-denegado', name: 'acceso-denegado', component: componente },
      ],
    })
    const retirar = registrarGuardiaAutorizacion(router, pinia)
    await router.push({ name: 'hijo' })
    expect(router.currentRoute.value.name).toBe('acceso-denegado')
    await router.push({ name: 'acceso-denegado' })
    expect(router.currentRoute.value.name).toBe('acceso-denegado')
    retirar()
  })

  it('retira una ruta que exige empresa al invalidarse el contexto confirmado', async () => {
    pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    const almacen = iniciarSesion({ contextoEmpresarial: { empresaId: 'empresa-1', sucursalId: null } })
    establecerSesionSolicitud('usuario-prueba')
    expect(almacen.confirmarContextoEmpresarial({
      contexto: { empresaId: 'empresa-1', sucursalId: null },
      roles: [], permisos: [],
    })).toBe(true)
    const router = createRouter({ history: createMemoryHistory(), routes: [
      { path: '/privado', name: 'privado', component: componente, meta: { requiereEmpresa: true } },
      { path: '/seleccionar', name: 'autenticacion-seleccionar-empresa', component: componente },
      { path: '/denegado', name: 'acceso-denegado', component: componente },
    ] })
    const retirar = registrarGuardiaAutorizacion(router, pinia)
    await router.push({ name: 'privado' })
    expect(router.currentRoute.value.name).toBe('privado')
    almacen.limpiarContextoEmpresarial()
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('autenticacion-seleccionar-empresa')
    retirar()
  })

  it('revalida permisos al confirmar una acción CRUD y no envía la escritura revocada', async () => {
    pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    const almacen = iniciarSesion({ permisos: ['registro.eliminar'] })
    const eliminar = vi.fn(async () => ({ eliminado: true }))
    const acciones = useAccionesRecurso({ eliminar })
    acciones.solicitar({ id: 'eliminar', confirmar: true, requisitosAutorizacion: { permiso: 'registro.eliminar' } }, { id: 1 }, 1)
    almacen.usuario = { id: 'usuario-prueba', permisos: [], roles: [] }
    await acciones.confirmar()
    expect(acciones.confirmacionAbierta.value).toBe(false)
    expect(eliminar).not.toHaveBeenCalled()
  })

  it('no inicia operaciones masivas cuando no puede confirmar su requisito', async () => {
    pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    iniciarSesion({ permisos: [] })
    const operacionMasiva = vi.fn()
    const acciones = useAccionesMasivas({ operacionMasiva })
    const resultado = await acciones.ejecutar([1, 2], { id: 'archivar', requisitosAutorizacion: { permiso: 'registros.archivar' } })
    expect(operacionMasiva).not.toHaveBeenCalled()
    expect(resultado.noEjecutados).toHaveLength(2)
  })
})
