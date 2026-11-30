import { RECURSOS_CRM } from '../configuraciones/recursos-crm.configuracion'
import { crearServicioCrm } from './crearServicioCrm'
import { crearServicioCrmDemostracion } from './crearServicioCrmDemostracion'
import { ClienteCreacionSchema } from '../contratos/clientes.contratos'

export const servicioClientes = crearServicioCrmDemostracion({
  recurso: 'clientes', servicioApi: crearServicioCrm(RECURSOS_CRM.clientes), esquemaCreacion: ClienteCreacionSchema,
})
