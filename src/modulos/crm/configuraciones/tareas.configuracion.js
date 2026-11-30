import { TransicionTareaSchema } from '../contratos/tareas.contratos'

export const estadosTarea = Object.freeze(['pendiente', 'enProceso', 'completada', 'cancelada'].map((id) => ({ id, clave: `crm.tareas.estados.${id}` })))
export const tiposTarea = Object.freeze(['llamada', 'correo', 'reunion', 'visita', 'revision', 'documentacion', 'otro'].map((id) => ({ id, clave: `crm.tareas.tipos.${id}` })))
export const prioridadesTarea = Object.freeze(['baja', 'normal', 'alta', 'urgente'].map((id) => ({ id, clave: `crm.tareas.prioridades.${id}` })))
export const resultadosTarea = Object.freeze(['completada', 'sinRespuesta', 'requiereSeguimiento', 'noProcede', 'otro'].map((id) => ({ id, clave: `crm.tareas.resultados.${id}` })))
export const transicionesTarea = Object.freeze([
  ['iniciar', 'pendiente', 'enProceso'], ['completar', 'enProceso', 'completada'], ['completar', 'pendiente', 'completada'],
  ['cancelar', 'pendiente', 'cancelada'], ['cancelar', 'enProceso', 'cancelada'], ['reabrir', 'completada', 'pendiente'],
].map(([operacion, origen, destino]) => TransicionTareaSchema.parse({ operacion, origen, destino })))
export function transicionTareaPermitida(operacion, estado) { return transicionesTarea.find((item) => item.operacion === operacion && item.origen === estado) ?? null }
export function tareaVencida(tarea, ahora = Date.now()) { return ['pendiente', 'enProceso'].includes(tarea.estado) && tarea.venceEn && Date.parse(tarea.venceEn) < ahora }
