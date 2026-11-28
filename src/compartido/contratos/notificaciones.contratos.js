import { SEVERIDADES_PRIMEVUE } from './componentes.contratos'

export const GRUPO_NOTIFICACIONES = 'erp'

export const VARIANTES_NOTIFICACIONES = Object.freeze({
  exito: { severidad: SEVERIDADES_PRIMEVUE.exito, icono: 'correcto', titulo: 'notificaciones.operacionCompletada' },
  informacion: { severidad: SEVERIDADES_PRIMEVUE.informacion, icono: 'informacion', titulo: 'notificaciones.informacion' },
  advertencia: { severidad: SEVERIDADES_PRIMEVUE.advertencia, icono: 'advertencia', titulo: 'notificaciones.advertencia' },
  peligro: { severidad: SEVERIDADES_PRIMEVUE.peligro, icono: 'error', titulo: 'notificaciones.error' },
  neutro: { severidad: SEVERIDADES_PRIMEVUE.neutro, icono: 'informacion', titulo: 'notificaciones.informacion' },
})
