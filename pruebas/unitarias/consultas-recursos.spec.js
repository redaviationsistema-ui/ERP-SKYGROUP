import { effectScope, nextTick, watch } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import { useFiltros } from '@/compartido/composables/useFiltros'
import { useBusqueda } from '@/compartido/composables/useBusqueda'
import { useOrdenamiento } from '@/compartido/composables/useOrdenamiento'
import { usePaginacion } from '@/compartido/composables/usePaginacion'
import { useConsultaRecurso } from '@/compartido/composables/useConsultaRecurso'
import { construirParametrosConsulta } from '@/compartido/utilidades/consultas/construirParametrosConsulta'
import { crearServicioRecurso } from '@/servicios/recursos'
import { crearSolicitudSimulada } from '../utilidades/solicitudSimulada'

let simulacion
const definiciones = [
  { identificador: 'activo', campo: 'visible', tipo: 'booleano', valorInicial: false },
  { identificador: 'cantidad', campo: 'cantidad', tipo: 'numero' },
]
const servicio = () => crearServicioRecurso({ recurso: 'registros' })

function simular(...respuestas) {
  simulacion = crearSolicitudSimulada({ respuestas })
  return simulacion.solicitudes
}

afterEach(() => {
  vi.useRealTimers()
  simulacion?.restaurar()
})

it('activa, desactiva y restaura filtros conservando false, cero, precio y valores explícitos', () => {
  const filtros = useFiltros([...definiciones,
    { identificador: 'texto', campo: 'texto', tipo: 'texto', permitirVacio: true, permitirNulo: true },
    { identificador: 'importe', campo: 'importe', tipo: 'moneda' },
    { identificador: 'grupos', campo: 'grupo', tipo: 'seleccionMultiple' },
  ])
  const grupos = [0, '0']
  filtros.establecerFiltros([
    { identificador: 'cantidad', valor: 0 }, { identificador: 'importe', valor: '9007199254740993.23' },
    { identificador: 'texto', valor: '' }, { identificador: 'grupos', valor: grupos },
  ])
  grupos.push(2)
  expect(filtros.obtenerFiltrosActivos().map(({ valor }) => valor)).toEqual([false, 0, '', '9007199254740993.23', [0, '0']])
  filtros.establecerFiltro('texto', null)
  expect(filtros.obtenerFiltro('texto').valor).toBeNull()
  filtros.desactivarFiltro('activo')
  expect(filtros.cantidadFiltrosActivos.value).toBe(4)
  filtros.activarFiltro('activo')
  filtros.eliminarFiltro('texto')
  expect(filtros.obtenerFiltro('texto')).toBeUndefined()
  filtros.limpiarFiltros()
  expect(filtros.tieneFiltros.value).toBe(false)
  filtros.restablecerFiltros()
  expect(filtros.obtenerFiltro('activo').valor).toBe(false)
})

it('valida rangos, rechaza nombres peligrosos y aplica lotes de filtros de forma atómica', () => {
  const filtros = useFiltros([
    ...definiciones,
    { identificador: 'fechas', campo: 'fecha', tipo: 'rangoFechas' },
    { identificador: 'rango', campo: 'cantidad', tipo: 'rangoNumerico' },
  ])
  filtros.establecerFiltro('fechas', ['2024-02-29', '2024-03-01'])
  filtros.establecerFiltro('rango', [0, 2])
  expect(() => filtros.establecerFiltros([
    { identificador: 'cantidad', valor: 1 }, { identificador: 'rango', valor: [3, 2] },
  ])).toThrow(TypeError)
  expect(filtros.obtenerFiltro('cantidad').valor).toBeUndefined()
  expect(() => filtros.establecerFiltro('fechas', ['2023-02-29', '2023-03-01'])).toThrow(TypeError)
  expect(() => filtros.establecerFiltro('rango', [0, 2], { operador: 'mayorQue' })).toThrow(TypeError)
  expect(() => useFiltros([{ identificador: 'x', campo: 'a.__proto__.b', tipo: 'texto' }])).toThrow(TypeError)
  expect(() => filtros.establecerFiltro('constructor', 'x')).toThrow(TypeError)
})

it('administra el debounce, conserva el término original y libera el temporizador', async () => {
  vi.useFakeTimers()
  const ambito = effectScope()
  const busqueda = ambito.run(() => useBusqueda({ debounce: true }))
  const aplicada = vi.fn()
  ambito.run(() => watch(busqueda.terminoAplicado, aplicada))
  busqueda.establecerTermino('  motor   eléctrico  ')
  await vi.advanceTimersByTimeAsync(200)
  busqueda.establecerTermino('  motor   de prueba  ')
  expect(busqueda.buscando.value).toBe(true)
  await vi.advanceTimersByTimeAsync(349)
  expect(busqueda.terminoAplicado.value).toBe('')
  await vi.advanceTimersByTimeAsync(1)
  expect(busqueda.termino.value).toBe('  motor   de prueba  ')
  expect(busqueda.terminoAplicado.value).toBe('motor de prueba')
  busqueda.establecerTermino('motor de prueba', { aplicar: false })
  busqueda.aplicarBusqueda()
  await nextTick()
  expect(aplicada).toHaveBeenCalledOnce()
  busqueda.establecerTermino('pendiente')
  busqueda.cancelarBusqueda()
  expect(vi.getTimerCount()).toBe(0)
  busqueda.limpiarBusqueda()
  expect(busqueda.terminoAplicado.value).toBe('')
  busqueda.establecerTermino('otro')
  ambito.stop()
  expect(vi.getTimerCount()).toBe(0)
})

