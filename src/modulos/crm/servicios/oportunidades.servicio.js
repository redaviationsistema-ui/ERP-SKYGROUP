import { RECURSOS_CRM } from '../configuraciones/recursos-crm.configuracion'
import { crearServicioCrm } from './crearServicioCrm'
import { crearServicioCrmDemostracion } from './crearServicioCrmDemostracion'
import { OportunidadCreacionSchema } from '../contratos/oportunidades.contratos'

export const servicioOportunidades = crearServicioCrmDemostracion({
  recurso: 'oportunidades',
  servicioApi: crearServicioCrm(RECURSOS_CRM.oportunidades),
  esquemaCreacion: OportunidadCreacionSchema,
})
