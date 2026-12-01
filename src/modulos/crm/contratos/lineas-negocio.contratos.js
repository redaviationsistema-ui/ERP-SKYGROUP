import { z } from 'zod'
import { IdentificadorCrmSchema, MetadatosRegistroCrmSchema } from './crm.contratos'

const camposEditables = {
  codigo: z.string().trim().min(1).max(40),
  nombre: z.string().trim().min(1).max(140),
  descripcion: z.string().trim().max(600).nullable().optional(),
  grupo: z.string().trim().min(1).max(100),
  orden: z.number().int().nonnegative(),
}

const EmpresaIdLineaNegocioSchema = z.union([
  z.string().trim().min(1).max(120).regex(/^[\p{L}\p{M}\p{N}._~:-]+$/u),
  z.number().int().nonnegative(),
])

export const LineaNegocioCreacionSchema = z.strictObject({
  ...camposEditables,
  activo: z.literal(true).default(true),
})

export const LineaNegocioActualizacionSchema = z.strictObject(camposEditables)
export const LineaNegocioActualizacionParcialSchema = z.strictObject(
  Object.fromEntries(Object.entries(camposEditables).map(([campo, esquema]) => [campo, esquema.optional()])),
).superRefine((datos, contexto) => {
  if (!Object.keys(datos).length) contexto.addIssue({ code: 'custom', message: 'La actualización requiere al menos un campo.' })
})
export const LineaNegocioDesactivacionSchema = z.strictObject({ activo: z.literal(false) })
export const LineaNegocioLecturaSchema = z.object({
  ...camposEditables,
  id: IdentificadorCrmSchema,
  empresaId: EmpresaIdLineaNegocioSchema,
  activo: z.boolean(),
  metadatos: MetadatosRegistroCrmSchema.nullable().optional(),
}).passthrough()

export const LineaNegocioFormularioCreacionSchema = LineaNegocioCreacionSchema
export const LineaNegocioFormularioActualizacionSchema = LineaNegocioActualizacionSchema
