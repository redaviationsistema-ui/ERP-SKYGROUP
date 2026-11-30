import { z } from 'zod'

const identificador = z.string().trim().min(1).refine((valor) => !valor.includes('*'), 'No se admiten comodines.')
const alcance = z.enum(['global', 'empresa', 'sucursal'])

export const PermisoSchema = identificador
export const RolSchema = identificador
export const RequisitosAutorizacionSchema = z.strictObject({
  permiso: PermisoSchema.optional(),
  permisos: z.array(PermisoSchema).min(1).optional(),
  rol: RolSchema.optional(),
  roles: z.array(RolSchema).min(1).optional(),
  modo: z.enum(['todos', 'cualquiera']).optional(),
  alcanceEmpresarial: alcance.optional(),
  requiereContextoEmpresarial: z.boolean().optional(),
  empresaId: z.union([z.string().trim().min(1), z.number().int().safe().nonnegative()]).optional(),
  sucursalId: z.union([z.string().trim().min(1), z.number().int().safe().nonnegative()]).optional(),
})
export const EstadoAutorizacionSchema = z.enum(['autorizado', 'denegado', 'noVerificable'])
export const DisponibilidadAccionSchema = z.strictObject({
  disponible: z.boolean(),
  requisitosAutorizacion: RequisitosAutorizacionSchema.optional(),
})

export function validarRequisitosAutorizacion(valor) {
  return RequisitosAutorizacionSchema.safeParse(valor)
}
