import { computed, readonly, shallowRef } from 'vue'
import { interpretarPaginacion } from '../contratos/paginacion.contratos'
import { TAMANOS_PAGINA, validarEnteroPositivo } from '../contratos/consultas.contratos'

export function usePaginacion({ porPagina = 25, tamanosPermitidos = TAMANOS_PAGINA, modo = 'automatica' } = {}) {
  if (!['automatica', 'completa', 'simple', 'cursor', 'sin-paginacion'].includes(modo)) throw new TypeError('Modo de paginación inválido.')
  const tamanos = new Set(tamanosPermitidos.map(validarEnteroPositivo))
  const opcionesTamano = Object.freeze([...tamanos])
  function validarTamano(valor) {
    if (!tamanos.has(valor)) throw new RangeError('Tamaño de página no autorizado.')
    return valor
  }

  const inicial = { pagina: 1, porPagina: validarTamano(porPagina), cursor: undefined, modo }
  const navegacion = shallowRef(inicial)
  const respuesta = shallowRef(null)
  let navegacionConfirmada
  const tipo = computed(() => modo === 'automatica' ? respuesta.value?.tipo ?? navegacion.value.modo : modo)
  const paginaActual = computed(() => {
    if (tipo.value === 'cursor' || tipo.value === 'sin-paginacion') return undefined
    return navegacionConfirmada === navegacion.value ? respuesta.value?.paginaActual ?? navegacion.value.pagina : navegacion.value.pagina
  })
  const cursorActual = computed(() => navegacionConfirmada === navegacion.value
    ? respuesta.value?.cursorActual ?? navegacion.value.cursor : navegacion.value.cursor)
  const ultimaPagina = computed(() => tipo.value === 'cursor' ? undefined : respuesta.value?.ultimaPagina)
  const tieneAnterior = computed(() => {
    if (tipo.value === 'cursor') return Boolean(respuesta.value?.cursorAnterior)
    if (tipo.value === 'sin-paginacion') return false
    return ultimaPagina.value !== undefined ? paginaActual.value > 1 : Boolean(respuesta.value?.tieneAnterior)
  })
  const tieneSiguiente = computed(() => {
    if (tipo.value === 'cursor') return Boolean(respuesta.value?.cursorSiguiente)
    if (tipo.value === 'sin-paginacion') return false
    return ultimaPagina.value !== undefined ? paginaActual.value < ultimaPagina.value : Boolean(respuesta.value?.tieneSiguiente)
  })

  function establecerPagina(valor) {
    validarEnteroPositivo(valor)
    if (paginaActual.value === undefined || (ultimaPagina.value !== undefined && valor > ultimaPagina.value)) return false
    navegacion.value = { ...navegacion.value, pagina: valor }
    return true
  }

  function primeraPagina({ invalidarRespuesta = false } = {}) {
    const formato = tipo.value
    if (invalidarRespuesta) respuesta.value = null
    navegacion.value = { ...navegacion.value, pagina: 1, cursor: undefined, modo: formato }
  }

  function cambiarPorPagina(valor) {
    validarTamano(valor)
    if (valor === navegacion.value.porPagina) return
    const formato = tipo.value
    respuesta.value = null
    navegacion.value = { pagina: 1, cursor: undefined, porPagina: valor, modo: formato }
  }

  function desplazar(paso) {
    if (!(paso > 0 ? tieneSiguiente.value : tieneAnterior.value)) return false
    if (tipo.value === 'cursor') {
      navegacion.value = { ...navegacion.value, modo: 'cursor',
        cursor: paso > 0 ? respuesta.value.cursorSiguiente : respuesta.value.cursorAnterior }
      return true
    }
    return establecerPagina(paginaActual.value + paso)
  }

  function aplicarRespuesta(resultado) {
    navegacionConfirmada = navegacion.value
    respuesta.value = resultado?.paginacion ?? (resultado ? interpretarPaginacion(resultado.cuerpo ?? resultado) : null)
  }

  return {
    tipo,
    tamanosPermitidos: opcionesTamano,
    paginaActual,
    porPagina: computed(() => respuesta.value?.porPagina ?? navegacion.value.porPagina),
    total: computed(() => respuesta.value?.total),
    ultimaPagina,
    desde: computed(() => respuesta.value?.desde),
    hasta: computed(() => respuesta.value?.hasta),
    tieneAnterior, tieneSiguiente, cursorActual,
    cursorAnterior: computed(() => respuesta.value?.cursorAnterior),
    cursorSiguiente: computed(() => respuesta.value?.cursorSiguiente),
    navegacion: readonly(navegacion),
    establecerPagina, cambiarPorPagina, primeraPagina, aplicarRespuesta,
    siguiente: () => desplazar(1),
    anterior: () => desplazar(-1),
    ultimaPaginaDisponible: () => ultimaPagina.value !== undefined && establecerPagina(ultimaPagina.value),
    restablecer: () => { respuesta.value = null; navegacion.value = inicial },
  }
}
