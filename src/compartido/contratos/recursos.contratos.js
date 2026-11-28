import { z } from 'zod'

export const OPERACIONES_RECURSO = Object.freeze([
  'listar', 'consultar', 'crear', 'actualizar', 'actualizarParcial', 'eliminar',
])

const operacion = z.enum(OPERACIONES_RECURSO)
const formato = z.enum(['directa', 'envuelta', 'automatica'])
const esquema = z.custom((valor) => valor instanceof z.ZodType)

export const ConfiguracionRecursoSchema = z.strictObject({
  recurso: z.string().min(1),
  operaciones: z.array(operacion).default(() => [...OPERACIONES_RECURSO]),
  rutas: z.partialRecord(operacion, z.string().min(1)).default({}),
  esquemaRegistro: esquema.optional(),
  esquemaColeccion: esquema.optional(),
  respuestas: z.partialRecord(operacion, formato).default({}),
})

export function esIdentificadorRecurso(valor) {
  if (typeof valor === 'number') return Number.isSafeInteger(valor) && valor >= 0
  return typeof valor === 'string' && /^[\p{L}\p{M}\p{N}._~ -]+$/u.test(valor)
    && valor.trim() === valor && valor !== '.' && valor !== '..'
}
