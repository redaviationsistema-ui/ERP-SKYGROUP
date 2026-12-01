import { contextoLocalCompromiso } from './contexto-compromiso-cotizacion'
import { RECURSOS_CRM } from '../configuraciones/recursos-crm.configuracion'
import { crearServicioCrm } from './crearServicioCrm'
import { crearServicioCrmDemostracion } from './crearServicioCrmDemostracion'

export const servicioTareas = crearServicioCrmDemostracion({
  recurso: 'tareas',
  ...(import.meta.env.DEV && !import.meta.env.PROD ? { configurarContexto: contextoLocalCompromiso('tareas') } : {}),
  servicioApi: crearServicioCrm(RECURSOS_CRM.tareas),
  esquemaCreacion: RECURSOS_CRM.tareas.esquemas.crear,
  esquemaActualizacion: RECURSOS_CRM.tareas.esquemas.actualizar,
  operacionesDemostracion: ['asignar', 'reasignar', 'iniciar', 'completar', 'cancelar', 'reprogramar', 'reabrir'],
  consultasDemostracion: ['consultarCotizacionCompromiso', 'consultarMias', 'listarResponsables'],
  aislarPorSesion: true,
})
