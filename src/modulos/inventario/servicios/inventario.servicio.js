import { modoDemostracionDisponible } from '@/aplicacion/configuracion/demostracion'
import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { crearServicioRecurso, ErrorContratoRecurso } from '@/servicios/recursos'
import { compilarRutaRecurso } from '@/servicios/recursos/construirRutaRecurso'
import { crearErrorRespuestaObsoleta, registrarSolicitudContextual } from '@/servicios/api/gestor-solicitudes'
import { obtenerConfiguracionInventario } from '../configuraciones/recursos-inventario.configuracion'
import { ParteInventarioEscrituraSchema } from '../contratos/inventario.contratos'

const escriturasPendientesPartes = new Set()

export function demostracionInventarioDisponible(recurso, sesionLocal) {
  return import.meta.env.DEV && !import.meta.env.PROD && modoDemostracionDisponible
    && recurso === 'partes' && sesionLocal === true
}

function fallo(recurso, { tipo, estado, claveMensaje }) {
  const error = new Error(`La operación de Inventario no está disponible para el recurso ${recurso}.`)
  error.api = Object.freeze({ tipo, estado, claveMensaje, cancelado: false, reintentable: false })
  return error
}

function sinPermiso(recurso) {
  return fallo(recurso, { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado' })
}

function sinServicio(recurso) {
  return fallo(recurso, { tipo: 'disponibilidad', estado: 503, claveMensaje: 'inventario.servicioNoDisponible' })
}

function mismoId(primero, segundo) {
  return primero != null && segundo != null && String(primero) === String(segundo)
}

function validarEndpointContextual(endpoint) {
  const parametros = compilarRutaRecurso(endpoint).flatMap(({ parametro }) => parametro ? [parametro] : [])
  if (parametros.length !== 2 || !parametros.includes('empresaId') || !parametros.includes('sucursalId')) {
    throw new TypeError('El servicio autorizado de Inventario debe delimitar empresa y sucursal.')
  }
}

/** El endpoint se configura en código cuando se autorice el servicio. Nunca se usa la ruta de la vista. */
export function crearServicioInventario(recurso, endpointAutorizado) {
  const configuracion = obtenerConfiguracionInventario(recurso)
  if (!configuracion) throw new TypeError(`Recurso de Inventario desconocido: ${String(recurso)}.`)

  const endpoint = endpointAutorizado ?? configuracion.endpoint
  const disponible = endpoint !== null
  if (disponible) validarEndpointContextual(endpoint)
  const http = disponible ? crearServicioRecurso({
    recurso: endpoint,
    operaciones: configuracion.operaciones,
  }) : null

  async function leer(operacion, entrada, { signal } = {}) {
    const requisitos = configuracion.requisitosPorOperacion[operacion]
    if (!autorizarEnSesionActual(requisitos)) throw sinPermiso(recurso)
    if (!http) throw sinServicio(recurso)
    const solicitud = registrarSolicitudContextual(signal)
    const { empresaId, sucursalId } = solicitud.marca
    const alcance = { ...requisitos, empresaId, sucursalId }
    const validarVigencia = () => {
      if (solicitud.signal.aborted || !solicitud.sigueVigente()) throw crearErrorRespuestaObsoleta()
    }

    try {
      if (empresaId == null || sucursalId == null || !autorizarEnSesionActual(alcance)) throw sinPermiso(recurso)
      validarVigencia()
      const respuesta = await http[operacion](entrada, {
        segmentos: { empresaId, sucursalId },
        signal: solicitud.signal,
      })
      validarVigencia()
      if (!autorizarEnSesionActual(alcance)) throw sinPermiso(recurso)
      const listar = operacion === 'listar'
      const esquema = configuracion.esquemaRegistro
      const registros = listar && Array.isArray(respuesta.datos) ? respuesta.datos : [respuesta.datos]
      if (listar && !Array.isArray(respuesta.datos)) {
        throw new ErrorContratoRecurso(operacion, respuesta.estado, 'coleccion')
      }

      const validados = registros.map((valor) => {
        const validacion = esquema.safeParse(valor)
        if (!validacion.success) throw new ErrorContratoRecurso(operacion, respuesta.estado, 'registro', validacion.error.issues)
        const registro = validacion.data
        if (!mismoId(registro.empresaId, empresaId) || !mismoId(registro.sucursalId, sucursalId)) {
          throw new ErrorContratoRecurso(operacion, respuesta.estado, 'contexto')
        }
        return registro
      })
      if (!listar && !mismoId(validados[0].id, entrada)) {
        throw new ErrorContratoRecurso(operacion, respuesta.estado, 'identificador')
      }
      return { datos: listar ? validados : validados[0], paginacion: respuesta.paginacion }
    } catch (error) {
      validarVigencia()
      throw error
    } finally {
      solicitud.cerrar()
    }
  }

  const servicio = {
    recurso,
    disponible,
    listar: (parametros, opciones) => leer('listar', parametros, opciones),
    consultar: (id, opciones) => leer('consultar', id, opciones),
  }
  if (import.meta.env.DEV && !import.meta.env.PROD) {
    if (recurso === 'partes' && modoDemostracionDisponible && endpointAutorizado === undefined) {
      const escrituras = new Set(['crear', 'actualizarParcial', 'desactivar'])
      async function ejecutar(operacion, { id, datos, parametros, signal } = {}) {
        const sesion = useAlmacenSesion()
        const escritura = escrituras.has(operacion)
        const permiso = operacion === 'actualizarParcial' ? 'editar' : operacion
        const requisitos = configuracion.requisitosPorOperacion[permiso]
        if (!sesion.modoDemostracionActivo) {
          if (escritura) throw sinServicio(recurso)
          return leer(operacion, id ?? parametros, { signal })
        }
        const solicitud = registrarSolicitudContextual(signal, { tipo: escritura ? 'escritura' : 'lectura' })
        const contexto = solicitud.marca
        const { empresaId, sucursalId } = contexto
        let bloqueo
        try {
          const vigente = () => {
            if (!solicitud.sigueVigente() || solicitud.signal.aborted) throw crearErrorRespuestaObsoleta()
            if (!sesion.modoDemostracionActivo || empresaId == null || sucursalId == null
              || !autorizarEnSesionActual({ ...requisitos, empresaId, sucursalId })
              || !autorizarEnSesionActual(configuracion.requisitosPorOperacion.consultar)) throw sinPermiso(recurso)
          }
          vigente()
          let valores = datos
          if (operacion === 'crear' || operacion === 'actualizarParcial') {
            const validacion = ParteInventarioEscrituraSchema.safeParse(datos)
            if (!validacion.success) throw Object.assign(new Error('Datos técnicos inválidos.'), {
              api: {
                tipo: 'validacion', estado: 422, claveMensaje: 'errores.api.validacion',
                erroresCampos: Object.fromEntries(validacion.error.issues.map(({ path }) => [path.join('.'), ['filtros.valorInvalido']])),
              },
            })
            valores = validacion.data
          }
          if (escritura) {
            const clave = JSON.stringify([contexto.generacionSesion, empresaId, sucursalId, id ?? valores])
            if (escriturasPendientesPartes.has(clave)) throw fallo(recurso, {
              tipo: 'conflicto', estado: 409, claveMensaje: 'inventario.partes.operacionEnCurso',
            })
            escriturasPendientesPartes.add(clave)
            bloqueo = clave
          }
          const { partesDemostracionAdaptador } = await import('@/desarrollo/inventario/partes.adaptador')
          vigente()
          if (operacion === 'listar') return partesDemostracionAdaptador.listar(contexto, parametros)
          if (operacion === 'crear') return partesDemostracionAdaptador.crear(contexto, valores)
          return partesDemostracionAdaptador[operacion](contexto, id, valores)
        } finally {
          if (bloqueo !== undefined) escriturasPendientesPartes.delete(bloqueo)
          solicitud.cerrar()
        }
      }
      Object.assign(servicio, {
        listar: (parametros, opciones) => ejecutar('listar', { parametros, signal: opciones?.signal }),
        consultar: (id, opciones) => ejecutar('consultar', { id, signal: opciones?.signal }),
        crear: (datos, opciones) => ejecutar('crear', { datos, signal: opciones?.signal }),
        actualizarParcial: (id, datos, opciones) => ejecutar('actualizarParcial', { id, datos, signal: opciones?.signal }),
        desactivar: (id, opciones) => ejecutar('desactivar', { id, signal: opciones?.signal }),
      })
    }
  }
  return Object.freeze(servicio)
}
