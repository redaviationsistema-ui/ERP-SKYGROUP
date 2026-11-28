import { afterEach, expect, it, vi } from 'vitest'
import { effectScope, ref } from 'vue'
import { z } from 'zod'
import { crearServicioRecurso } from '@/servicios/recursos'
import { useColeccion } from '@/compartido/composables/useColeccion'
import { useRegistro } from '@/compartido/composables/useRegistro'
import { useMutacionesRecurso } from '@/compartido/composables/useMutacionesRecurso'
import { useSeleccionRegistros } from '@/compartido/composables/useSeleccionRegistros'
import { useRecurso } from '@/compartido/composables/useRecurso'
import { crearErrorApiSimulado, crearSolicitudSimulada } from '../utilidades/solicitudSimulada'

let simulacion
const servicio = (configuracion) => crearServicioRecurso({ recurso: 'registros', ...configuracion })
function simular(...respuestas) {
  simulacion = crearSolicitudSimulada({ respuestas })
  return simulacion.solicitudes
}
afterEach(() => simulacion?.restaurar())

function diferida() {
  let resolver
  const promesa = new Promise((resolve) => { resolver = resolve })
  return { promesa, resolver }
}

it('carga explícitamente, conserva parámetros y distingue vacío de error y de inactividad', async () => {
  const solicitudes = simular(
    { cuerpo: { data: [{ id: 0 }], meta: { total: 5, last_page: 5, current_page: 1 }, links: { next: '/registros?page=2' } } },
    { cuerpo: [] },
    { estado: 500 },
  )
  const iniciales = { page: 1, filtro: { activo: false, texto: '', id: 0 } }
  const coleccion = useColeccion(servicio(), { parametrosIniciales: iniciales })
  expect(solicitudes).toHaveLength(0)
  expect(coleccion.estaVacia.value).toBe(false)
  iniciales.filtro.id = 2
  await coleccion.cargar()
  expect(coleccion.registros.value).toEqual([{ id: 0 }])
  expect(coleccion.paginacion.value.total).toBe(5)
  expect(coleccion.metadatos.value.current_page).toBe(1)
  expect(solicitudes[0].parametros.filtro).toEqual({ activo: false, texto: '', id: 0 })
  coleccion.cambiarParametros({ page: 2 }, { parcial: true })
  expect(solicitudes).toHaveLength(1)
  const recarga = coleccion.recargar()
  expect(coleccion.registros.value).toEqual([{ id: 0 }])
  await recarga
  expect(coleccion.estaVacia.value).toBe(true)
  expect(coleccion.paginacion.value.total).toBeUndefined()
  await coleccion.cargar()
  expect(coleccion.estaVacia.value).toBe(false)
  expect(coleccion.error.value.estado).toBe(500)
  coleccion.restablecer()
  expect(coleccion.parametros.value).toEqual({ page: 1, filtro: { activo: false, texto: '', id: 0 } })
})

it('cancela consultas obsoletas al cambiar parámetros y al desmontar el ámbito', async () => {
  const anterior = diferida()
  const actual = diferida()
  const ultima = diferida()
  const listar = vi.fn().mockReturnValueOnce(anterior.promesa).mockReturnValueOnce(actual.promesa).mockReturnValueOnce(ultima.promesa)
  const ambito = effectScope()
  const coleccion = ambito.run(() => useColeccion({ listar }, { conservarDatosDuranteCarga: false }))
  const primera = coleccion.cargar()
  coleccion.cambiarParametros({ q: 'vigente' })
  expect(listar.mock.calls[0][1].signal.aborted).toBe(true)
  const segunda = coleccion.cargar()
  actual.resolver({ datos: [{ id: 2 }] })
  await segunda
  anterior.resolver({ datos: [{ id: 1 }] })
  await primera
  expect(coleccion.registros.value).toEqual([{ id: 2 }])
  const tercera = coleccion.recargar()
  expect(coleccion.registros.value).toEqual([])
  ambito.stop()
  expect(listar.mock.calls[2][1].signal.aborted).toBe(true)
  ultima.resolver({ datos: [{ id: 3 }] })
  await tercera
  await coleccion.cargar()
  expect(coleccion.estado.value).toBe('cancelado')
  expect(listar).toHaveBeenCalledTimes(3)
})

