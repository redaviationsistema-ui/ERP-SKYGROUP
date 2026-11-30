import { createApp } from 'vue'
import App from './App.vue'
import { inicializarAplicacion } from '@/aplicacion/inicializacion'
import './recursos/estilos/principal.css'

const aplicacion = createApp(App)
await inicializarAplicacion(aplicacion)
aplicacion.mount('#app')
