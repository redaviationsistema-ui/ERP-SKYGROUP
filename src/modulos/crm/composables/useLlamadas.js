import { useConsultaRecurso } from '@/compartido/composables/useConsultaRecurso'
import { servicioLlamadas } from '../servicios/llamadas.servicio'
import { useRecursoCrm } from './useRecursoCrm'

export function useLlamadas(opciones = {}) {
  const { cotizacionId, ...configuracion } = opciones
  if (cotizacionId == null) return useRecursoCrm('llamadas', configuracion)
  return useConsultaRecurso({ listar: (parametros, http) => servicioLlamadas.listar({
    ...parametros, filter: { ...parametros.filter, 'cotizacion.id': cotizacionId },
  }, http) }, { ...configuracion, alcanceSolicitud: 'contexto' })
}
