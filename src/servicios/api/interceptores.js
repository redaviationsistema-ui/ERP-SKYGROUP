import axios from 'axios'
import { normalizarErrorApi } from './errores'
import { crearErrorRespuestaObsoleta, finalizarSolicitudAxios, registrarSolicitudAxios } from './gestor-solicitudes'

const registros = new WeakMap()

function esFormData(datos) {
  return typeof FormData !== 'undefined' && datos instanceof FormData
}

function prepararSolicitud(configuracion) {
  const cabeceras = configuracion.headers
  cabeceras?.set?.('Accept', cabeceras.get('Accept') || 'application/json')

  if (cabeceras && !cabeceras.set) {
    cabeceras.Accept ||= 'application/json'
  }

  if (esFormData(configuracion.data)) {
    if (typeof cabeceras?.setContentType === 'function') cabeceras.setContentType(false)
    else if (typeof cabeceras?.set === 'function') cabeceras.set('Content-Type', false)
    else if (cabeceras) {
      delete cabeceras['Content-Type']
      delete cabeceras['content-type']
    }
  } else if (configuracion.data !== undefined && configuracion.data !== null) {
    const esCuerpoBinario = typeof Blob !== 'undefined' && configuracion.data instanceof Blob
    if (!esCuerpoBinario && !cabeceras?.get?.('Content-Type') && !cabeceras?.['Content-Type']) {
      cabeceras?.set?.('Content-Type', 'application/json')
      if (cabeceras && !cabeceras.set) cabeceras['Content-Type'] = 'application/json'
    }
  }
  return configuracion
}

/** Registra una sola pareja de interceptores por instancia y permite retirarla. */
export function registrarInterceptores(instanciaAxios) {
  const existentes = registros.get(instanciaAxios)
  if (existentes) return existentes.retirar

  const idSolicitud = instanciaAxios.interceptors.request.use((configuracion) => prepararSolicitud(registrarSolicitudAxios(configuracion)))
  const idRespuesta = instanciaAxios.interceptors.response.use(
    (respuesta) => {
      const { vigente } = finalizarSolicitudAxios(respuesta.config)
      if (!vigente) throw crearErrorRespuestaObsoleta()
      return respuesta
    },
    (error) => {
      finalizarSolicitudAxios(error?.config, error)
      if (axios.isAxiosError(error) || error instanceof Error) {
        error.api = normalizarErrorApi(error)
      }
      return Promise.reject(error)
    },
  )

  let activo = true
  const retirar = () => {
    if (!activo) return
    activo = false
    instanciaAxios.interceptors.request.eject(idSolicitud)
    instanciaAxios.interceptors.response.eject(idRespuesta)
    registros.delete(instanciaAxios)
  }
  registros.set(instanciaAxios, { retirar })
  return retirar
}

export { prepararSolicitud }
