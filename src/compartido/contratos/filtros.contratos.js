import { validarDecimalCanonico, validarFechaCalendario, validarHoraCivil } from './formularios.contratos'
import { esIdentificadorRecurso } from './recursos.contratos'
import { copiarValorConsulta, validarNombreConsulta } from './consultas.contratos'

const operadores = ['igual', 'diferente', 'contiene', 'comienzaCon', 'mayorQue', 'menorQue',
  'mayorOIgual', 'menorOIgual', 'entre', 'incluido', 'noIncluido', 'esNulo', 'noEsNulo']
const avales = {
  texto: (valor) => typeof valor === 'string',
  numero: Number.isFinite,
  moneda: validarDecimalCanonico,
  booleano: (valor) => typeof valor === 'boolean',
  fecha: validarFechaCalendario,
  hora: validarHoraCivil,
  seleccion: esIdentificadorRecurso,
  seleccionMultiple: (valor) => Array.isArray(valor) && valor.length > 0 && Array.from(valor).every(esIdentificadorRecurso),
  rangoNumerico: (valor) => rango(valor, Number.isFinite),
  rangoFechas: (valor) => rango(valor, validarFechaCalendario),
}

function rango(valor, validar) {
  return Array.isArray(valor) && valor.length === 2 && validar(valor[0]) && validar(valor[1]) && valor[0] <= valor[1]
}

export function validarValorFiltro(filtro, valor) {
  if (valor === undefined) return undefined
  if (valor === null && filtro.permitirNulo) return null
  if (valor === '' && filtro.permitirVacio && filtro.tipo === 'texto') return ''
  if (valor === '' || !avales[filtro.tipo](valor)) throw new TypeError('Valor de filtro inválido.')
  return copiarValorConsulta(valor)
}

export function crearDefinicionFiltro(configuracion) {
  const { identificador, campo, tipo, valorInicial, valor = valorInicial, permitirVacio = false, permitirNulo = false } = configuracion
  const operador = configuracion.operador ?? (tipo === 'seleccionMultiple' ? 'incluido' : tipo?.startsWith('rango') ? 'entre' : 'igual')
  const permitidos = configuracion.operadoresPermitidos ?? [operador]
  if (!Object.hasOwn(avales, tipo) || !Array.isArray(permitidos)
    || !permitidos.includes(operador) || !permitidos.every((opcion) => operadores.includes(opcion))) {
    throw new TypeError('Tipo u operador de filtro inválido.')
  }
  const definicion = {
    identificador: validarNombreConsulta(identificador), campo: validarNombreConsulta(campo),
    tipo, operador, permitirVacio, permitirNulo, operadoresPermitidos: [...permitidos],
  }
  const validado = validarValorFiltro(definicion, valor)
  return { ...definicion, valorInicial: validarValorFiltro(definicion, valorInicial), valor: validado, activo: configuracion.activo ?? tieneValorFiltro(operador, validado) }
}

export function tieneValorFiltro(operador, valor) {
  return valor !== undefined || ['esNulo', 'noEsNulo'].includes(operador)
}

export function validarOperadorFiltro(filtro, operador) {
  if (!filtro.operadoresPermitidos.includes(operador)) throw new TypeError('Operador de filtro no autorizado.')
  return operador
}
