import { obtener, crear, actualizar, actualizarParcial, eliminar } from '../api'
import { ConfiguracionRecursoSchema } from '@/compartido/contratos/recursos.contratos'
import { compilarRutaRecurso, construirRutaRecurso } from './construirRutaRecurso'
import { normalizarRespuestaRecurso } from './normalizarRespuestaRecurso'

const operacionesRegistro = new Set(['consultar', 'actualizar', 'actualizarParcial', 'eliminar'])

export function crearServicioRecurso(entrada) {
  const configuracion = ConfiguracionRecursoSchema.safeParse(entrada)
  if (!configuracion.success) throw new TypeError('Configuración de recurso inválida.')
  const { recurso, operaciones, rutas, respuestas, esquemaRegistro, esquemaColeccion } = configuracion.data

  const base = compilarRutaRecurso(recurso)
  if (base.some(({ parametro }) => parametro === 'id')) {
    throw new TypeError('La ruta base no puede contener el identificador del registro.')
  }
  const personalizadas = Object.fromEntries(
    Object.entries(rutas).map(([operacion, ruta]) => [operacion, compilarRutaRecurso(ruta)]),
  )

  const servicio = {}
  for (const operacion of new Set(operaciones)) {
    const registro = operacionesRegistro.has(operacion)
    const plantilla = personalizadas[operacion] ?? (registro ? [...base, { parametro: 'id' }] : base)
    if (registro !== plantilla.some(({ parametro }) => parametro === 'id')) {
      throw new TypeError('El marcador :id se reserva para las operaciones sobre un registro.')
    }

    function ejecutar(solicitud, identificador, opciones = {}) {
      const { segmentos, ...http } = opciones
      const ruta = construirRutaRecurso(plantilla, { ...segmentos, ...(registro ? { id: identificador } : {}) })
      return solicitud(ruta, http).then((respuesta) => normalizarRespuestaRecurso(respuesta, {
        operacion,
        formato: respuestas[operacion] ?? (operacion === 'listar' ? 'automatica' : 'directa'),
        esquemaRegistro,
        esquemaColeccion,
      }))
    }

    const metodos = {
      listar: (parametros, opciones = {}) => ejecutar(obtener, undefined, {
        ...opciones, params: parametros === undefined ? opciones.params : parametros,
      }),
      consultar: (id, opciones) => ejecutar(obtener, id, opciones),
      crear: (datos, opciones) => ejecutar((ruta, http) => crear(ruta, datos, http), undefined, opciones),
      actualizar: (id, datos, opciones) => ejecutar((ruta, http) => actualizar(ruta, datos, http), id, opciones),
      actualizarParcial: (id, datos, opciones) => ejecutar((ruta, http) => actualizarParcial(ruta, datos, http), id, opciones),
      eliminar: (id, opciones) => ejecutar(eliminar, id, opciones),
    }
    servicio[operacion] = metodos[operacion]
  }

  return Object.freeze(servicio)
}
