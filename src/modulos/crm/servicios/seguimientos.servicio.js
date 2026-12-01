import { contextoLocalCompromiso } from './contexto-compromiso-cotizacion'
import { RECURSOS_CRM } from '../configuraciones/recursos-crm.configuracion'
import { crearServicioCrm } from './crearServicioCrm'
import { crearServicioCrmDemostracion } from './crearServicioCrmDemostracion'

export const servicioSeguimientos = crearServicioCrmDemostracion({
  recurso: 'seguimientos',
  ...(import.meta.env.DEV && !import.meta.env.PROD ? { configurarContexto: contextoLocalCompromiso('seguimientos') } : {}),
  servicioApi: crearServicioCrm(RECURSOS_CRM.seguimientos),
  esquemaCreacion: RECURSOS_CRM.seguimientos.esquemas.crear,
  esquemaActualizacion: RECURSOS_CRM.seguimientos.esquemas.actualizar,
  operacionesDemostracion: ['completar', 'reprogramar', 'cancelar', 'registrarResultado'],
  consultasDemostracion: ['consultarCotizacionCompromiso', 'consultarAgenda'],
})
