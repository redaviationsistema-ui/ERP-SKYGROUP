import { z } from 'zod'

const objetoFlexible = z.record(z.string(), z.unknown())

export const MetadatosApiSchema = objetoFlexible

export const IdentificadorSolicitudSchema = z.string().trim().min(1).nullable()

export const RespuestaExitosaApiSchema = z.object({
  data: z.unknown(),
}).passthrough()

export const RecursoApiSchema = z.object({
  data: z.unknown(),
}).passthrough()

export const ColeccionApiSchema = z.object({
  data: z.array(z.unknown()),
  links: objetoFlexible.optional(),
  meta: objetoFlexible.optional(),
}).passthrough()

export const RespuestaSinContenidoSchema = z.null().or(z.undefined())

export const ErrorValidacionApiSchema = z.object({
  message: z.string().optional(),
  errors: z.record(z.string(), z.union([z.array(z.string()), z.string()])).optional(),
  code: z.union([z.string(), z.number()]).nullable().optional(),
}).passthrough()

export const ErrorApiSchema = z.object({
  tipo: z.string(),
  estado: z.number().int().nullable(),
  codigo: z.union([z.string(), z.number()]).nullable(),
  claveMensaje: z.string(),
  mensajeServidor: z.string().nullable(),
  erroresCampos: z.record(z.string(), z.array(z.string())),
  identificadorSolicitud: IdentificadorSolicitudSchema,
  cancelado: z.boolean(),
  reintentable: z.boolean(),
})

/** Valida sin imponer el sobre API Resource a endpoints que no lo utilicen. */
export function validarRespuestaExitosa(respuesta) {
  return RespuestaExitosaApiSchema.safeParse(respuesta)
}

export function validarErrorApi(error) {
  return ErrorApiSchema.safeParse(error)
}
