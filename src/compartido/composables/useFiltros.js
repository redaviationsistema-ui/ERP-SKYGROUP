import { computed, readonly, shallowRef } from 'vue'
import { crearDefinicionFiltro, tieneValorFiltro, validarOperadorFiltro, validarValorFiltro } from '../contratos/filtros.contratos'
import { copiarValorConsulta } from '../contratos/consultas.contratos'

export function useFiltros(definiciones = []) {
  const iniciales = definiciones.map(crearDefinicionFiltro)
  const catalogo = new Map(iniciales.map((filtro) => [filtro.identificador, filtro]))
  if (catalogo.size !== iniciales.length) throw new TypeError('Identificador de filtro duplicado.')
  const filtros = shallowRef(copiarValorConsulta(iniciales))
  const filtrosActivos = computed(() => filtros.value.filter(({ activo, operador, valor }) => activo && tieneValorFiltro(operador, valor)))
  const vista = readonly(filtros)

  function obtenerDefinicion(id) {
    if (!catalogo.has(id)) throw new TypeError('Filtro no autorizado.')
    return filtros.value.find(({ identificador }) => identificador === id) ?? catalogo.get(id)
  }

  function preparar(id, valor, opciones = {}) {
    const anterior = obtenerDefinicion(id)
    const operador = validarOperadorFiltro(anterior, opciones.operador ?? anterior.operador)
    const validado = validarValorFiltro(anterior, valor)
    return { ...anterior, operador, valor: validado, activo: opciones.activo ?? tieneValorFiltro(operador, validado) }
  }

  function aplicar(cambios) {
    const resultado = new Map(filtros.value.map((filtro) => [filtro.identificador, filtro]))
    for (const filtro of cambios) resultado.set(filtro.identificador, filtro)
    filtros.value = [...resultado.values()]
  }

  function activar(id, activo) {
    const filtro = obtenerDefinicion(id)
    aplicar([preparar(id, filtro.valor, { activo })])
  }

  return {
    filtros: vista,
    filtrosActivos: readonly(filtrosActivos),
    cantidadFiltrosActivos: computed(() => filtrosActivos.value.length),
    tieneFiltros: computed(() => filtrosActivos.value.length > 0),
    obtenerFiltro: (id) => vista.value.find(({ identificador }) => identificador === id),
    obtenerFiltrosActivos: () => copiarValorConsulta(filtrosActivos.value),
    establecerFiltro: (id, valor, opciones) => aplicar([preparar(id, valor, opciones)]),
    establecerFiltros: (cambios) => aplicar(cambios.map(({ identificador, valor, ...opciones }) => preparar(identificador, valor, opciones))),
    activarFiltro: (id) => activar(id, true),
    desactivarFiltro: (id) => activar(id, false),
    eliminarFiltro: (id) => { filtros.value = filtros.value.filter(({ identificador }) => identificador !== id) },
    limpiarFiltros: () => { filtros.value = filtros.value.map((filtro) => ({ ...filtro, valor: undefined, activo: false })) },
    restablecerFiltros: () => { filtros.value = copiarValorConsulta(iniciales) },
  }
}
