import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import { moduloCrm } from '../modulo'
import { obtenerContextoCrmLocalVigente } from './crearServicioCrmDemostracion'
import { ErrorServicioCrmNoDisponible, crearServicioCrm } from './crearServicioCrm'
import { PERMISOS_SOLICITUDES_COMERCIALES, RECURSO_SOLICITUDES_COMERCIALES } from '../configuraciones/solicitudes-comerciales.configuracion'
import {
  SolicitudComercialActualizacionParcialSchema,
  SolicitudComercialCreacionSchema,
} from '../contratos/solicitudes-comerciales.contratos'

const servicioApi = crearServicioCrm(RECURSO_SOLICITUDES_COMERCIALES)

async function ejecutar(operacion, permiso, argumentos) {
  if (import.meta.env.DEV && !import.meta.env.PROD) {
    const contexto = obtenerContextoCrmLocalVigente(permiso)
    if (contexto && import.meta.env.VITE_MODO_DEMOSTRACION === 'true') {
      const indiceDatos = operacion === 'crear' ? 0 : operacion === 'actualizarParcial' ? 1 : -1
      if (indiceDatos >= 0) {
        const esquema = operacion === 'crear' ? SolicitudComercialCreacionSchema : SolicitudComercialActualizacionParcialSchema
        const validacion = await esquema.safeParseAsync(argumentos[indiceDatos])
        if (!validacion.success) {
          const error = new Error('Los datos no cumplen el contrato de solicitudes comerciales.')
          error.api = { tipo: 'validacion', estado: 422, claveMensaje: 'errores.api.validacion', erroresCampos: Object.fromEntries(validacion.error.issues.map(({ path }) => [path.join('.'), ['crm.validaciones.campoInvalido']])) }
          throw error
        }
        if (['prospectoId', 'oportunidadId'].some((campo) => validacion.data[campo] != null)
          && !autorizarEnSesionActual(moduloCrm.requisitosAutorizacion)) {
          throw Object.assign(new Error('La vinculación requiere acceso al CRM.'), {
            api: { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado', erroresCampos: {} },
          })
        }
        argumentos = argumentos.map((valor, indice) => indice === indiceDatos ? validacion.data : valor)
      }
      const { solicitudesComercialesDemostracionAdaptador } = await import('@/desarrollo/crm/solicitudes-comerciales.adaptador')
      contexto.confirmarContextoLocal()
      const metodoLocal = operacion === 'actualizarParcial' ? 'actualizar' : operacion
      const resultado = await solicitudesComercialesDemostracionAdaptador[metodoLocal](contexto, ...argumentos)
      contexto.confirmarContextoLocal()
      return resultado
    }
  }
  const metodo = servicioApi[operacion]
  if (typeof metodo !== 'function') throw new ErrorServicioCrmNoDisponible('solicitudes-comerciales')
  return metodo(...argumentos)
}

export const servicioSolicitudesComerciales = Object.freeze({
  ...servicioApi,
  listar: (...argumentos) => ejecutar('listar', PERMISOS_SOLICITUDES_COMERCIALES.consultar, argumentos),
  consultar: (...argumentos) => ejecutar('consultar', PERMISOS_SOLICITUDES_COMERCIALES.consultar, argumentos),
  crear: (...argumentos) => ejecutar('crear', PERMISOS_SOLICITUDES_COMERCIALES.crear, argumentos),
  actualizarParcial: (...argumentos) => ejecutar('actualizarParcial', PERMISOS_SOLICITUDES_COMERCIALES.editar, argumentos),
})
