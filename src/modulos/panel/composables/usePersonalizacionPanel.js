import { computed, ref, shallowRef, watch } from 'vue'
import { useSesion } from '@/compartido/composables/useSesion'
import { useContextoEmpresarial } from '@/compartido/composables/useContextoEmpresarial'
import { eliminarAlmacenamiento, guardarAlmacenamiento, leerAlmacenamiento } from '@/compartido/utilidades/almacenamiento-local'
import { DistribucionPanelSchema, VERSION_DISTRIBUCION_PANEL } from '../contratos/personalizacion-panel.contratos'
import { normalizarDistribucion } from '../utilidades/normalizarDistribucion'

function clonar(distribucion) {
  return {
    version: VERSION_DISTRIBUCION_PANEL,
    widgets: distribucion.widgets.map((widget) => ({ ...widget, dimensiones: { ...widget.dimensiones } })),
  }
}

function codificarIdentificador(valor) {
  return encodeURIComponent(String(valor))
}

export function usePersonalizacionPanel({ widgetsDisponibles, identificadoresAutorizados }) {
  const sesion = useSesion()
  const contexto = useContextoEmpresarial()
  const abierta = ref(false)
  const errorPersistencia = ref(false)
  const aplicada = shallowRef(normalizarDistribucion(null, widgetsDisponibles))
  const borrador = shallowRef(null)

  const claveAlmacenamiento = computed(() => {
    const usuarioId = sesion.usuarioActual.value?.id
    const contextoActual = contexto.contextoConfirmado.value
    if (!sesion.estaAutenticado.value || usuarioId === undefined || usuarioId === null
      || !contexto.existeContextoConfirmado.value || contextoActual?.empresaId === undefined
      || contextoActual?.empresaId === null) return null
    const espacio = sesion.modoDemostracionActivo.value ? 'demostracion' : 'real'
    const sucursalId = contextoActual.sucursalId ?? 'sin-sucursal'
    return [
      'panel-distribucion', espacio,
      codificarIdentificador(usuarioId),
      codificarIdentificador(contextoActual.empresaId),
      codificarIdentificador(sucursalId),
    ].join(':')
  })

  const identificadoresPermitidos = computed(() => new Set(
    Array.isArray(identificadoresAutorizados?.value)
      ? identificadoresAutorizados.value
      : widgetsDisponibles.map(({ id }) => id),
  ))
  const widgetsConfigurables = computed(() => widgetsDisponibles
    .filter(({ id }) => identificadoresPermitidos.value.has(id)))
  const distribucionAplicada = computed(() => ({
    version: aplicada.value.version,
    widgets: aplicada.value.widgets.filter(({ identificador }) => identificadoresPermitidos.value.has(identificador)),
  }))
  const distribucionBorrador = computed(() => borrador.value
    ? { version: borrador.value.version, widgets: borrador.value.widgets.filter(({ identificador }) => identificadoresPermitidos.value.has(identificador)) }
    : null)

  function cargarDistribucion(clave) {
    if (!clave) return normalizarDistribucion(null, widgetsDisponibles)
    const guardada = leerAlmacenamiento(clave, (valor) => DistribucionPanelSchema.safeParse(valor).success)
    return normalizarDistribucion(guardada, widgetsDisponibles)
  }

  watch(claveAlmacenamiento, (clave) => {
    abierta.value = false
    errorPersistencia.value = false
    borrador.value = null
    aplicada.value = cargarDistribucion(clave)
  }, { immediate: true, flush: 'sync' })

  function iniciar() {
    const clave = claveAlmacenamiento.value
    if (!clave || abierta.value) return false
    aplicada.value = cargarDistribucion(clave)
    errorPersistencia.value = false
    borrador.value = clonar(aplicada.value)
    abierta.value = true
    return true
  }

  function cancelar() {
    borrador.value = null
    abierta.value = false
  }

  function validarBorrador() {
    const actual = distribucionBorrador.value
    return actual ? DistribucionPanelSchema.safeParse(actual) : { success: false }
  }

  function guardar() {
    const clave = claveAlmacenamiento.value
    const validacion = validarBorrador()
    if (!clave || !validacion.success) return false
    const normalizada = normalizarDistribucion(validacion.data, widgetsConfigurables.value)
    if (!DistribucionPanelSchema.safeParse(normalizada).success) return false
    aplicada.value = normalizarDistribucion(normalizada, widgetsDisponibles)
    const persistida = guardarAlmacenamiento(clave, normalizada)
    errorPersistencia.value = !persistida
    if (persistida) {
      borrador.value = null
      abierta.value = false
    } else {
      borrador.value = clonar(aplicada.value)
    }
    return true
  }

  function restablecer() {
    const clave = claveAlmacenamiento.value
    if (!clave) return false
    const predeterminada = normalizarDistribucion(null, widgetsDisponibles)
    aplicada.value = predeterminada
    const eliminada = eliminarAlmacenamiento(clave)
    errorPersistencia.value = !eliminada
    if (eliminada) {
      borrador.value = null
      abierta.value = false
    } else {
      borrador.value = clonar(aplicada.value)
    }
    return true
  }

  function actualizarWidget(identificador, actualizar) {
    if (!borrador.value || !identificadoresPermitidos.value.has(identificador)) return false
    const indice = borrador.value.widgets.findIndex((widget) => widget.identificador === identificador)
    if (indice < 0) return false
    const widgets = borrador.value.widgets.slice()
    widgets[indice] = { ...widgets[indice], ...actualizar, dimensiones: actualizar.dimensiones
      ? { ...widgets[indice].dimensiones, ...actualizar.dimensiones }
      : widgets[indice].dimensiones }
    borrador.value = { ...borrador.value, widgets }
    return true
  }

  function cambiarVisibilidad(identificador, visible) {
    return actualizarWidget(identificador, { visible: Boolean(visible) })
  }

  function cambiarColumnas(identificador, columnas) {
    const valor = Number(columnas)
    if (!Number.isSafeInteger(valor)) return false
    return actualizarWidget(identificador, { dimensiones: { columnas: valor } })
  }

  function reordenar(area, identificadores) {
    if (!borrador.value || !Array.isArray(identificadores)) return false
    const idsArea = new Set(widgetsConfigurables.value.filter((widget) => widget.area === area).map(({ id }) => id))
    const ordenados = [...new Set(identificadores)].filter((id) => idsArea.has(id))
    if (ordenados.length !== idsArea.size) return false
    const orden = new Map(ordenados.map((id, indice) => [id, indice + 1]))
    borrador.value = {
      ...borrador.value,
      widgets: borrador.value.widgets.map((widget) => idsArea.has(widget.identificador)
        ? { ...widget, orden: orden.get(widget.identificador) }
        : widget),
    }
    return true
  }

  function mover(identificador, direccion) {
    const widget = widgetsDisponibles.find(({ id }) => id === identificador)
    if (!widget || !borrador.value || !identificadoresPermitidos.value.has(identificador)) return false
    const grupo = borrador.value.widgets
      .filter(({ identificador: id }) => identificadoresPermitidos.value.has(id)
        && widgetsDisponibles.find(({ id: existente }) => existente === id)?.area === widget.area)
      .sort((a, b) => a.orden - b.orden)
    const indice = grupo.findIndex(({ identificador: id }) => id === identificador)
    const destino = indice + (direccion === 'arriba' ? -1 : direccion === 'abajo' ? 1 : 0)
    if (indice < 0 || destino < 0 || destino >= grupo.length) return false
    const intercambiados = grupo.slice()
    ;[intercambiados[indice], intercambiados[destino]] = [intercambiados[destino], intercambiados[indice]]
    return reordenar(widget.area, intercambiados.map(({ identificador: id }) => id))
  }

  return {
    abierta,
    errorPersistencia,
    borrador: distribucionBorrador,
    aplicada: distribucionAplicada,
    widgetsConfigurables,
    claveAlmacenamiento,
    iniciar,
    cancelar,
    guardar,
    restablecer,
    cambiarVisibilidad,
    cambiarColumnas,
    reordenar,
    mover,
  }
}
