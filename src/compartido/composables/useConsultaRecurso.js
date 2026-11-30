import { computed, getCurrentScope, onScopeDispose, readonly, shallowRef, toRaw, watch } from 'vue'
import { useBusqueda } from './useBusqueda'
import { useColeccion } from './useColeccion'
import { useFiltros } from './useFiltros'
import { useOrdenamiento } from './useOrdenamiento'
import { usePaginacion } from './usePaginacion'
import { useSeleccionRegistros } from './useSeleccionRegistros'
import { construirParametrosConsulta } from '../utilidades/consultas/construirParametrosConsulta'
import { copiarValorConsulta } from '../contratos/consultas.contratos'
import { registrarObservadorSolicitudes } from '@/servicios/api/gestor-solicitudes'

export function useConsultaRecurso(servicio, opciones = {}) {
  const filtros = useFiltros(opciones.filtros)
  const busqueda = useBusqueda(opciones.busqueda)
  const ordenamiento = useOrdenamiento(opciones)
  const paginacion = usePaginacion({ ...opciones, modo: opciones.modoPaginacion })
  const coleccion = useColeccion(servicio, opciones)
  const seleccion = useSeleccionRegistros(() => coleccion.datos.value?.datos, opciones)
  const adicionales = copiarValorConsulta(opciones.parametrosAdicionales ?? {})
  const errorParametros = shallowRef(null)
  let liberada = false
  let agrupando = false
  let version = 0
  let ultimaEnviada = 0
  let consultaEnCurso = 0

  const parametrosConsulta = computed(() => construirParametrosConsulta({
    filtros: filtros.filtrosActivos.value,
    busqueda: busqueda.terminoAplicado.value,
    ordenamiento: ordenamiento.ordenamiento.value,
    paginacion: { ...paginacion.navegacion.value, modo: paginacion.tipo.value },
    adicionales,
  }, opciones))

  const criterio = () => JSON.stringify([
    filtros.filtrosActivos.value.map(({ identificador, operador, valor }) => [identificador, operador, valor]),
    busqueda.terminoAplicado.value,
  ])

  function consultar(opcionesHttp, ajustarPagina) {
    const ejecutar = async (ajustar) => {
      if (liberada) return undefined
      ultimaEnviada = version
      const turno = ++consultaEnCurso
      try {
        coleccion.cambiarParametros(parametrosConsulta.value)
        errorParametros.value = null
      } catch (error) {
        errorParametros.value = error
        throw error
      }
      const resultado = await coleccion.recargar(opcionesHttp)
      if (!resultado || liberada || turno !== consultaEnCurso || toRaw(coleccion.datos.value) !== resultado) return undefined
      const ultima = resultado.paginacion?.ultimaPagina
      const solicitada = paginacion.navegacion.value.pagina
      paginacion.aplicarRespuesta(resultado)
      if (ajustar && ultima !== undefined && solicitada > ultima && paginacion.establecerPagina(ultima)) {
        return ejecutar(false)
      }
      return resultado
    }
    return ejecutar(ajustarPagina)
  }

  function invalidarConsulta() {
    if (agrupando || liberada) return
    version += 1
    consultaEnCurso += 1
    coleccion.cancelar()
    if (!opciones.cargaAutomatica) return
    const pendiente = version
    queueMicrotask(() => {
      if (liberada || version !== pendiente || ultimaEnviada === pendiente) return
      // Un adaptador inválido puede corregirse y volver a probarse mediante cargar().
      void consultar(undefined, false).catch(() => {})
    })
  }

  function cambiarCriterio(reiniciar) {
    if (agrupando) return
    agrupando = true
    try {
      if (reiniciar) paginacion.primeraPagina({ invalidarRespuesta: true })
    } finally {
      agrupando = false
    }
    invalidarConsulta()
  }

  watch(criterio, () => cambiarCriterio(true), { flush: 'sync' })
  watch(() => JSON.stringify(ordenamiento.ordenamiento.value),
    () => cambiarCriterio(opciones.reiniciarPaginaAlOrdenar !== false), { flush: 'sync' })
  watch(() => JSON.stringify(paginacion.navegacion.value), invalidarConsulta, { flush: 'sync' })

  function cancelar() {
    ultimaEnviada = ++version
    consultaEnCurso += 1
    busqueda.cancelarBusqueda()
    coleccion.cancelar()
  }

  function restablecerConsulta() {
    cancelar()
    errorParametros.value = null
    agrupando = true
    try {
      filtros.restablecerFiltros()
      busqueda.limpiarBusqueda()
      ordenamiento.restablecerOrdenamiento()
      paginacion.restablecer()
      coleccion.restablecer()
      seleccion.limpiarSeleccion()
    } finally {
      agrupando = false
    }
  }

  const retirarObservadorContexto = registrarObservadorSolicitudes(() => {
    if (!liberada) restablecerConsulta()
  })

  if (getCurrentScope()) onScopeDispose(() => {
    liberada = true
    retirarObservadorContexto()
    cancelar()
  })

  return {
    filtros, busqueda, ordenamiento, paginacion, coleccion, seleccion,
    parametrosConsulta: readonly(parametrosConsulta),
    errorParametros: readonly(errorParametros),
    cargar: (http) => consultar(http, false),
    recargar: (http) => consultar(http, true),
    aplicarFiltros: filtros.establecerFiltros,
    limpiarFiltros: filtros.limpiarFiltros,
    aplicarBusqueda: busqueda.aplicarBusqueda,
    cambiarOrdenamiento: ordenamiento.establecerOrdenamiento,
    cambiarPagina: paginacion.establecerPagina,
    cambiarPorPagina: paginacion.cambiarPorPagina,
    restablecerConsulta,
    cancelar,
  }
}
