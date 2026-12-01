import { PERMISOS_LINEAS_NEGOCIO } from '../configuraciones/lineas-negocio.configuracion'
import { PERMISOS_SOLICITUDES_COMERCIALES } from '../configuraciones/solicitudes-comerciales.configuracion'
import { RECURSOS_CRM } from '../configuraciones/recursos-crm.configuracion'
import { crearServicioCrm } from './crearServicioCrm'
import { crearServicioCrmDemostracion } from './crearServicioCrmDemostracion'
import { OportunidadCreacionSchema } from '../contratos/oportunidades.contratos'

export const servicioOportunidades = crearServicioCrmDemostracion({
  recurso: 'oportunidades',
  servicioApi: crearServicioCrm(RECURSOS_CRM.oportunidades),
  permisosReferencias: {
    lineaNegocioId: PERMISOS_LINEAS_NEGOCIO.consultar,
    solicitudComercialId: PERMISOS_SOLICITUDES_COMERCIALES.consultar,
  },
  esquemaCreacion: OportunidadCreacionSchema,
})
