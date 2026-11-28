function esObjeto(valor) {
  return valor !== null && typeof valor === 'object' && !Array.isArray(valor)
}

function numeroPositivo(valor) {
  const numero = Number(valor)
  return Number.isInteger(numero) && numero > 0 ? numero : undefined
}

function numeroNoNegativo(valor) {
  const numero = Number(valor)
  return Number.isInteger(numero) && numero >= 0 ? numero : undefined
}

/** Interpreta paginación Laravel, API Resources, respuestas simples o cursores sin inventar totales. */
export function interpretarPaginacion(respuesta) {
  const cuerpo = esObjeto(respuesta?.data) ? respuesta.data : respuesta
  const metadatos = esObjeto(cuerpo?.meta) ? cuerpo.meta : cuerpo
  const registros = Array.isArray(cuerpo?.data)
    ? cuerpo.data
    : Array.isArray(cuerpo?.registros)
      ? cuerpo.registros
      : []
  const enlaces = esObjeto(cuerpo?.links)
    ? cuerpo.links
    : esObjeto(metadatos?.links)
      ? metadatos.links
      : undefined
  const esCursor = esObjeto(metadatos) && [
    'next_cursor', 'prev_cursor', 'nextCursor', 'previousCursor',
  ].some((clave) => Object.hasOwn(metadatos, clave))
  const total = numeroNoNegativo(metadatos?.total)
  const ultimaPagina = numeroPositivo(metadatos?.last_page ?? metadatos?.lastPage)
  const paginaActual = numeroPositivo(metadatos?.current_page ?? metadatos?.currentPage)
  const porPagina = numeroPositivo(metadatos?.per_page ?? metadatos?.perPage)
  const completa = total !== undefined && ultimaPagina !== undefined
  const simple = !esCursor && (Boolean(enlaces?.next || enlaces?.prev || cuerpo?.next_page_url || cuerpo?.prev_page_url)
    || (paginaActual !== undefined && porPagina !== undefined && !completa))

  return Object.freeze({
    tipo: esCursor ? 'cursor' : completa ? 'completa' : simple ? 'simple' : 'sin-paginacion',
    paginaActual,
    porPagina,
    total: completa ? total : undefined,
    ultimaPagina: completa ? ultimaPagina : undefined,
    desde: numeroNoNegativo(metadatos?.from),
    hasta: numeroNoNegativo(metadatos?.to),
    registros,
    enlaces,
  })
}
