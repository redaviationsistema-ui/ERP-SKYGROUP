import { getActivePinia } from 'pinia'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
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

function obtenerContextoDemostracion() {
  if (!import.meta.env.DEV || import.meta.env.PROD || import.meta.env.VITE_MODO_DEMOSTRACION !== 'true') return null
  const pinia = getActivePinia()
  if (!pinia) return null
  const sesion = useAlmacenSesion(pinia)
  if (!sesion.modoDemostracionActivo) return null
  const contexto = sesion.contextoEmpresarial
  if (!sesion.roles?.includes('Administrador de demostración') || !contexto?.empresaId || !contexto?.sucursalId) {
    throw Object.assign(new Error('La sesión local requiere identidad y contexto empresarial confirmados.'), {
      api: { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado', erroresCampos: {} },
    })
  }
  return Object.freeze({
    empresaId: contexto.empresaId,
    sucursalId: contexto.sucursalId,
    zonaHoraria: contexto.zonaHoraria,
    usuarioId: sesion.usuarioActual?.id,
  })
}

async function ejecutar(operacion, permiso, servicioProductivo, argumentos) {
  if (import.meta.env.DEV && !import.meta.env.PROD) {
    const contexto = obtenerContextoDemostracion()
    if (contexto) {
      const { autorizarEnSesionActual } = await import('@/compartido/composables/useAutorizacion')
      if (!autorizarEnSesionActual({ permiso, alcanceEmpresarial: 'empresa', requiereContextoEmpresarial: true })) {
        throw Object.assign(new Error('La operación requiere autorización explícita para líneas de negocio.'), {
          api: { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado', erroresCampos: {} },
        })
      }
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
        const adaptador = lineasNegocioDemostracionAdaptador
        if (operacion === 'listar') return adaptador.listar(contexto, argumentos[0], argumentos[1])
        if (operacion === 'consultar') return adaptador.consultar(contexto, argumentos[0], argumentos[1])
        if (operacion === 'crear') return adaptador.crear(contexto, argumentos[0], argumentos[1])
        if (operacion === 'actualizarParcial') return adaptador.actualizar(contexto, argumentos[0], argumentos[1], argumentos[2])
        if (operacion === 'desactivar') return adaptador.desactivar(contexto, argumentos[0], argumentos[1])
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
