import { obtenerContextoCrmLocalVigente } from './crearServicioCrmDemostracion'
import { ErrorServicioCrmNoDisponible, crearServicioCrm } from './crearServicioCrm'
import {
  PERMISOS_LINEAS_NEGOCIO,
  RECURSO_DESACTIVACION_LINEA_NEGOCIO,
  RECURSO_LINEAS_NEGOCIO,
} from '../configuraciones/lineas-negocio.configuracion'
import {
  LineaNegocioActualizacionParcialSchema,
  LineaNegocioCreacionSchema,
  LineaNegocioDesactivacionSchema,
} from '../contratos/lineas-negocio.contratos'

const servicioApi = crearServicioCrm(RECURSO_LINEAS_NEGOCIO)
const servicioApiDesactivar = crearServicioCrm(RECURSO_DESACTIVACION_LINEA_NEGOCIO)

async function ejecutar(operacion, permiso, servicioProductivo, argumentos) {
  if (import.meta.env.DEV && !import.meta.env.PROD) {
    const contexto = obtenerContextoCrmLocalVigente(permiso)
    if (contexto) {
      if (import.meta.env.VITE_MODO_DEMOSTRACION === 'true') {
        const { lineasNegocioDemostracionAdaptador } = await import('@/desarrollo/crm/lineas-negocio.adaptador')
        const esquema = operacion === 'crear' ? LineaNegocioCreacionSchema
          : operacion === 'desactivar' ? LineaNegocioDesactivacionSchema
            : LineaNegocioActualizacionParcialSchema
        const indiceDatos = operacion === 'crear' ? 0
          : operacion === 'actualizarParcial' ? 1
            : -1
        if (indiceDatos >= 0) {
          const validacion = await esquema.safeParseAsync(argumentos[indiceDatos])
          if (!validacion.success) {
            const error = new Error('Los datos no cumplen el contrato de líneas de negocio.')
            error.api = {
              tipo: 'validacion', estado: 422, claveMensaje: 'errores.api.validacion',
              erroresCampos: Object.fromEntries(validacion.error.issues.map(({ path }) => [path.join('.'), ['crm.validaciones.campoInvalido']])),
            }
            throw error
          }
          argumentos = argumentos.map((valor, indice) => indice === indiceDatos ? validacion.data : valor)
        }
        contexto.confirmarContextoLocal()
        const metodoLocal = operacion === 'actualizarParcial' ? 'actualizar' : operacion
        const resultado = await lineasNegocioDemostracionAdaptador[metodoLocal](contexto, ...argumentos)
        contexto.confirmarContextoLocal()
        return resultado
      }
    }
  }
  const servicio = servicioProductivo[operacion === 'desactivar' ? 'actualizarParcial' : operacion]
  if (typeof servicio !== 'function') throw new ErrorServicioCrmNoDisponible('lineas-negocio')
  if (operacion === 'desactivar') return servicio(argumentos[0], { activo: false }, argumentos[1])
  return servicio(...argumentos)
}

export const servicioLineasNegocio = Object.freeze({
  recurso: 'lineas-negocio',
  disponible: servicioApi.disponible,
  estadoDisponibilidad: servicioApi.estadoDisponibilidad,
  listar: (...argumentos) => ejecutar('listar', PERMISOS_LINEAS_NEGOCIO.consultar, servicioApi, argumentos),
  consultar: (...argumentos) => ejecutar('consultar', PERMISOS_LINEAS_NEGOCIO.consultar, servicioApi, argumentos),
  crear: (...argumentos) => ejecutar('crear', PERMISOS_LINEAS_NEGOCIO.crear, servicioApi, argumentos),
  actualizarParcial: (...argumentos) => ejecutar('actualizarParcial', PERMISOS_LINEAS_NEGOCIO.editar, servicioApi, argumentos),
  desactivar: (...argumentos) => ejecutar('desactivar', PERMISOS_LINEAS_NEGOCIO.desactivar, servicioApiDesactivar, argumentos),
})
