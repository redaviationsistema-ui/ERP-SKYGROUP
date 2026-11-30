import { z } from 'zod'
import { OPERACIONES_RECURSO } from '@/compartido/contratos/recursos.contratos'
import { RequisitosAutorizacionSchema } from '@/compartido/contratos/autorizacion.contratos'
import { normalizarErrorApi } from '@/servicios/api/errores'
import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import { crearServicioRecurso } from '@/servicios/recursos/crearServicioRecurso'

const OPERACIONES_ESCRITURA = Object.freeze(['crear', 'actualizar', 'actualizarParcial', 'eliminar'])
const operacionSchema = z.enum(OPERACIONES_RECURSO)
const PaginacionAdaptadaSchema = z.object({
  tipo: z.enum(['completa', 'simple', 'cursor', 'sin-paginacion']),
  paginaActual: z.number().int().positive().optional(),
  porPagina: z.number().int().positive().optional(),
  total: z.number().int().nonnegative().optional(),
  ultimaPagina: z.number().int().positive().optional(),
  cursorActual: z.string().optional(),
  cursorAnterior: z.string().optional(),
  cursorSiguiente: z.string().optional(),
  tieneAnterior: z.boolean(),
  tieneSiguiente: z.boolean(),
  desde: z.number().int().nonnegative().optional(),
  hasta: z.number().int().nonnegative().optional(),
}).passthrough()

export const ConfiguracionServicioCrmSchema = z.strictObject({
  id: z.string().trim().min(1),
  endpoint: z.string().trim().min(1).nullable(),
  operaciones: z.array(operacionSchema).min(1),
  respuestas: z.partialRecord(operacionSchema, z.enum(['directa', 'envuelta', 'automatica'])).default({}),
  requisitosLectura: RequisitosAutorizacionSchema,
  requisitosPorOperacion: z.partialRecord(operacionSchema, RequisitosAutorizacionSchema).default({}),
  esquemas: z.strictObject({
    registro: z.custom((valor) => valor instanceof z.ZodType),
    crear: z.custom((valor) => valor instanceof z.ZodType),
    actualizar: z.custom((valor) => valor instanceof z.ZodType),
    actualizarParcial: z.custom((valor) => valor instanceof z.ZodType),
  }),
  serializarFiltros: z.custom((valor) => typeof valor === 'function').nullable().default(null),
  paginacion: z.strictObject({
    modo: z.enum(['contratoCompartido', 'adaptador', 'noConfigurada']),
    adaptador: z.custom((valor) => typeof valor === 'function').nullable(),
  }),
}).superRefine((configuracion, contexto) => {
  if (configuracion.paginacion.modo === 'adaptador' && !configuracion.paginacion.adaptador) {
    contexto.addIssue({ code: 'custom', path: ['paginacion', 'adaptador'], message: 'El modo adaptador requiere una función de adaptación.' })
  }
  for (const operacion of OPERACIONES_ESCRITURA) {
    if (!configuracion.operaciones.includes(operacion)) continue
    const requisitos = configuracion.requisitosPorOperacion[operacion]
    const permisos = [
      ...(requisitos?.permiso ? [requisitos.permiso] : []),
      ...(requisitos?.permisos ?? []),
    ]
    if (!requisitos || (!permisos.length && !requisitos.rol && !requisitos.roles?.length)) {
      contexto.addIssue({ code: 'custom', path: ['requisitosPorOperacion', operacion], message: `La operación ${operacion} requiere autorización explícita.` })
      continue
    }
    if (permisos.includes('crm.consultar')) {
      contexto.addIssue({ code: 'custom', path: ['requisitosPorOperacion', operacion], message: 'crm.consultar no autoriza operaciones de escritura.' })
    }
  }
  if (configuracion.requisitosLectura.permiso === undefined
    && !configuracion.requisitosLectura.permisos?.length
    && !configuracion.requisitosLectura.rol
    && !configuracion.requisitosLectura.roles?.length) {
    contexto.addIssue({ code: 'custom', path: ['requisitosLectura'], message: 'El servicio CRM requiere autorización explícita de lectura.' })
  }
})

export class ErrorContratoCrm extends Error {
  constructor(operacion, incidencias) {
    super('Los datos no cumplen el contrato del recurso CRM.')
    this.name = 'ErrorContratoCrm'
    this.operacion = operacion
    this.incidencias = Object.freeze(incidencias.map(({ code, path }) => ({ code, path })))
    this.api = Object.freeze({
      tipo: 'contrato',
      estado: 422,
      claveMensaje: 'crm.errores.contratoInvalido',
      erroresCampos: Object.freeze(Object.fromEntries(incidencias
        .filter(({ path }) => path.length > 0)
        .map(({ path }) => [path.join('.'), ['crm.validaciones.campoInvalido']]))),
      cancelado: false,
      reintentable: false,
    })
  }
}

