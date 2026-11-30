import { RECURSOS_CRM } from '../configuraciones/recursos-crm.configuracion'
import { RegistroResultadoLlamadaSchema } from '../contratos/llamadas.contratos'
import { crearServicioCrm } from './crearServicioCrm'
import { crearServicioCrmDemostracion } from './crearServicioCrmDemostracion'

export const servicioLlamadas = crearServicioCrmDemostracion({
  recurso: 'llamadas',
  servicioApi: crearServicioCrm(RECURSOS_CRM.llamadas),
  esquemaCreacion: RECURSOS_CRM.llamadas.esquemas.crear,
  esquemaActualizacion: RECURSOS_CRM.llamadas.esquemas.actualizar,
  operacionesDemostracion: ['iniciar', 'finalizar', 'cancelar', 'registrarResultado'],
})

export function validarResultadoLlamada(datos) {
  return RegistroResultadoLlamadaSchema.parse(datos)
}
