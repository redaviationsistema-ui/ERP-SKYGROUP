import { useConsultaRecurso } from '@/compartido/composables/useConsultaRecurso'
import { useFormularioRecurso } from '@/compartido/composables/useFormularioRecurso'
import { useRecurso } from '@/compartido/composables/useRecurso'
import { useRegistro } from '@/compartido/composables/useRegistro'
import { RECURSOS_CRM } from '../configuraciones/recursos-crm.configuracion'
import {
  servicioClientes,
  servicioContactos,
  servicioEmpresas,
  servicioOportunidades,
  servicioProspectos,
  servicioLlamadas,
  servicioSeguimientos,
  servicioActividades,
  servicioTareas,
  servicioLineasNegocio,
  servicioSolicitudesComerciales,
} from '../servicios'

const servicios = Object.freeze({
  empresas: servicioEmpresas,
  clientes: servicioClientes,
  contactos: servicioContactos,
  prospectos: servicioProspectos,
  oportunidades: servicioOportunidades,
  llamadas: servicioLlamadas,
  seguimientos: servicioSeguimientos,
  actividades: servicioActividades,
  tareas: servicioTareas,
  lineasNegocio: servicioLineasNegocio,
  solicitudesComerciales: servicioSolicitudesComerciales,
})

const MODOS_RECURSO = Object.freeze(['consulta', 'registro', 'formulario', 'recurso'])

/** Fachada única que delega consulta, registro, formulario o CRUD en los composables compartidos. */
export function useRecursoCrm(identificador, opciones = {}) {
  const definicion = RECURSOS_CRM[identificador]
  const servicio = servicios[identificador]
  if (!definicion || !servicio) throw new TypeError(`Recurso CRM desconocido: ${String(identificador)}.`)

  const { modo = 'consulta', ...opcionesRecurso } = opciones
  if (!MODOS_RECURSO.includes(modo)) throw new TypeError(`Modo de recurso CRM desconocido: ${String(modo)}.`)

  const base = {
    ...opcionesRecurso,
    alcanceSolicitud: 'contexto',
    requisitosPorOperacion: definicion.requisitosPorOperacion,
  }
  if (modo === 'registro') return useRegistro(servicio, base)
  if (modo === 'formulario') return useFormularioRecurso(servicio, base)
  if (modo === 'recurso') return useRecurso(servicio, base)
  return useConsultaRecurso(servicio, { cargaAutomatica: false, ...base })
}
