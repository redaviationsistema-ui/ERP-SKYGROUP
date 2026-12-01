import { useRecursoCrm } from './useRecursoCrm'
import { useConsultaRecurso } from '@/compartido/composables/useConsultaRecurso'
import { servicioSolicitudesComerciales } from '../servicios'

export function useSolicitudesComerciales(opciones = {}) {
  const { canalFijo, modo = 'consulta', ...opcionesRecurso } = opciones
  if (modo === 'consulta' && canalFijo) {
    const servicioFiltrado = {
      ...servicioSolicitudesComerciales,
      listar: (parametros, opcionesSolicitud) => servicioSolicitudesComerciales.listar({
        ...parametros,
        filter: { ...parametros?.filter, canal: canalFijo },
      }, opcionesSolicitud),
    }
    return useConsultaRecurso(servicioFiltrado, { cargaAutomatica: false, ...opcionesRecurso })
  }
  return useRecursoCrm('solicitudesComerciales', { modo, ...opcionesRecurso })
}
