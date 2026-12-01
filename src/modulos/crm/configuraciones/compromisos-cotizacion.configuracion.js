export const PERMISOS_COMPROMISOS_COTIZACION = Object.freeze(Object.fromEntries(
  ['seguimientos', 'tareas', 'actividades'].map((recurso) => [recurso, Object.freeze({
    consultar: `crm.cotizaciones.${recurso}.consultar`,
    gestionar: `crm.cotizaciones.${recurso}.gestionar`,
  })]),
))
export const PERMISO_TODOS_COMPROMISOS = 'crm.cotizaciones.compromisos.consultar-todos'
