import { TransicionLlamadaSchema } from '../contratos/llamadas.contratos'

export const estadosLlamadaDemostracion = Object.freeze([
  { id: 'programada', clave: 'crm.llamadas.estados.programada' },
  { id: 'enCurso', clave: 'crm.llamadas.estados.enCurso' },
  { id: 'completada', clave: 'crm.llamadas.estados.completada' },
  { id: 'cancelada', clave: 'crm.llamadas.estados.cancelada' },
  { id: 'sinRespuesta', clave: 'crm.llamadas.estados.sinRespuesta' },
])

export const resultadosLlamadaDemostracion = Object.freeze([
  'contactoEstablecido', 'informacionSolicitada', 'interesComercial', 'sinRespuesta', 'solicitudCotizacion', 'requiereSeguimiento',
].map((id) => Object.freeze({ id, clave: `crm.llamadas.resultados.${id}` })))

export const transicionesLlamadaDemostracion = Object.freeze([
  { operacion: 'iniciar', origen: 'programada', destino: 'enCurso' },
  { operacion: 'cancelar', origen: 'programada', destino: 'cancelada' },
  { operacion: 'cancelar', origen: 'enCurso', destino: 'cancelada' },
  { operacion: 'finalizar', origen: 'enCurso', destino: 'completada' },
  { operacion: 'registrarResultado', origen: 'completada', destino: 'completada' },
].map((transicion) => TransicionLlamadaSchema.parse(transicion)))

export const filtrosLlamadas = Object.freeze([
  { identificador: 'direccion', campo: 'direccion', tipo: 'texto', operador: 'igual' },
  { identificador: 'estado', campo: 'estado', tipo: 'texto', operador: 'igual' },
  { identificador: 'resultado', campo: 'resultado', tipo: 'texto', operador: 'igual' },
  { identificador: 'empresa', campo: 'empresa', tipo: 'texto', operador: 'igual' },
  { identificador: 'cliente', campo: 'cliente', tipo: 'texto', operador: 'igual' },
  { identificador: 'fechaHoraProgramada', campo: 'fechaHoraProgramada', tipo: 'texto', operador: 'igual' },
])

export function transicionLlamadaPermitida(operacion, estado) {
  return transicionesLlamadaDemostracion.find((transicion) => transicion.operacion === operacion && transicion.origen === estado) ?? null
}

export const PERMISOS_LLAMADAS_COTIZACION = Object.freeze({
  consultar: 'crm.cotizaciones.llamadas.consultar',
  consultarTodas: 'crm.cotizaciones.llamadas.consultar-todas',
  vincular: 'crm.cotizaciones.llamadas.vincular',
})

export const filtrosLlamadasCotizacion = Object.freeze([
  { identificador: 'cotizacion', campo: 'cotizacion.folio', tipo: 'texto', operador: 'igual' },
  { identificador: 'ejecutivo', campo: 'ejecutivoHistorico', tipo: 'seleccion', operador: 'igual' },
])
