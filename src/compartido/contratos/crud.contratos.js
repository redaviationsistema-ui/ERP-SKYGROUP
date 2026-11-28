import { OPERACIONES_RECURSO, ConfiguracionRecursoSchema } from './recursos.contratos'

export const CRUD_RUTAS = Object.freeze(['listado', 'crear', 'editar', 'detalle'])

export function prepararConfiguracionCrud(entrada) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) {
    throw new TypeError('Configuración CRUD inválida.')
  }
  if (typeof entrada.id !== 'string' || !entrada.id.trim()) {
    throw new TypeError('El identificador del recurso CRUD es obligatorio.')
  }
  if (!entrada.servicio) throw new TypeError('El recurso CRUD requiere un servicio.')

  const operaciones = entrada.operaciones ?? [...OPERACIONES_RECURSO]
  if (!Array.isArray(operaciones) || operaciones.some((operacion) => !OPERACIONES_RECURSO.includes(operacion))) {
    throw new TypeError('Operaciones CRUD inválidas.')
  }

  const rutas = entrada.rutas ?? {}
  if (!rutas || typeof rutas !== 'object' || Array.isArray(rutas)
    || Object.keys(rutas).some((ruta) => !CRUD_RUTAS.includes(ruta)
      || typeof rutas[ruta] !== 'string' || !rutas[ruta].trim())) {
    throw new TypeError('Rutas CRUD inválidas.')
  }

  const validacion = ConfiguracionRecursoSchema.safeParse({
    recurso: entrada.id,
    operaciones,
    rutas: entrada.rutasServicio ?? {},
    esquemaRegistro: entrada.esquemaRegistro,
    esquemaColeccion: entrada.esquemaColeccion,
  })
  if (!validacion.success) throw new TypeError('Configuración de servicio CRUD inválida.')

  return {
    ...entrada,
    id: entrada.id,
    operaciones,
    rutas,
    propiedadIdentificador: entrada.propiedadIdentificador ?? 'id',
    columnas: Array.isArray(entrada.columnas) ? entrada.columnas : [],
    filtros: Array.isArray(entrada.filtros) ? entrada.filtros : [],
    accionesIndividuales: Array.isArray(entrada.accionesIndividuales) ? entrada.accionesIndividuales : [],
    accionesMasivas: Array.isArray(entrada.accionesMasivas) ? entrada.accionesMasivas : [],
  }
}
