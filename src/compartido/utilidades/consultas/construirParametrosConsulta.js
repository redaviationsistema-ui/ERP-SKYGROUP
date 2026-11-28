import { copiarValorConsulta, validarNombreConsulta } from '../../contratos/consultas.contratos'

function serializarPorDefecto({ filtros, busqueda, ordenamiento, paginacion, adicionales }) {
  const parametros = { ...adicionales }
  if (paginacion?.modo !== 'sin-paginacion' && paginacion) {
    parametros.per_page = paginacion.porPagina
    if (paginacion.modo === 'cursor') parametros.cursor = paginacion.cursor
    else parametros.page = paginacion.pagina
  }
  if (busqueda) parametros.search = busqueda
  if (ordenamiento.length) parametros.sort = ordenamiento.map(({ campo, direccion }) => (direccion === 'desc' ? '-' : '') + campo).join(',')
  if (filtros.length) {
    const campos = new Set()
    parametros.filter = Object.fromEntries(filtros.map(({ campo, operador, valor }) => {
      if (campos.has(campo) || !['igual', 'incluido'].includes(operador) || valor === null) {
        throw new TypeError('La combinación de filtros requiere un serializador explícito.')
      }
      campos.add(campo)
      return [campo, valor]
    }))
  }
  return parametros
}

export function construirParametrosConsulta({
  filtros = [], busqueda = '', ordenamiento = [], paginacion, adicionales = {},
} = {}, { serializarParametros = serializarPorDefecto, adicionalesPermitidos = [] } = {}) {
  const permitidos = new Set(adicionalesPermitidos.map(validarNombreConsulta))
  for (const clave of Object.keys(adicionales)) {
    if (!permitidos.has(validarNombreConsulta(clave))) throw new TypeError('Parámetro adicional no autorizado.')
  }
  const activos = filtros.filter(({ activo }) => activo).map((filtro) => {
    validarNombreConsulta(filtro.campo)
    return copiarValorConsulta(filtro)
  })
  for (const { campo } of ordenamiento) validarNombreConsulta(campo)
  const parametros = serializarParametros(copiarValorConsulta({
    filtros: activos, busqueda, ordenamiento, paginacion, adicionales,
  }))
  if (parametros === null || typeof parametros !== 'object' || Array.isArray(parametros)
    || ![Object.prototype, null].includes(Object.getPrototypeOf(parametros))) {
    throw new TypeError('El serializador debe devolver un objeto de parámetros.')
  }
  return copiarValorConsulta(parametros)
}
