import { afterEach, expect, it } from 'vitest'
import { z } from 'zod'
import { crearServicioRecurso, ErrorContratoRecurso } from '@/servicios/recursos'
import { crearErrorApiSimulado, crearRespuestaApiSimulada, crearSolicitudSimulada } from '../utilidades/solicitudSimulada'

let simulacion
function simular(...respuestas) {
  simulacion = crearSolicitudSimulada({ respuestas })
  return simulacion.solicitudes
}

afterEach(() => simulacion?.restaurar())

it('usa la infraestructura HTTP para las seis operaciones y conserva cuerpo, estado y opciones', async () => {
  const registro = Object.freeze({ importe: 0, activo: false, descripcion: '' })
  const solicitudes = simular(
    { cuerpo: [] }, { cuerpo: { data: 'atributo del registro', ...registro } }, { estado: 201, cuerpo: registro },
    { estado: 204, cuerpo: '' }, { cuerpo: registro }, { estado: 204, cuerpo: '' },
  )
  const servicio = crearServicioRecurso({ recurso: '/registros' })
  expect(solicitudes).toHaveLength(0)
  const signal = new AbortController().signal
  const parametros = { page: 2, search: 'á', filtros: { activo: false }, sort: '-fecha' }
  await expect(servicio.listar(parametros, { signal, timeout: 123, withCredentials: true })).resolves.toMatchObject({ estado: 200, datos: [] })
  await expect(servicio.consultar(0, { params: { detalle: true } })).resolves.toMatchObject({ datos: { data: 'atributo del registro' } })
  await expect(servicio.crear(registro)).resolves.toMatchObject({ estado: 201, datos: registro })
  await expect(servicio.actualizar('a', registro)).resolves.toMatchObject({ estado: 204, datos: null })
  await expect(servicio.actualizarParcial('b', registro)).resolves.toMatchObject({ estado: 200, datos: registro })
  await expect(servicio.eliminar('b')).resolves.toMatchObject({ estado: 204, datos: null })
  expect(solicitudes.map(({ metodo, ruta }) => [metodo, ruta])).toEqual([
    ['GET', 'registros'], ['GET', 'registros/0'], ['POST', 'registros'], ['PUT', 'registros/a'],
    ['PATCH', 'registros/b'], ['DELETE', 'registros/b'],
  ])
  expect(solicitudes[0]).toMatchObject({ parametros, senal: signal, configuracion: { timeout: 123, withCredentials: false } })
  expect(solicitudes[1].parametros).toEqual({ detalle: true })
  for (const indice of [2, 3, 4]) expect(JSON.parse(solicitudes[indice].cuerpo)).toEqual(registro)
})

it('resuelve recursos anidados y rutas personalizadas con segmentos codificados', async () => {
  const solicitudes = simular({ cuerpo: [] }, { cuerpo: { data: { id: 'área norte' }, meta: { version: 1 }, extra: true } })
  const servicio = crearServicioRecurso({
    recurso: 'organizaciones/:organizacion/recursos',
    operaciones: ['listar', 'consultar'],
    rutas: { consultar: 'organizaciones/:organizacion/detalle/:id' },
    respuestas: { consultar: 'envuelta' },
  })
  const segmentos = Object.freeze({ organizacion: 'e57b1851-f76c-409f-8cb7-9312a91dc36c' })
  await servicio.listar(undefined, { segmentos, params: { page: 1 } })
  await expect(servicio.consultar('área norte', { segmentos })).resolves.toMatchObject({
    datos: { id: 'área norte' }, metadatos: { version: 1 }, cuerpo: { extra: true },
  })
  expect(solicitudes[1].ruta).toBe('organizaciones/' + segmentos.organizacion + '/detalle/%C3%A1rea%20norte')
  expect(solicitudes[0].parametros).toEqual({ page: 1 })
  expect(Object.keys(servicio)).toEqual(['listar', 'consultar'])
  expect(() => servicio.listar()).toThrow(/segmento/)
})

it.each(['', ' ', 'https://example.test/ruta', '//example.test/ruta', 'base/../otro', 'base/./otro', 'base//otro', 'base?x=1', 'base#x', 'base/%2e', 'base\\otro', 'base/:id'])(
  'rechaza la plantilla %s al crear el servicio',
  (recurso) => { expect(() => crearServicioRecurso({ recurso })).toThrow(TypeError) },
)

