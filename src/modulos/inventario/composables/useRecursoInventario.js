import { computed, toValue } from 'vue'
import { useAutorizacion } from '@/compartido/composables/useAutorizacion'
import { useConsultaRecurso } from '@/compartido/composables/useConsultaRecurso'
import { useRegistro } from '@/compartido/composables/useRegistro'
import { useFormularioRecurso } from '@/compartido/composables/useFormularioRecurso'
import { useSesion } from '@/compartido/composables/useSesion'
import { obtenerConfiguracionInventario } from '../configuraciones/recursos-inventario.configuracion'
import { crearServicioInventario, demostracionInventarioDisponible } from '../servicios/inventario.servicio'

export function useDisponibilidadInventario(recurso) {
  const { puede } = useAutorizacion()
  const { modoDemostracionActivo } = useSesion()
  return computed(() => {
    const configuracion = obtenerConfiguracionInventario(toValue(recurso))
    if (!configuracion) return 'sinContrato'
    if (!puede(configuracion.requisitosPorOperacion.consultar)) return 'noAutorizado'
    if (demostracionInventarioDisponible(configuracion.id, modoDemostracionActivo.value)) return 'demostracion'
    return configuracion.endpoint === null ? 'noConfigurado' : 'configurado'
  })
}

export function useRecursoInventario(recurso, opciones = {}) {
  const servicio = crearServicioInventario(recurso)
  const disponibilidad = useDisponibilidadInventario(recurso)
  const { modo, ...configuracion } = opciones
  if (modo === 'formulario') {
    const requisitos = obtenerConfiguracionInventario(recurso).requisitosPorOperacion
    return {
      disponibilidad,
      ...useFormularioRecurso(servicio, {
        ...configuracion, alcanceSolicitud: 'contexto',
        requisitosPorOperacion: { crear: requisitos.crear, actualizarParcial: requisitos.editar },
      }),
    }
  }
  return {
    disponibilidad,
    desactivar: servicio.desactivar,
    coleccion: useConsultaRecurso(servicio, {
      ...configuracion,
      alcanceSolicitud: 'contexto',
      conservarDatosDuranteCarga: false,
      cargaAutomatica: servicio.disponible && configuracion.cargaAutomatica === true,
    }),
    registro: useRegistro(servicio, { alcanceSolicitud: 'contexto' }),
  }
}