it('consulta cero y texto, limpia el registro anterior y conserva un 404', async () => {
  const solicitudes = simular({ cuerpo: { id: 0 } }, { estado: 404 }, { cuerpo: { id: 'slug' } })
  const registro = useRegistro(servicio())
  expect(solicitudes).toHaveLength(0)
  await registro.consultar(0)
  expect(registro.identificador.value).toBe(0)
  const cambio = registro.consultar('slug', { params: { detalle: true } })
  expect(registro.registro.value).toBeNull()
  await cambio
  expect(registro.error.value.estado).toBe(404)
  await registro.recargar()
  expect(registro.registro.value).toEqual({ id: 'slug' })
  expect(solicitudes.map(({ ruta }) => ruta)).toEqual(['registros/0', 'registros/slug', 'registros/slug'])
  expect(solicitudes[2].parametros).toEqual({ detalle: true })
  registro.restablecer()
  await registro.recargar()
  expect(registro.identificador.value).toBeNull()
  expect(solicitudes).toHaveLength(3)
})

it('una consulta individual nunca aplica la respuesta de un identificador anterior', async () => {
  const diferido = diferida()
  const consultar = vi.fn().mockReturnValueOnce(diferido.promesa).mockResolvedValueOnce({ datos: { id: 2 } })
  const registro = useRegistro({ consultar })
  const anterior = registro.consultar(0)
  await registro.consultar(2)
  diferido.resolver({ datos: { id: 0 } })
  await anterior
  expect(consultar.mock.calls[0][1].signal.aborted).toBe(true)
  expect(registro.registro.value).toEqual({ id: 2 })
})

it('propaga métodos, 204, 422 por campo y 409, y permite limpiar errores', async () => {
  const errores = { 'lineas.0.nombre': ['Requerido', 'Inválido'] }
  const solicitudes = simular(
    { estado: 201, cuerpo: { id: 0 } }, { estado: 422, cuerpo: { errors: errores } },
    { estado: 409 }, { estado: 204, cuerpo: '' },
  )
  const mutaciones = useMutacionesRecurso(servicio())
  const datos = Object.freeze({ visible: false })
  await mutaciones.crear(datos)
  expect(mutaciones.resultado.value.estado).toBe(201)
  await mutaciones.actualizar(0, datos)
  expect(mutaciones.erroresCampos.value).toEqual(errores)
  mutaciones.limpiarError()
  expect(mutaciones.error.value).toBeNull()
  await mutaciones.actualizarParcial(0, datos)
  expect(mutaciones.error.value.estado).toBe(409)
  await mutaciones.eliminar(0)
  expect(mutaciones.resultado.value).toMatchObject({ estado: 204, datos: null })
  expect(mutaciones.identificadorActual.value).toBe(0)
  expect(solicitudes.map(({ metodo }) => metodo)).toEqual(['POST', 'PUT', 'PATCH', 'DELETE'])
  expect(useMutacionesRecurso(servicio({ operaciones: ['crear'] })).eliminar).toBeUndefined()
})

it('bloquea simultaneidad y distingue timeout o cancelación de una escritura confirmada', async () => {
  const solicitudes = simular(crearErrorApiSimulado('tiempo'), crearErrorApiSimulado('cancelacion'))
  const mutaciones = useMutacionesRecurso(servicio())
  const primera = mutaciones.crear({})
  expect(mutaciones.guardando.value).toBe(true)
  const duplicada = mutaciones.eliminar(0)
  await Promise.all([primera, duplicada])
  expect(mutaciones.incertidumbre.value).toBe(true)
  expect(mutaciones.resultado.value).toBeNull()
  expect(solicitudes).toHaveLength(1)
  await mutaciones.eliminar(0)
  expect(mutaciones.estado.value).toBe('cancelado')
  expect(mutaciones.incertidumbre.value).toBe(true)
  expect(solicitudes).toHaveLength(2)
  const controlador = new AbortController()
  controlador.abort()
  await mutaciones.crear({}, { signal: controlador.signal })
  expect(mutaciones.incertidumbre.value).toBe(false)
  expect(solicitudes).toHaveLength(2)
})

it('distingue errores de contrato del recurso de errores HTTP', async () => {
  simular({ cuerpo: { id: false } })
  const registro = useRegistro(servicio({ esquemaRegistro: z.object({ id: z.number() }) }))
  await registro.consultar(0)
  expect(registro.error.value).toMatchObject({ tipo: 'contrato', estado: 200, parte: 'registro' })
})

