import { RECURSOS_CRM } from '../configuraciones/recursos-crm.configuracion'
import { crearServicioCrm } from './crearServicioCrm'
import { crearServicioCrmDemostracion } from './crearServicioCrmDemostracion'
import { ProspectoCreacionSchema } from '../contratos/prospectos.contratos'

export const servicioProspectos = crearServicioCrmDemostracion({
  recurso: 'prospectos',
  servicioApi: crearServicioCrm(RECURSOS_CRM.prospectos),
  esquemaCreacion: ProspectoCreacionSchema,
})
