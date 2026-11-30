import { createRouter, createWebHistory } from 'vue-router'
import { actualizarTituloDocumento } from './titulos'
import { registrarVisitaModulo } from '@/compartido/composables/useModulosRecientes'
import { rutasModulos } from './modulos'

const rutaAutenticacion = rutasModulos.find(({ name }) => name === 'autenticacion')

export const rutas = [
  {
    path: '/',
    component: () => import('@/layouts/LayoutEmpresarial.vue'),
    meta: { zonaEmpresarial: true, clasificacionAcceso: 'privada', requiereAutenticacion: true },
    children: [
      {
        path: '',
        name: 'inicio',
        component: () => import('@/vistas/VistaInicio.vue'),
        meta: { claveTitulo: 'navegacion.inicio', requiereAutenticacion: true, clasificacionAcceso: 'privada' },
      },
      {
        path: 'mi-cuenta',
        name: 'mi-cuenta',
        component: () => import('@/modulos/autenticacion/vistas/VistaMiCuenta.vue'),
        meta: {
          moduloId: 'autenticacion',
          claveTitulo: 'navegacion.miCuenta',
          requiereAutenticacion: true,
          clasificacionAcceso: 'privada',
          requiereEmpresa: false,
          alcanceEmpresarial: 'global',
        },
      },
      ...rutasModulos.filter((ruta) => ruta !== rutaAutenticacion),
    ],
  },
  {
    path: rutaAutenticacion.path,
    component: () => import('@/layouts/LayoutAutenticacion.vue'),
    children: [
      {
        path: '',
        name: 'autenticacion',
        redirect: { name: 'autenticacion-iniciar-sesion' },
        meta: rutaAutenticacion.meta,
      },
      {
        path: 'iniciar-sesion',
        name: 'autenticacion-iniciar-sesion',
        component: () => import('@/modulos/autenticacion/vistas/VistaInicioSesion.vue'),
        meta: {
          moduloId: 'autenticacion',
          claveTitulo: 'autenticacion.iniciarSesion',
          requiereAutenticacion: false,
          clasificacionAcceso: 'publica',
          requiereEmpresa: false,
          alcanceEmpresarial: 'global',
        },
      },
      {
        path: 'recuperar-contrasena',
        name: 'autenticacion-recuperar-contrasena',
        component: () => import('@/modulos/autenticacion/vistas/VistaRecuperarContrasena.vue'),
        meta: {
          moduloId: 'autenticacion',
          claveTitulo: 'autenticacion.recuperarContrasena',
          requiereAutenticacion: false,
          clasificacionAcceso: 'publica',
          requiereEmpresa: false,
          alcanceEmpresarial: 'global',
        },
      },
      {
        path: 'restablecer-contrasena',
        name: 'autenticacion-restablecer-contrasena',
        component: () => import('@/modulos/autenticacion/vistas/VistaRestablecerContrasena.vue'),
        meta: {
          moduloId: 'autenticacion',
          claveTitulo: 'autenticacion.restablecerContrasena',
          requiereAutenticacion: false,
          clasificacionAcceso: 'publica',
          requiereEmpresa: false,
          alcanceEmpresarial: 'global',
        },
      },
      {
        path: 'seleccionar-empresa',
        name: 'autenticacion-seleccionar-empresa',
        component: () => import('@/modulos/autenticacion/vistas/VistaSeleccionEmpresa.vue'),
        meta: {
          moduloId: 'autenticacion',
          claveTitulo: 'contexto.titulo',
          requiereAutenticacion: true,
          clasificacionAcceso: 'privada',
          requiereEmpresa: false,
          alcanceEmpresarial: 'global',
        },
      },
      {
        path: 'sesion-no-disponible',
        name: 'autenticacion-sesion-no-disponible',
        component: () => import('@/modulos/autenticacion/vistas/VistaSesionNoDisponible.vue'),
        meta: {
          moduloId: 'autenticacion',
          claveTitulo: 'autenticacion.sesionNoVerificable',
          requiereAutenticacion: false,
          clasificacionAcceso: 'publica',
          requiereEmpresa: false,
          alcanceEmpresarial: 'global',
        },
      },
    ],
  },
  {
    path: '/acceso-denegado',
    component: () => import('@/layouts/LayoutPublico.vue'),
    children: [{
      path: '',
      name: 'acceso-denegado',
      component: () => import('@/modulos/autenticacion/vistas/VistaAccesoDenegado.vue'),
      meta: {
        moduloId: 'autenticacion',
        claveTitulo: 'autorizacion.accesoDenegado.titulo',
        requiereAutenticacion: true,
        clasificacionAcceso: 'privada',
        requiereEmpresa: false,
        alcanceEmpresarial: 'global',
      },
    }],
  },
  {
    path: '/:rutaNoEncontrada(.*)*',
    component: () => import('@/layouts/LayoutPublico.vue'),
    children: [
      {
        path: '',
        name: 'pagina-no-encontrada',
        component: () => import('@/vistas/errores/VistaNoEncontrada.vue'),
        meta: { claveTitulo: 'errores.paginaNoEncontrada.titulo', requiereAutenticacion: false, clasificacionAcceso: 'publica' },
      },
    ],
  },
]

const enrutador = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: rutas,
  scrollBehavior: () => ({ top: 0 }),
})

enrutador.afterEach((ruta, origen, fallo) => {
  if (fallo) return
  actualizarTituloDocumento(ruta)
  registrarVisitaModulo(ruta)
})

export default enrutador
