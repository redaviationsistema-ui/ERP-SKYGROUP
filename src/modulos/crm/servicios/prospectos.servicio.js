import { PERMISOS_LINEAS_NEGOCIO } from '../configuraciones/lineas-negocio.configuracion'
import { PERMISOS_SOLICITUDES_COMERCIALES } from '../configuraciones/solicitudes-comerciales.configuracion'
import { RECURSOS_CRM } from '../configuraciones/recursos-crm.configuracion'
import { crearServicioCrm } from './crearServicioCrm'
import { crearServicioCrmDemostracion } from './crearServicioCrmDemostracion'
import { ProspectoCreacionSchema } from '../contratos/prospectos.contratos'

export const servicioProspectos = crearServicioCrmDemostracion({
  recurso: 'prospectos',
  servicioApi: crearServicioCrm(RECURSOS_CRM.prospectos),
  permisosReferencias: {
    lineaNegocioId: PERMISOS_LINEAS_NEGOCIO.consultar,
    solicitudComercialId: PERMISOS_SOLICITUDES_COMERCIALES.consultar,
  },
  esquemaCreacion: ProspectoCreacionSchema,
})
