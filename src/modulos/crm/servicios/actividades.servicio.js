import { RECURSOS_CRM } from '../configuraciones/recursos-crm.configuracion'
import { crearServicioCrm } from './crearServicioCrm'
import { crearServicioCrmDemostracion } from './crearServicioCrmDemostracion'

export const servicioActividades = crearServicioCrmDemostracion({
  recurso: 'actividades',
  servicioApi: crearServicioCrm(RECURSOS_CRM.actividades),
  esquemaCreacion: RECURSOS_CRM.actividades.esquemas.crear,
  esquemaActualizacion: RECURSOS_CRM.actividades.esquemas.actualizar,
})
