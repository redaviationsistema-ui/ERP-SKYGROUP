import { createApp, defineComponent, h, watchEffect } from 'vue'
import { createPinia } from 'pinia'
import { createRouter, createWebHashHistory, RouterLink, RouterView } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAlmacenPreferencias } from '@/almacenes/preferencias.almacen'
import { registrarPrimeVue } from '@/aplicacion/complementos/primevue'
import { internacionalizacion } from '@/idiomas'
import SelectorIdioma from '@/compartido/componentes/navegacion/SelectorIdioma.vue'
import NotificacionesBase from '@/compartido/componentes/notificaciones/NotificacionesBase.vue'
import { aplicarTema, resolverTema } from '@/compartido/utilidades/temas'
import { aplicarDensidad } from '@/compartido/utilidades/densidades'
import '@/recursos/estilos/principal.css'

const listado = defineComponent({
  setup: () => () => h('section', [
    h('h1', 'Listado de prueba'),
    h(RouterLink, { to: { name: 'crear' } }, () => 'Abrir creación'),
    h(RouterLink, { to: { name: 'editar', params: { id: 0 } } }, () => 'Editar registro 0'),
  ]),
})
const detalle = defineComponent({
  props: { id: String },
  setup: (propiedades) => () => h('h1', `Detalle del registro ${propiedades.id}`),
})
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: { name: 'listado' } },
    { path: '/listado', name: 'listado', component: listado },
    { path: '/crear/:despues?', name: 'crear', component: () => import('./VistaCreacionPrueba.vue') },
    { path: '/editar/:id?', name: 'editar', component: () => import('./VistaEdicionPrueba.vue') },
    { path: '/detalle/:id', name: 'detalle', component: detalle, props: true },
    { path: '/bloqueado/:id', name: 'detalle-bloqueado', component: detalle, beforeEnter: () => false },
  ],
})
const raiz = defineComponent({
  setup() {
    const preferencias = useAlmacenPreferencias()
    const { locale, t } = useI18n()
    watchEffect(() => {
      locale.value = preferencias.idioma
      document.documentElement.lang = preferencias.idioma
      aplicarTema(resolverTema(preferencias.tema))
      aplicarDensidad(preferencias.densidad)
    })
    return () => [
      h('nav', { style: { display: 'flex', gap: '1rem', flexWrap: 'wrap' } }, [
        h(RouterLink, { to: { name: 'listado' } }, () => 'Ir al listado por el menú'),
        h('button', { type: 'button', onClick: () => preferencias.cambiarTema('oscuro') }, t('preferencias.oscuro')),
        h(SelectorIdioma),
      ]),
      h('main', { style: { padding: 'var(--erp-padding-contenedor)' } }, [h(RouterView)]),
      h(NotificacionesBase),
    ]
  },
})
const app = createApp(raiz)
app.use(createPinia()).use(internacionalizacion).use(router)
registrarPrimeVue(app)
app.mount('#app')
