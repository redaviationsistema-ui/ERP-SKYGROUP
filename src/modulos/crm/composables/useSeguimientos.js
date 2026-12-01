import { useConsultaRecurso } from '@/compartido/composables/useConsultaRecurso'
import { servicioSeguimientos } from '../servicios/seguimientos.servicio'
import { useRecursoCrm } from './useRecursoCrm'
export function useSeguimientos({ cotizacionId, ...opciones } = {}) {
  if (cotizacionId == null) return useRecursoCrm('seguimientos', opciones)
  return useConsultaRecurso({ listar: (parametros, http) => servicioSeguimientos.listar({
    ...parametros, filter: { ...parametros.filter, 'cotizacion.id': cotizacionId },
  }, http) }, opciones)
}
