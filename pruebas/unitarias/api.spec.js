import { afterEach, describe, expect, it, vi } from 'vitest'
import axios from 'axios'
import { leerConfiguracionEntorno } from '@/aplicacion/configuracion/entorno'
import {
  ColeccionApiSchema,
  validarErrorApi,
  validarRespuestaExitosa,
} from '@/compartido/contratos/api.contratos'
import { interpretarPaginacion } from '@/compartido/contratos/paginacion.contratos'
import { clienteApi } from '@/servicios/api/cliente'
import { registrarInterceptores } from '@/servicios/api/interceptores'
import {
  actualizar,
  actualizarParcial,
  crear,
  descargarArchivo,
  eliminar,
  enviarFormulario,
  obtener,
  normalizarErrorApi,
} from '@/servicios/api'

const adaptadorOriginal = clienteApi.defaults.adapter
const baseOriginal = clienteApi.defaults.baseURL

afterEach(() => {
  clienteApi.defaults.adapter = adaptadorOriginal
  clienteApi.defaults.baseURL = baseOriginal
})

function responderCon(adaptador) {
  clienteApi.defaults.adapter = async (configuracion) => adaptador(configuracion, {
    status: 200,
    statusText: 'OK',
    headers: {},
    request: {},
  })
}

describe('configuración HTTP pública', () => {
  it('valida URLs absolutas y rutas raíz, y conserva el prefijo de versión', () => {
    expect(leerConfiguracionEntorno({ VITE_API_URL: 'https://api.ejemplo.test/api/v1/', MODE: 'production' })).toMatchObject({
      urlApi: 'https://api.ejemplo.test/api/v1',
      apiConfigurada: true,
      produccion: true,
      valida: true,
    })
    expect(leerConfiguracionEntorno({ VITE_API_URL: '/api/v1/' }).urlApi).toBe('/api/v1')
    expect(leerConfiguracionEntorno({ VITE_API_URL: '/api/%2e%2e/otro' }).valida).toBe(false)
    expect(leerConfiguracionEntorno({ VITE_API_URL: '/api/v1?tenant=externo' }).valida).toBe(false)
    expect(leerConfiguracionEntorno({ VITE_API_URL: 'http://usuario:clave@api.test/v1' }).valida).toBe(false)
    expect(leerConfiguracionEntorno({ VITE_API_URL: '//api.test/v1' }).valida).toBe(false)
  })

  it('valida timeout positivo y no inventa URL local en producción', () => {
    const configuracion = leerConfiguracionEntorno({ MODE: 'production', VITE_API_TIMEOUT: '0' })
    expect(configuracion.urlApi).toBe('')
    expect(configuracion.apiConfigurada).toBe(false)
    expect(configuracion.produccion).toBe(true)
    expect(configuracion.tiempoEspera).toBe(30_000)
    expect(configuracion.errores).toHaveLength(1)
  })

  it('expone una única instancia Axios configurada sin credenciales automáticas', () => {
    expect(clienteApi).toBeDefined()
    expect(clienteApi.defaults.timeout).toBeGreaterThan(0)
    expect(clienteApi.defaults.withCredentials).toBe(false)
  })
})

describe('servicios HTTP centralizados', () => {
  it('envía GET con parámetros, señal y cabeceras permitidas', async () => {
    const controlador = new AbortController()
    let capturada
    responderCon((configuracion) => {
      capturada = configuracion
      return { data: { data: [] }, status: 200 }
    })

    const respuesta = await obtener('/clientes', {
      params: { pagina: 2 },
      signal: controlador.signal,
      headers: { 'X-Request-ID': 'req-1', Authorization: 'no-permitido' },
      baseURL: 'https://externo.test/',
    })

    expect(respuesta.data).toEqual({ data: [] })
    expect(capturada.url).toBe('clientes')
    expect(capturada.params).toEqual({ pagina: 2 })
    expect(capturada.signal).toBe(controlador.signal)
    expect(capturada.headers.get('X-Request-ID')).toBe('req-1')
    expect(capturada.headers.get('Authorization')).toBeUndefined()
    expect(capturada.baseURL).toBe(baseOriginal)
  })

  it('conserva las respuestas JSON, los estados y los metadatos sin exigir data', async () => {
    responderCon(() => ({ data: { mensaje: 'Sin sobre estándar' }, status: 202, headers: { 'x-request-id': 'req-2' } }))
    const respuesta = await obtener('estado')
    expect(respuesta.status).toBe(202)
    expect(respuesta.data).toEqual({ mensaje: 'Sin sobre estándar' })
    expect(respuesta.headers.get('x-request-id')).toBe('req-2')
  })

  it('admite respuestas HTTP 204 sin contenido', async () => {
    responderCon(() => ({ data: '', status: 204, statusText: 'No Content' }))
    const respuesta = await eliminar('clientes/1')
    expect(respuesta.status).toBe(204)
    expect(respuesta.data).toBe('')
  })

  it('descarga respuestas Blob', async () => {
    const archivo = new Blob(['contenido'], { type: 'application/pdf' })
    responderCon((configuracion) => ({ data: archivo, status: 200, config: configuracion }))
    const respuesta = await descargarArchivo('documentos/1')
    expect(respuesta.config.responseType).toBe('blob')
    expect(respuesta.data).toBe(archivo)
  })

  it('envía FormData sin forzar Content-Type JSON', async () => {
    const formulario = new FormData()
    formulario.append('nombre', 'archivo')
    let capturada
    responderCon((configuracion) => {
      capturada = configuracion
      return { data: { recibido: true }, status: 201 }
    })
    await enviarFormulario('archivos', formulario)
    expect(capturada.data).toBe(formulario)
    expect(capturada.headers.get('Content-Type')).not.toBe('application/json')
    expect(capturada.headers.get('Content-Type')).not.toBe('application/x-www-form-urlencoded')
  })

  it('limita las rutas a la API configurada', async () => {
    expect(() => obtener('https://externo.test/clientes')).toThrow(/rutas de la API configurada/)
    expect(() => obtener('../otro')).toThrow(/salir de su prefijo/)
    expect(() => obtener('//externo.test')).toThrow(/rutas de la API configurada/)
  })

  it('cubre métodos empresariales JSON sin reintentar escrituras', async () => {
    const llamadas = []
    responderCon((configuracion) => {
      llamadas.push([configuracion.method, configuracion.data, configuracion.headers.get('Content-Type')])
      return { data: {}, status: 200 }
    })
    await crear('recursos', { nombre: 'A' })
    await actualizar('recursos/1', { nombre: 'B' })
    await actualizarParcial('recursos/1', { nombre: 'C' })
    expect(llamadas.map(([metodo]) => metodo)).toEqual(['post', 'put', 'patch'])
    expect(llamadas.map(([, , tipoContenido]) => tipoContenido)).toEqual([
      'application/json', 'application/json', 'application/json',
    ])
  })
})

