import { moduloPanel } from './modulo'
import { crearRutaModulo } from '@/rutas/crearRutaModulo'

export const rutaPanel = {
  ...crearRutaModulo(moduloPanel),
  component: () => import('./vistas/VistaPanel.vue'),
}
