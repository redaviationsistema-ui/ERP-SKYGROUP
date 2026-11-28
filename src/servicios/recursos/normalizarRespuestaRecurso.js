import { z } from 'zod'
import {
  ColeccionApiSchema,
  RecursoApiSchema,
  interpretarPaginacion,
  obtenerIdentificadorDesdeRespuesta,
} from '../api'

const ColeccionRecursoSchema = ColeccionApiSchema.extend({
  links: ColeccionApiSchema.shape.links.or(z.array(z.unknown())).optional(),
})

export class ErrorContratoRecurso extends Error {
  constructor(operacion, estado, parte, incidencias = []) {
    super('La respuesta del recurso no cumple el contrato configurado.')
    this.name = 'ErrorContratoRecurso'
    this.operacion = operacion
    this.estado = estado
    this.parte = parte
    this.incidencias = incidencias.map(({ code }) => code)
  }
}

export async function normalizarRespuestaRecurso(respuesta, { operacion, formato, esquemaRegistro, esquemaColeccion }) {
  const { status: estado, data: cuerpo } = respuesta
  const coleccion = operacion === 'listar'
  const sinContenido = estado === 204 || estado === 205
  const envuelta = !sinContenido && (formato === 'envuelta'
    || (formato === 'automatica' && coleccion && !Array.isArray(cuerpo)))

  async function validar(esquema, valor, parte) {
    const resultado = await esquema.safeParseAsync(valor)
    if (!resultado.success) throw new ErrorContratoRecurso(operacion, estado, parte, resultado.error.issues)
  }

  if (envuelta) {
    await validar(coleccion ? ColeccionRecursoSchema : RecursoApiSchema, cuerpo, 'envoltura')
    if (!Object.hasOwn(cuerpo, 'data')) throw new ErrorContratoRecurso(operacion, estado, 'envoltura')
  }
  const datos = sinContenido ? null : envuelta ? cuerpo.data : cuerpo

  if (!sinContenido && coleccion) {
    if (!Array.isArray(datos)) throw new ErrorContratoRecurso(operacion, estado, 'coleccion')
    if (esquemaColeccion) await validar(esquemaColeccion, datos, 'coleccion')
    if (esquemaRegistro) {
      for (const registro of datos) await validar(esquemaRegistro, registro, 'registro')
    }
  } else if (!sinContenido && esquemaRegistro && operacion !== 'eliminar') {
    await validar(esquemaRegistro, datos, 'registro')
  }

  const paginacion = coleccion && !sinContenido
    ? interpretarPaginacion(envuelta ? cuerpo : { data: datos })
    : undefined
  const extra = envuelta
    ? Object.fromEntries(Object.entries(cuerpo).filter(([clave]) => !['data', 'meta', 'links'].includes(clave)))
    : {}
  const metadatos = envuelta ? cuerpo.meta ?? (Object.keys(extra).length ? extra : undefined) : undefined
  return {
    datos,
    estado,
    metadatos,
    enlaces: envuelta ? cuerpo.links ?? paginacion?.enlaces : undefined,
    paginacion,
    identificadorSolicitud: obtenerIdentificadorDesdeRespuesta(respuesta),
    cuerpo,
  }
}
