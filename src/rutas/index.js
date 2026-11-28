import { createRouter, createWebHistory } from 'vue-router'
import { actualizarTituloDocumento } from './titulos'
import { registrarVisitaModulo } from '@/compartido/composables/useModulosRecientes'
import { rutasModulos } from './modulos'

const rutaAutenticacion = rutasModulos.find(({ name }) => name === 'autenticacion')

export const rutas = [
  {
    path: '/',
    component: () => import('@/layouts/LayoutEmpresarial.vue'),
    children: [
      {
        path: '',
        name: 'inicio',
        component: () => import('@/vistas/VistaInicio.vue'),
        meta: { claveTitulo: 'navegacion.inicio', requiereAutenticacion: false },
      },
      ...rutasModulos.filter((ruta) => ruta !== rutaAutenticacion),
    ],
  },
  {
    path: rutaAutenticacion.path,
    component: () => import('@/layouts/LayoutAutenticacion.vue'),
    children: [{ ...rutaAutenticacion, path: '' }],
  },
  {
    path: '/:rutaNoEncontrada(.*)*',
    component: () => import('@/layouts/LayoutPublico.vue'),
    children: [
      {
        path: '',
        name: 'pagina-no-encontrada',
        component: () => import('@/vistas/errores/VistaNoEncontrada.vue'),
        meta: { claveTitulo: 'errores.paginaNoEncontrada.titulo', requiereAutenticacion: false },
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