it('rechaza configuraciones y segmentos ambiguos antes de enviar solicitudes', () => {
  const solicitudes = simular()
  for (const opciones of [{ operaciones: ['ejecutar'] }, { esquemaRegistro: {} }, { rutas: { consultar: 'detalle' } }, { respuestas: { listar: 'otro' } }]) {
    expect(() => crearServicioRecurso({ recurso: 'registros', ...opciones })).toThrow(TypeError)
  }
  const servicio = crearServicioRecurso({ recurso: 'registros' })
  for (const id of [undefined, null, NaN, Infinity, -1, 1.5, 2 ** 53, '', '.', '..', 'a/b', 'a\\b', '%2F', ' x', 'x?y', 'x#y']) {
    expect(() => servicio.consultar(id)).toThrow(TypeError)
  }
  expect(solicitudes).toHaveLength(0)
})

it('conserva paginación API Resource y Laravel con enlaces de lista', async () => {
  const meta = { current_page: 2, last_page: 3, per_page: 1, total: 3 }
  const cuerpo = { data: [{ id: 2 }], meta, links: { next: '/registros?page=3' }, aviso: 'info' }
  const nativa = { data: [], current_page: 1, per_page: 10, last_page: 1, total: 0, from: null, to: null, links: [{ active: true }] }
  simular(crearRespuestaApiSimulada({ cuerpo, cabeceras: { 'x-request-id': 'req-1' } }), { cuerpo: nativa })
  const servicio = crearServicioRecurso({ recurso: 'registros' })
  await expect(servicio.listar()).resolves.toMatchObject({
    datos: cuerpo.data, estado: 200, metadatos: meta, enlaces: cuerpo.links,
    cuerpo, identificadorSolicitud: 'req-1', paginacion: { tipo: 'completa', paginaActual: 2, total: 3 },
  })
  const resultado = await servicio.listar()
  expect(resultado).toMatchObject({ enlaces: nativa.links, paginacion: { total: 0 }, cuerpo: nativa })
  expect(resultado.paginacion.desde).toBeUndefined()
})

it('valida colecciones y registros sin aplicar transformaciones ni exponer datos en errores', async () => {
  const registro = { id: 7, adicional: true }
  simular({ cuerpo: [registro] }, { cuerpo: { id: 'privado' } }, { cuerpo: {} }, { cuerpo: { data: [] } })
  const servicio = crearServicioRecurso({
    recurso: 'registros',
    esquemaRegistro: z.object({ id: z.coerce.number() }).refine(async ({ id }) => id === 7),
    esquemaColeccion: z.array(z.unknown()).min(1),
    respuestas: { crear: 'envuelta' },
  })
  await expect(servicio.listar()).resolves.toMatchObject({ datos: [registro] })
  await expect(servicio.consultar(7)).rejects.toMatchObject({ name: 'ErrorContratoRecurso', parte: 'registro', incidencias: ['invalid_type'] })
  await expect(servicio.crear({})).rejects.toMatchObject({ parte: 'envoltura' })
  await expect(servicio.listar()).rejects.toBeInstanceOf(ErrorContratoRecurso)
})

it.each([400, 401, 403, 404, 409, 422, 429, 500])('propaga HTTP %s sin reintentar', async (estado) => {
  const solicitudes = simular({ estado, cuerpo: { errors: { nombre: ['Inválido'] } } })
  const servicio = crearServicioRecurso({ recurso: 'registros' })
  await expect(servicio.actualizarParcial('id', {})).rejects.toMatchObject({
    api: { estado, erroresCampos: { nombre: ['Inválido'] }, reintentable: false },
  })
  expect(solicitudes).toHaveLength(1)
})

it.each([['cancelacion', true], ['tiempo', false], ['red', false]])('propaga %s sin reintentar escrituras', async (tipo, cancelado) => {
  const solicitudes = simular(crearErrorApiSimulado(tipo))
  const servicio = crearServicioRecurso({ recurso: 'registros' })
  await expect(servicio.eliminar(0)).rejects.toMatchObject({ api: { cancelado, reintentable: false } })
  expect(solicitudes).toHaveLength(1)
  const controlador = new AbortController()
  controlador.abort()
  await expect(servicio.crear({}, { signal: controlador.signal })).rejects.toMatchObject({ api: { cancelado: true } })
  expect(solicitudes).toHaveLength(1)
})

it('mantiene el prefijo configurado y conserva una respuesta DELETE 200', async () => {
  const solicitud = simular({ cuerpo: { eliminado: true } })
  const servicio = crearServicioRecurso({ recurso: 'registros', operaciones: ['eliminar'] })
  await expect(servicio.eliminar('id-con-guion')).resolves.toMatchObject({ estado: 200, datos: { eliminado: true } })
  const { clienteApi } = await import('@/servicios/api/cliente')
  const uri = clienteApi.getUri({ ...solicitud[0].configuracion, baseURL: 'https://api.example.test/api/v1' })
  expect(uri).toBe('https://api.example.test/api/v1/registros/id-con-guion')
})
