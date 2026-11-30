import { z } from 'zod'

export const IdentificadorSesionSchema = z.union([
  z.string().trim().min(1),
  z.number().int().safe().nonnegative(),
])

export const EmpresaAutorizadaSchema = z.object({
  id: IdentificadorSesionSchema,
  codigo: z.string().trim().min(1).optional(),
  nombre: z.string().optional(),
  razonSocial: z.string().trim().min(1).optional(),
  estado: z.string().trim().min(1).optional(),
  moneda: z.string().regex(/^[A-Z]{3}$/).optional(),
  zonaHoraria: z.string().min(1).optional(),
})

export const SucursalAutorizadaSchema = z.object({
  id: IdentificadorSesionSchema,
  codigo: z.string().trim().min(1).optional(),
  nombre: z.string().optional(),
  empresaId: IdentificadorSesionSchema.optional(),
  estado: z.string().trim().min(1).optional(),
  moneda: z.string().regex(/^[A-Z]{3}$/).optional(),
  zonaHoraria: z.string().min(1).optional(),
})

/** La identidad no concede por sí misma permisos ni selecciona una empresa. */
export const UsuarioAutenticadoSchema = z.object({
  id: IdentificadorSesionSchema,
  nombre: z.string().optional(),
  correo: z.string().email().optional(),
  estado: z.string().optional(),
  roles: z.array(z.string()).optional(),
  permisos: z.array(z.string()).optional(),
  empresasAutorizadas: z.array(EmpresaAutorizadaSchema).optional(),
  sucursalesAutorizadas: z.array(SucursalAutorizadaSchema).optional(),
})

export const ContextoEmpresarialSchema = z.object({
  empresaId: IdentificadorSesionSchema.nullable().optional(),
  sucursalId: IdentificadorSesionSchema.nullable().optional(),
  moneda: z.string().regex(/^[A-Z]{3}$/).optional(),
  zonaHoraria: z.string().min(1).optional(),
  version: z.union([z.string().trim().min(1), z.number().int().safe().nonnegative()]).optional(),
})

export const SesionAutenticadaSchema = z.object({
  autenticada: z.literal(true),
  expiraEn: z.string().datetime({ offset: true }).nullable().optional(),
  contextoEmpresarial: ContextoEmpresarialSchema.nullable().optional(),
})

export const SesionNoAutenticadaSchema = z.object({
  autenticada: z.literal(false),
  expiraEn: z.string().datetime({ offset: true }).nullable().optional(),
})

export const EstadoSesionSchema = z.discriminatedUnion('autenticada', [
  SesionAutenticadaSchema,
  SesionNoAutenticadaSchema,
])
