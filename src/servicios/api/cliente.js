import axios from 'axios'
import { configuracionEntorno } from '@/aplicacion/configuracion/entorno'
import { registrarInterceptores } from './interceptores'

/** Instancia única de Axios para la API empresarial. No envía solicitudes al importarse. */
export const clienteApi = axios.create({
  ...(configuracionEntorno.urlApi ? { baseURL: configuracionEntorno.urlApi } : {}),
  timeout: configuracionEntorno.tiempoEspera,
  headers: { Accept: 'application/json' },
  withCredentials: false,
})

export const retirarInterceptoresApi = registrarInterceptores(clienteApi)
