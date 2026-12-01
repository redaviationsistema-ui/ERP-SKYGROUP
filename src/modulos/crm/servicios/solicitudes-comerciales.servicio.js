import { moduloCrm } from '../modulo'
import { getActivePinia } from 'pinia'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { ErrorServicioCrmNoDisponible, crearServicioCrm } from './crearServicioCrm'
import { PERMISOS_SOLICITUDES_COMERCIALES, RECURSO_SOLICITUDES_COMERCIALES } from '../configuraciones/solicitudes-comerciales.configuracion'
import {
  SolicitudComercialActualizacionParcialSchema,
  SolicitudComercialCreacionSchema,
} from '../contratos/solicitudes-comerciales.contratos'

const servicioApi = crearServicioCrm(RECURSO_SOLICITUDES_COMERCIALES)

function obtenerContextoDemostracion() {
  if (!import.meta.env.DEV || import.meta.env.PROD || import.meta.env.VITE_MODO_DEMOSTRACION !== 'true') return null
  const pinia = getActivePinia()
  if (!pinia) return null
  const sesion = useAlmacenSesion(pinia)
  if (!sesion.modoDemostracionActivo) return null
  const contexto = sesion.contextoEmpresarial
  if (!sesion.roles?.includes('Administrador de demostración') || !contexto?.empresaId || !contexto?.sucursalId) {
    throw Object.assign(new Error('La sesión local requiere identidad y contexto empresarial confirmados.'), { api: { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado', erroresCampos: {} } })
  }
  return Object.freeze({ empresaId: contexto.empresaId, sucursalId: contexto.sucursalId, zonaHoraria: contexto.zonaHoraria, usuarioId: sesion.usuarioActual?.id })
}

async function ejecutar(operacion, permiso, argumentos) {
  if (import.meta.env.DEV && !import.meta.env.PROD) {
    const contexto = obtenerContextoDemostracion()
    if (contexto && import.meta.env.VITE_MODO_DEMOSTRACION === 'true') {
      const { autorizarEnSesionActual } = await import('@/compartido/composables/useAutorizacion')
      if (!autorizarEnSesionActual({ permiso, alcanceEmpresarial: 'empresa', requiereContextoEmpresarial: true })) {
        throw Object.assign(new Error('La operación requiere autorización explícita para solicitudes comerciales.'), { api: { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado', erroresCampos: {} } })
      }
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
      if (operacion === 'listar') return solicitudesComercialesDemostracionAdaptador.listar(contexto, argumentos[0], argumentos[1])
      if (operacion === 'consultar') return solicitudesComercialesDemostracionAdaptador.consultar(contexto, argumentos[0], argumentos[1])
      if (operacion === 'crear') return solicitudesComercialesDemostracionAdaptador.crear(contexto, argumentos[0], argumentos[1])
      if (operacion === 'actualizarParcial') return solicitudesComercialesDemostracionAdaptador.actualizar(contexto, argumentos[0], argumentos[1], argumentos[2])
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
