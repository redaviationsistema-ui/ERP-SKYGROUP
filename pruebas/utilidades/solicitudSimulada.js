import axios, { AxiosError, CanceledError } from 'axios'
import { clienteApi } from '@/servicios/api/cliente'
import {
  crearErrorApiSimulado,
  crearRespuestaApiSimulada,
  esErrorApiSimulado,
  esRespuestaApiSimulada,
} from './respuestaApiSimulada'

/** Instala un adaptador Axios controlado y registra solicitudes para aserciones unitarias. */
export function crearSolicitudSimulada({ cliente = clienteApi, respuestas = [] } = {}) {
  const adaptadorOriginal = cliente.defaults.adapter
  const colaRespuestas = [...respuestas]
  const solicitudes = []
  let instalada = true

  async function adaptador(configuracion) {
    const solicitud = Object.freeze({
      metodo: configuracion.method?.toUpperCase(),
      ruta: configuracion.url,
      parametros: configuracion.params,
      cuerpo: configuracion.data,
      cabeceras: configuracion.headers?.toJSON?.() ?? { ...configuracion.headers },
      senal: configuracion.signal,
      configuracion,
    })
    solicitudes.push(solicitud)
    if (configuracion.signal?.aborted) throw new CanceledError(null, configuracion)

    const siguiente = colaRespuestas.shift() ?? crearRespuestaApiSimulada()
    if (esErrorApiSimulado(siguiente)) {
      if (siguiente.tipo === 'cancelacion') throw new CanceledError(null, configuracion)
      if (siguiente.tipo === 'tiempo') throw new AxiosError('timeout of request exceeded', AxiosError.ECONNABORTED, configuracion)
      throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, configuracion)
    }
    if (siguiente instanceof Error) throw siguiente

    const controlada = esRespuestaApiSimulada(siguiente)
      ? siguiente
      : crearRespuestaApiSimulada(siguiente)
    const respuesta = {
      data: controlada.cuerpo,
      status: controlada.estado,
      statusText: controlada.estadoTexto,
      headers: controlada.cabeceras,
      config: configuracion,
      request: {},
    }
    if (controlada.estado < 200 || controlada.estado >= 300) {
      throw new AxiosError(`Request failed with status code ${controlada.estado}`, AxiosError.ERR_BAD_RESPONSE, configuracion, {}, respuesta)
    }
    return respuesta
  }

  cliente.defaults.adapter = adaptador

  return {
    solicitudes,
    adaptador,
    responder(respuesta) { colaRespuestas.push(respuesta) },
    restaurar() {
      if (!instalada) return
      cliente.defaults.adapter = adaptadorOriginal
      instalada = false
    },
  }
}

export { crearErrorApiSimulado, crearRespuestaApiSimulada }
