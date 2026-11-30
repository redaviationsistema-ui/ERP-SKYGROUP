import { RECURSOS_CRM } from '../configuraciones/recursos-crm.configuracion'
import { crearServicioCrm } from './crearServicioCrm'
import { crearServicioCrmDemostracion } from './crearServicioCrmDemostracion'
import { ContactoCreacionSchema } from '../contratos/contactos.contratos'

export const servicioContactos = crearServicioCrmDemostracion({
  recurso: 'contactos', servicioApi: crearServicioCrm(RECURSOS_CRM.contactos), esquemaCreacion: ContactoCreacionSchema,
})
