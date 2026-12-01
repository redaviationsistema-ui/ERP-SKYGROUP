import { filtroLineaNegocio } from './clasificacion-comercial.configuracion'

export const prospectosFiltros = Object.freeze([
  filtroLineaNegocio,
  { identificador: 'origenComercial', campo: 'origenComercial', tipo: 'texto', operador: 'igual' },
  { identificador: 'estado', campo: 'estado', tipo: 'texto', operador: 'igual' },
  { identificador: 'calificacionComercial', campo: 'calificacionComercial', tipo: 'texto', operador: 'igual' },
  { identificador: 'categoriaInteres', campo: 'categoriaInteres', tipo: 'texto', operador: 'igual' },
])
