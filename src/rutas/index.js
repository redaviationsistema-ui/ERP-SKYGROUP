import { createRouter, createWebHistory } from 'vue-router'
import { actualizarTituloDocumento } from './titulos'
import { rutasModulos } from './modulos'

export const rutas = [
  {
    path: '/',
    name: 'inicio',
    component: () => import('@/vistas/VistaInicio.vue'),
    meta: { claveTitulo: 'navegacion.inicio', requiereAutenticacion: false },
  },
  ...rutasModulos,
  {
    path: '/:rutaNoEncontrada(.*)*',
    name: 'pagina-no-encontrada',
    component: () => import('@/vistas/errores/VistaNoEncontrada.vue'),
    meta: { claveTitulo: 'errores.paginaNoEncontrada.titulo', requiereAutenticacion: false },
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
})

export default enrutador
