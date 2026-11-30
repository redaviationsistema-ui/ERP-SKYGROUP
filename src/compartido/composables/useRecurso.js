import { useColeccion } from './useColeccion'
import { useRegistro } from './useRegistro'
import { useMutacionesRecurso } from './useMutacionesRecurso'
import { useSeleccionRegistros } from './useSeleccionRegistros'

export function useRecurso(servicio, opciones = {}) {
  const coleccion = useColeccion(servicio, opciones)
  const registro = useRegistro(servicio, opciones)
  const seleccion = useSeleccionRegistros(() => coleccion.datos.value?.datos, opciones)
  const mutaciones = useMutacionesRecurso(servicio, {
    opcionesSolicitud: opciones.opcionesSolicitud,
    requisitosAutorizacion: opciones.requisitosAutorizacion,
    requisitosPorOperacion: opciones.requisitosPorOperacion,
    trasExito: opciones.recargarTrasMutacion && typeof servicio.listar === 'function'
      ? () => coleccion.recargar() : undefined,
  })

  function restablecer() {
    mutaciones.restablecer()
    coleccion.restablecer()
    registro.restablecer()
    seleccion.limpiarSeleccion()
  }

  return { coleccion, registro, seleccion, mutaciones, restablecer }
}