it('mantiene prioridad de ordenamiento y alterna asc, desc y ausente', () => {
  const inicial = [{ campo: 'fecha', direccion: 'desc' }]
  const orden = useOrdenamiento({ camposPermitidos: ['fecha', 'nombre'], ordenamientoInicial: inicial })
  orden.establecerOrdenamiento([...inicial, { campo: 'fecha', direccion: 'asc' }])
  expect(orden.ordenamiento.value).toEqual(inicial)
  orden.alternarOrdenamiento('nombre')
  expect(orden.obtenerDireccion('nombre')).toBe('asc')
  orden.alternarOrdenamiento('nombre')
  expect(orden.obtenerDireccion('nombre')).toBe('desc')
  orden.alternarOrdenamiento('nombre')
  expect(orden.obtenerDireccion('nombre')).toBeUndefined()
  expect(() => orden.alternarOrdenamiento('inventado')).toThrow(TypeError)
  orden.limpiarOrdenamiento()
  orden.restablecerOrdenamiento()
  expect(orden.ordenamiento.value).toEqual(inicial)
})

it('respeta límites, tamaños y total cero, y deja desconocido un total ausente', () => {
  const paginacion = usePaginacion()
  paginacion.aplicarRespuesta({ data: [], total: 0, last_page: 1, current_page: 1, per_page: 25 })
  expect(paginacion.total.value).toBe(0)
  expect(paginacion.siguiente()).toBe(false)
  expect(paginacion.establecerPagina(2)).toBe(false)
  expect(() => paginacion.establecerPagina(0)).toThrow(RangeError)
  expect(() => paginacion.cambiarPorPagina(500)).toThrow(RangeError)
  paginacion.aplicarRespuesta({ data: [], current_page: 2, per_page: 25, next_page_url: 'https://example.test/?page=3' })
  expect(paginacion.paginaActual.value).toBe(2)
  expect(paginacion.total.value).toBeUndefined()
  expect(paginacion.ultimaPaginaDisponible()).toBe(false)
  expect(paginacion.siguiente()).toBe(true)
  expect(paginacion.paginaActual.value).toBe(3)
  paginacion.cambiarPorPagina(50)
  expect(paginacion.paginaActual.value).toBe(1)
  expect(paginacion.porPagina.value).toBe(50)
  paginacion.aplicarRespuesta({ data: [{ id: 1 }] })
  expect(paginacion.tipo.value).toBe('sin-paginacion')
  expect(paginacion.siguiente()).toBe(false)
})

it('utiliza cursores opacos y vuelve al cursor inicial sin usar URLs como destinos', async () => {
  const solicitudes = simular(
    { cuerpo: { data: [], next_cursor: '00+=/', prev_cursor: null } },
    { cuerpo: { data: [], next_cursor: null, prev_cursor: 'volver' } },
    { cuerpo: { data: [], next_cursor: 'nuevo' } },
  )
  const consulta = useConsultaRecurso(servicio(), { modoPaginacion: 'cursor' })
  await consulta.cargar()
  expect(consulta.paginacion.siguiente()).toBe(true)
  await consulta.cargar()
  expect(consulta.paginacion.cursorAnterior.value).toBe('volver')
  consulta.busqueda.establecerTermino('nuevo')
  await consulta.cargar()
  expect(solicitudes.map(({ ruta }) => ruta)).toEqual(['registros', 'registros', 'registros'])
  expect(solicitudes.map(({ parametros }) => parametros)).toEqual([
    { per_page: 25 }, { per_page: 25, cursor: '00+=/' }, { per_page: 25, search: 'nuevo' },
  ])
})

it('serializa filtros y adicionales autorizados y delega operadores especiales', () => {
  const especial = { activo: true, campo: 'fecha', operador: 'entre', valor: ['2026-01-01', '2026-01-31'] }
  expect(() => construirParametrosConsulta({ filtros: [especial] })).toThrow(TypeError)
  expect(construirParametrosConsulta({ filtros: [especial, { ...especial, activo: false }], adicionales: { incluir: false } }, {
    adicionalesPermitidos: ['incluir'],
    serializarParametros: ({ filtros, adicionales }) => ({ ...adicionales, rango: filtros[0].valor, ausente: undefined }),
  })).toEqual({ incluir: false, rango: especial.valor })
  expect(() => construirParametrosConsulta({ adicionales: { arbitrario: 1 } })).toThrow(TypeError)
  expect(() => construirParametrosConsulta({}, { serializarParametros: () => JSON.parse('{"__proto__":{}}') })).toThrow(TypeError)
})

