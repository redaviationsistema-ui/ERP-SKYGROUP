import { afterEach, expect, it } from 'vitest'
import { z } from 'zod'
import { crearServicioRecurso } from '@/servicios/recursos'
import { useConsultaRecurso } from '@/compartido/composables/useConsultaRecurso'
import { useFormularioRecurso } from '@/compartido/composables/useFormularioRecurso'
import { useMutacionesRecurso } from '@/compartido/composables/useMutacionesRecurso'
import { useRegistro } from '@/compartido/composables/useRegistro'
import { crearSolicitudSimulada } from '../utilidades/solicitudSimulada'

let simulacion
afterEach(() => simulacion?.restaurar())

it('integra listado, edición, detalle y eliminación sobre una sola colección', async () => {
  const registro = { id: 0, importe: '9007199254740993.23', activo: false, fecha: '2026-11-28', hora: '09:15', nota: null }
  const pagina = (actual, ultima, datos) => ({ cuerpo: {
    data: datos, meta: { current_page: actual, last_page: ultima, per_page: 10, total: ultima }
  } })
  simulacion = crearSolicitudSimulada({ respuestas: [
    pagina(1, 2, [registro]), pagina(2, 2, [registro]),
    { cuerpo: registro }, { estado: 422, cuerpo: { errors: { nota: ['Revisa la nota'] } } },
    { estado: 204 }, { estado: 503 }, pagina(2, 2, [registro]),
    { estado: 204 }, pagina(2, 1, []), pagina(1, 1, []),
    { cuerpo: registro }, { estado: 201, cuerpo: registro },
  ] })
  const servicio = crearServicioRecurso({ recurso: 'registros' })
  const consulta = useConsultaRecurso(servicio, {
    camposPermitidos: ['fecha'],
    filtros: [{ identificador: 'activo', campo: 'activo', tipo: 'booleano' }],
    adicionalesPermitidos: ['detalle'],
    parametrosAdicionales: { detalle: false },
  })
  const configuracion = {
    valoresIniciales: { nota: null },
    esquema: z.object({ nota: z.string().min(1).nullable() }),
    adaptarRegistro: ({ nota }) => ({ nota }),
    construirPayload: ({ datos }) => ({ nota: datos.nota }),
  }
  const edicion = useFormularioRecurso(servicio, { ...configuracion, metodoEdicion: 'patch' })
  const creacion = useFormularioRecurso(servicio, configuracion)
  const detalle = useRegistro(servicio)
  const mutaciones = useMutacionesRecurso(servicio, { trasExito: () => consulta.recargar() })
  const { solicitudes } = simulacion

  consulta.aplicarFiltros([{ identificador: 'activo', valor: false }])
  consulta.busqueda.establecerTermino(' prueba ')
  consulta.cambiarOrdenamiento([{ campo: 'fecha', direccion: 'desc' }])
  consulta.cambiarPorPagina(10)
  expect(solicitudes).toHaveLength(0)
  await consulta.cargar()
  expect(solicitudes).toHaveLength(1)
  const criterios = { search: 'prueba', sort: '-fecha', filter: { activo: false }, per_page: 10, detalle: false }
  expect(solicitudes[0].parametros).toEqual({ ...criterios, page: 1 })
  consulta.cambiarPagina(2)
  await consulta.cargar()
  consulta.seleccion.seleccionarTodos()
  expect(consulta.seleccion.seleccionados.value).toEqual([0])
  await edicion.iniciarEdicion(0)
  edicion.formulario.establecerValor('nota', 'Cambio')
  await edicion.guardar()
  expect(edicion.erroresCampos.value.nota).toEqual(['Revisa la nota'])
  expect(creacion.erroresCampos.value).toEqual({})
  expect(creacion.formulario.obtenerValor('nota')).toBeNull()
  expect(edicion.formulario.obtenerValor('nota')).toBe('Cambio')
  await edicion.guardar()
  await consulta.recargar()
  expect(edicion.resultado.value.estado).toBe(204)
  expect(consulta.coleccion.error.value.estado).toBe(503)
  await consulta.recargar()
  expect(consulta.coleccion.error.value).toBeNull()
  await mutaciones.eliminar(0)
  expect(mutaciones.resultado.value.estado).toBe(204)
  expect(consulta.paginacion.paginaActual.value).toBe(1)
  expect(consulta.seleccion.seleccionados.value).toEqual([])
  expect(solicitudes.slice(8, 10).map(({ parametros }) => parametros)).toEqual([
    { ...criterios, page: 2 }, { ...criterios, page: 1 },
  ])
  await detalle.consultar(0)
  expect(detalle.registro.value).toEqual(registro)
  creacion.iniciarCreacion()
  await creacion.guardar()
  expect(creacion.resultado.value.estado).toBe(201)
  expect(solicitudes.map(({ metodo }) => metodo)).toEqual([
    'GET', 'GET', 'GET', 'PATCH', 'PATCH', 'GET', 'GET', 'DELETE', 'GET', 'GET', 'GET', 'POST',
  ])
})