describe('normalización de errores API', () => {
  it.each([
    [400, 'solicitud'], [401, 'autenticacion'], [403, 'acceso'], [404, 'recurso'],
    [408, 'tiempo'], [409, 'conflicto'], [419, 'sesion'], [422, 'validacion'],
    [429, 'limite'], [500, 'servidor'], [502, 'disponibilidad'], [503, 'disponibilidad'], [504, 'disponibilidad'],
  ])('clasifica HTTP %i como %s', (status, tipo) => {
    expect(normalizarErrorApi({ response: { status, data: {}, headers: {} }, config: { method: 'get' } }).tipo).toBe(tipo)
  })

  it('conserva errores Laravel 422 por campo y request id, sin exponer el mensaje como traducción', () => {
    const normalizado = normalizarErrorApi({
      response: {
        status: 422,
        data: { message: 'The given data was invalid.', errors: { correo: ['El correo es obligatorio.'] } },
        headers: { 'x-request-id': 'laravel-123' },
      },
      config: { method: 'post' },
    })
    expect(normalizado).toMatchObject({
      tipo: 'validacion',
      estado: 422,
      claveMensaje: 'errores.api.validacion',
      mensajeServidor: 'The given data was invalid.',
      erroresCampos: { correo: ['El correo es obligatorio.'] },
      identificadorSolicitud: 'laravel-123',
      reintentable: false,
    })
    expect(validarErrorApi(normalizado).success).toBe(true)
  })

  it('distingue red, timeout, cancelación y respuestas inesperadas', () => {
    expect(normalizarErrorApi({ message: 'Network Error', config: { method: 'get' } })).toMatchObject({ tipo: 'conexion', reintentable: true })
    expect(normalizarErrorApi({ code: 'ECONNABORTED', config: { method: 'post' } })).toMatchObject({ tipo: 'tiempo', reintentable: false })
    expect(normalizarErrorApi(new axios.CanceledError())).toMatchObject({ tipo: 'cancelacion', cancelado: true, reintentable: false })
    expect(normalizarErrorApi(new Error('Fallo en el código cliente'))).toMatchObject({ tipo: 'inesperado', reintentable: false })
    expect(normalizarErrorApi({ response: { status: 418, data: null, headers: {} } }).tipo).toBe('inesperado')
  })
})

describe('contratos y paginación', () => {
  it('valida respuestas flexibles y colecciones de API Resources', () => {
    expect(validarRespuestaExitosa({ data: { id: 1 }, meta: { origen: 'api' } }).success).toBe(true)
    expect(ColeccionApiSchema.safeParse({ data: [], links: {}, meta: {} }).success).toBe(true)
  })

  it('interpreta paginación Laravel completa sin perder registros ni enlaces', () => {
    expect(interpretarPaginacion({
      data: { data: [{ id: 1 }], links: { next: '/clientes?page=2' }, meta: { current_page: 1, per_page: 10, total: 21, last_page: 3, from: 1, to: 10 } },
    })).toMatchObject({ tipo: 'completa', paginaActual: 1, porPagina: 10, total: 21, ultimaPagina: 3, desde: 1, hasta: 10, registros: [{ id: 1 }] })
  })

  it('distingue simple, cursor y ausencia de totales proporcionados', () => {
    expect(interpretarPaginacion({ data: [{ id: 1 }], current_page: 2, per_page: 10, next_page_url: '/?page=3' })).toMatchObject({ tipo: 'simple', total: undefined, ultimaPagina: undefined })
    expect(interpretarPaginacion({ data: [{ id: 2 }], next_cursor: 'abc', per_page: 10 }).tipo).toBe('cursor')
    expect(interpretarPaginacion({ data: [], next_cursor: null, prev_cursor: null, per_page: 10 }).tipo).toBe('cursor')
    expect(interpretarPaginacion({ data: [{ id: 3 }] })).toMatchObject({ tipo: 'sin-paginacion', total: undefined, registros: [{ id: 3 }] })
  })
})

describe('interceptores', () => {
  it('evita registrar duplicados y permite retirar y volver a registrar', async () => {
    const instancia = axios.create()
    const espiarSolicitud = vi.spyOn(instancia.interceptors.request, 'use')
    const retirar = registrarInterceptores(instancia)
    expect(registrarInterceptores(instancia)).toBe(retirar)
    expect(espiarSolicitud).toHaveBeenCalledTimes(1)
    retirar()
    registrarInterceptores(instancia)
    expect(espiarSolicitud).toHaveBeenCalledTimes(2)
  })
})