export class ErrorServicioCrmNoDisponible extends Error {
  constructor(recurso) {
    super(`El servicio CRM de ${recurso} no tiene un endpoint configurado.`)
    this.name = 'ErrorServicioCrmNoDisponible'
    this.recurso = recurso
    this.api = Object.freeze({
      tipo: 'disponibilidad',
      estado: 503,
      claveMensaje: 'crm.errores.servicioNoDisponible',
      erroresCampos: Object.freeze({}),
      cancelado: false,
      reintentable: false,
    })
  }
}

function errorAutorizacionCrm(operacion) {
  const error = new Error(`No existe autorización explícita para ${operacion} en CRM.`)
  error.name = 'ErrorAutorizacionCrm'
  error.api = Object.freeze({
    tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado',
    erroresCampos: Object.freeze({}), cancelado: false, reintentable: false,
  })
  return error
}

async function validarEntrada(esquema, datos, operacion) {
  const resultado = await esquema.safeParseAsync(datos)
  if (!resultado.success) throw new ErrorContratoCrm(operacion, resultado.error.issues)
  return resultado.data
}

async function confirmarRespuestaEscritura(operacion, solicitud) {
  const respuesta = await solicitud
  if (respuesta?.datos === null || respuesta?.datos === undefined) {
    throw new ErrorContratoCrm(operacion, [{ code: 'custom', path: ['respuesta'] }])
  }
  return respuesta
}

/** Construye una fachada segura sobre el motor CRUD. Importar el servicio nunca inicia solicitudes. */
export function crearServicioCrm(entrada) {
  const validacion = ConfiguracionServicioCrmSchema.safeParse(entrada)
  if (!validacion.success) throw new TypeError(`Configuración del recurso CRM inválida: ${validacion.error.issues.map(({ message }) => message).join(' ')}`)
  const configuracion = validacion.data
  const disponible = configuracion.endpoint !== null
  const servicioBase = disponible
    ? crearServicioRecurso({
      recurso: configuracion.endpoint,
      operaciones: configuracion.operaciones,
      respuestas: configuracion.respuestas,
      esquemaRegistro: configuracion.esquemas.registro,
      esquemaColeccion: z.array(configuracion.esquemas.registro),
    })
    : null

  const servicio = { recurso: configuracion.id, disponible, estadoDisponibilidad: disponible ? 'configurado' : 'noConfigurado' }
  for (const operacion of configuracion.operaciones) {
    servicio[operacion] = async (...argumentos) => {
      if (!disponible) throw new ErrorServicioCrmNoDisponible(configuracion.id)
      const requisitos = OPERACIONES_ESCRITURA.includes(operacion)
        ? configuracion.requisitosPorOperacion[operacion]
        : configuracion.requisitosLectura
      if (!autorizarEnSesionActual(requisitos)) throw errorAutorizacionCrm(operacion)

      if (operacion === 'listar') {
        const filtros = argumentos[0]
        const serializados = configuracion.serializarFiltros
          ? configuracion.serializarFiltros(filtros)
          : filtros
        const resultado = await servicioBase.listar(serializados, argumentos[1])
        if (configuracion.paginacion.modo !== 'adaptador') return resultado
        const paginacion = await configuracion.paginacion.adaptador(resultado, { filtros })
        const validacionPaginacion = PaginacionAdaptadaSchema.safeParse(paginacion)
        if (!validacionPaginacion.success) {
          throw new ErrorContratoCrm('listar', validacionPaginacion.error.issues)
        }
        return { ...resultado, paginacion: Object.freeze(validacionPaginacion.data) }
      }
      if (operacion === 'consultar' || operacion === 'eliminar') {
        return servicioBase[operacion](...argumentos)
      }

      const esquema = operacion === 'crear' ? configuracion.esquemas.crear
        : operacion === 'actualizar' ? configuracion.esquemas.actualizar
          : configuracion.esquemas.actualizarParcial
      const indiceDatos = operacion === 'crear' ? 0 : 1
      const copia = [...argumentos]
      copia[indiceDatos] = await validarEntrada(esquema, argumentos[indiceDatos], operacion)
      return confirmarRespuestaEscritura(operacion, servicioBase[operacion](...copia))
    }
  }
  return Object.freeze(servicio)
}

/** Convierte fallos de configuración o contratos a la misma forma HTTP estable que usa la aplicación. */
export function normalizarErrorCrm(error) {
  return normalizarErrorApi(error)
}