it('selecciona solo identificadores válidos de la página y conserva su tipo', () => {
  const pagina = ref([{ clave: 0 }, { clave: '0' }, { clave: '0' }, { clave: false }])
  const seleccion = useSeleccionRegistros(pagina, { obtenerIdentificador: ({ clave }) => clave })
  seleccion.seleccionar(0)
  expect(seleccion.seleccionParcial.value).toBe(true)
  seleccion.seleccionarTodos()
  expect(seleccion.seleccionados.value).toEqual([0, '0'])
  expect(seleccion.todosSeleccionados.value).toBe(true)
  seleccion.alternar('0')
  expect(seleccion.estaSeleccionado('0')).toBe(false)
  pagina.value = [{ clave: '1' }]
  expect(seleccion.tieneSeleccion.value).toBe(false)
  seleccion.seleccionar(0)
  expect(seleccion.cantidadSeleccionada.value).toBe(0)
})

it('permite conservar selecciones explícitamente fuera de la página', () => {
  const pagina = ref([{ id: 0 }])
  const seleccion = useSeleccionRegistros(pagina, { conservarFueraDePagina: true })
  seleccion.seleccionarTodos()
  pagina.value = [{ id: 'siguiente' }]
  seleccion.seleccionarTodos()
  expect(seleccion.seleccionados.value).toEqual([0, 'siguiente'])
  seleccion.limpiarSeleccion()
  expect(seleccion.cantidadSeleccionada.value).toBe(0)
})

it('recarga la colección tras confirmar una escritura y separa un fallo en la recarga', async () => {
  const solicitudes = simular({ cuerpo: [{ id: 1 }, { id: 2 }] }, { estado: 204 }, { cuerpo: [{ id: 2 }] },
    { estado: 201, cuerpo: { id: 3 } }, { estado: 503 })
  const recurso = useRecurso(servicio(), { parametrosIniciales: { page: 4 }, recargarTrasMutacion: true })
  const otra = useRecurso(servicio())
  expect(solicitudes).toHaveLength(0)
  await recurso.coleccion.cargar()
  recurso.seleccion.seleccionarTodos()
  await recurso.mutaciones.eliminar(1)
  expect(recurso.seleccion.seleccionados.value).toEqual([2])
  await recurso.mutaciones.crear({})
  expect(recurso.mutaciones.estado.value).toBe('exitoso')
  expect(recurso.mutaciones.resultado.value.estado).toBe(201)
  expect(recurso.coleccion.error.value.estado).toBe(503)
  expect(otra.coleccion.registros.value).toEqual([])
  expect(solicitudes.map(({ metodo }) => metodo)).toEqual(['GET', 'DELETE', 'GET', 'POST', 'GET'])
  expect(solicitudes[4].parametros).toEqual({ page: 4 })
})

it('el restablecimiento cancela la escritura y evita recargar con una respuesta tardía', async () => {
  const pendiente = diferida()
  const listar = vi.fn()
  const recurso = useRecurso({ crear: () => pendiente.promesa, listar }, { recargarTrasMutacion: true })
  const escritura = recurso.mutaciones.crear({})
  recurso.restablecer()
  pendiente.resolver({ estado: 201, datos: {} })
  expect(await escritura).toBeUndefined()
  expect(recurso.mutaciones.estado.value).toBe('inactivo')
  expect(recurso.mutaciones.operacionActual.value).toBeNull()
  expect(listar).not.toHaveBeenCalled()
})

it('reutiliza los segmentos vigentes en la recarga sin arrastrar una señal cancelada', async () => {
  const solicitudes = simular({ cuerpo: [] }, { estado: 204 }, { cuerpo: [] })
  const recurso = useRecurso(servicio({ recurso: 'grupos/:grupo/registros' }), { recargarTrasMutacion: true })
  const controlador = new AbortController()
  const segmentos = { grupo: 0 }
  await recurso.coleccion.cargar({ segmentos, signal: controlador.signal })
  controlador.abort()
  await recurso.mutaciones.eliminar(1, { segmentos })
  expect(solicitudes.map(({ ruta }) => ruta)).toEqual(['grupos/0/registros', 'grupos/0/registros/1', 'grupos/0/registros'])
  expect(solicitudes[2].senal.aborted).toBe(false)
})

it('una señal externa cancela una escritura en curso y señala incertidumbre mientras el servicio termina', async () => {
  const pendiente = diferida()
  const crear = vi.fn(() => pendiente.promesa)
  const controlador = new AbortController()
  const mutaciones = useMutacionesRecurso({ crear })
  const escritura = mutaciones.crear({}, { signal: controlador.signal })
  controlador.abort()
  expect(crear.mock.calls[0][1].signal.aborted).toBe(true)
  expect(mutaciones.incertidumbre.value).toBe(true)
  await mutaciones.crear({})
  expect(crear).toHaveBeenCalledOnce()
  pendiente.resolver({ estado: 201 })
  await escritura
  expect(mutaciones.resultado.value).toBeNull()
  expect(mutaciones.estado.value).toBe('cancelado')
})