it('combina parámetros sin cargar al inicializar ni al aplicar cambios manuales', async () => {
  const solicitudes = simular({ cuerpo: { data: [], current_page: 1, per_page: 25 } })
  const consulta = useConsultaRecurso(servicio(), { filtros: definiciones, camposPermitidos: ['fecha'] })
  consulta.cambiarPagina(3)
  consulta.aplicarFiltros([{ identificador: 'cantidad', valor: 0 }])
  consulta.busqueda.establecerTermino('motor')
  consulta.cambiarOrdenamiento([{ campo: 'fecha', direccion: 'desc' }])
  expect(solicitudes).toHaveLength(0)
  expect(consulta.parametrosConsulta.value).toEqual({ page: 1, per_page: 25, search: 'motor', sort: '-fecha', filter: { visible: false, cantidad: 0 } })
  await consulta.cargar()
  expect(solicitudes[0].parametros).toEqual(consulta.parametrosConsulta.value)
  consulta.restablecerConsulta()
  expect(solicitudes).toHaveLength(1)
  expect(consulta.parametrosConsulta.value).toEqual({ page: 1, per_page: 25, filter: { visible: false } })
})

it('agrupa cambios automáticos y descarta respuestas obsoletas al cambiar o desmontar', async () => {
  const pendientes = []
  const listar = vi.fn((consulta, { signal }) => new Promise((resolver) => pendientes.push({ consulta, resolver, signal })))
  const ambito = effectScope()
  const consulta = ambito.run(() => useConsultaRecurso({ listar }, { cargaAutomatica: true, filtros: definiciones, camposPermitidos: ['x'] }))
  expect(listar).not.toHaveBeenCalled()
  consulta.aplicarFiltros([{ identificador: 'cantidad', valor: 0 }])
  consulta.busqueda.establecerTermino('primero')
  consulta.cambiarOrdenamiento([{ campo: 'x', direccion: 'asc' }])
  await nextTick()
  expect(listar).toHaveBeenCalledOnce()
  consulta.busqueda.establecerTermino('último')
  await nextTick()
  expect(pendientes[0].signal.aborted).toBe(true)
  pendientes[1].resolver({ datos: [{ id: 2 }], paginacion: { tipo: 'completa', total: 3 } })
  await vi.waitFor(() => expect(consulta.paginacion.total.value).toBe(3))
  pendientes[0].resolver({ datos: [{ id: 1 }], paginacion: { tipo: 'completa', total: 9 } })
  await nextTick()
  expect(consulta.coleccion.registros.value).toEqual([{ id: 2 }])
  expect(consulta.paginacion.total.value).toBe(3)
  consulta.busqueda.establecerTermino('pendiente')
  ambito.stop()
  await nextTick()
  expect(listar).toHaveBeenCalledTimes(2)
})

it('tras eliminar recarga los parámetros vigentes, ajusta la página una sola vez y depura selección', async () => {
  const paginada = (pagina, ultima, data) => ({ cuerpo: { data, current_page: pagina, last_page: ultima, total: ultima, per_page: 25 } })
  const solicitudes = simular(paginada(2, 2, [{ id: 3 }]), { estado: 204 }, paginada(2, 1, []), paginada(1, 1, [{ id: 1 }]))
  const api = servicio()
  const consulta = useConsultaRecurso(api, { filtros: definiciones })
  const otra = useConsultaRecurso(api)
  consulta.cambiarPagina(2)
  await consulta.cargar()
  consulta.seleccion.seleccionarTodos()
  const confirmada = await api.eliminar(3)
  expect(confirmada.estado).toBe(204)
  await consulta.recargar()
  expect(otra.coleccion.registros.value).toEqual([])
  expect(consulta.seleccion.seleccionados.value).toEqual([])
  expect(consulta.paginacion.paginaActual.value).toBe(1)
  expect(solicitudes.map(({ metodo, parametros }) => [metodo, parametros?.page])).toEqual([
    ['GET', 2], ['DELETE', undefined], ['GET', 2], ['GET', 1],
  ])
  expect(solicitudes[3].parametros.filter).toEqual({ visible: false })
})

it('conserva el modo cursor detectado al recargar y reiniciar criterios', async () => {
  const solicitudes = simular(...Array.from({ length: 4 }, () => ({ cuerpo: { data: [], next_cursor: 'opaco' } })))
  const consulta = useConsultaRecurso(servicio())
  await consulta.cargar()
  await consulta.recargar()
  consulta.busqueda.establecerTermino('vigente')
  expect(consulta.paginacion.tipo.value).toBe('cursor')
  consulta.cambiarPorPagina(50)
  expect(consulta.paginacion.tipo.value).toBe('cursor')
  await consulta.cargar()
  expect(solicitudes.map(({ parametros }) => parametros)).toEqual([
    { page: 1, per_page: 25 }, { per_page: 25 }, { per_page: 50, search: 'vigente' },
  ])
})
