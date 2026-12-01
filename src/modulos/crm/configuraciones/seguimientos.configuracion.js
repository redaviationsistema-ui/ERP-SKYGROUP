import { TransicionSeguimientoSchema } from '../contratos/seguimientos.contratos'

export const estadosSeguimiento = Object.freeze(['pendiente', 'programado', 'enCurso', 'completado', 'cancelado'].map((id) => ({ id, clave: `crm.seguimientos.estados.${id}` })))
export const tiposSeguimiento = Object.freeze(['llamada', 'correo', 'reunion', 'visita', 'mensaje', 'whatsapp', 'otro'].map((id) => ({ id, clave: `crm.seguimientos.tipos.${id}` })))
export const prioridadesSeguimiento = Object.freeze(['baja', 'normal', 'alta', 'urgente'].map((id) => ({ id, clave: `crm.seguimientos.prioridades.${id}` })))
export const resultadosSeguimiento = Object.freeze(['contactoEstablecido', 'requiereRespuesta', 'interesComercial', 'sinRespuesta', 'completado', 'otro'].map((id) => ({ id, clave: `crm.seguimientos.resultados.${id}` })))
export const transicionesSeguimiento = Object.freeze([
  ['completar', 'programado', 'completado'], ['completar', 'enCurso', 'completado'],
  ['reprogramar', 'pendiente', 'programado'], ['reprogramar', 'programado', 'programado'], ['reprogramar', 'enCurso', 'programado'],
  ['cancelar', 'pendiente', 'cancelado'], ['cancelar', 'programado', 'cancelado'], ['cancelar', 'enCurso', 'cancelado'],
  ['registrarResultado', 'completado', 'completado'],
].map(([operacion, origen, destino]) => TransicionSeguimientoSchema.parse({ operacion, origen, destino })))
export function transicionSeguimientoPermitida(operacion, estado) { return transicionesSeguimiento.find((item) => item.operacion === operacion && item.origen === estado) ?? null }
export function seguimientoVencido(seguimiento, ahora = Date.now()) { return ['pendiente', 'programado'].includes(seguimiento.estado) && Date.parse(seguimiento.fechaHoraProgramada) < ahora }
