import { z } from 'zod'
import { ContextoEmpresarialSchema, IdentificadorSesionSchema } from './sesion.contratos'
import { esZonaHorariaValida } from '@/compartido/utilidades/formatos-regionales'

const codigoMoneda = z.string().regex(/^[A-Z]{3}$/)
const zonaHoraria = z.string().min(1).refine(esZonaHorariaValida, 'Zona horaria no válida.')
const estadoEntidad = z.string().trim().min(1).optional()

export const SucursalEmpresarialSchema = z.object({
  id: IdentificadorSesionSchema,
  empresaId: IdentificadorSesionSchema,
  codigo: z.string().trim().min(1).optional(),
  nombre: z.string().trim().min(1).optional(),
  estado: estadoEntidad,
  moneda: codigoMoneda.optional(),
  zonaHoraria: zonaHoraria.optional(),
})

export const EmpresaEmpresarialSchema = z.object({
  id: IdentificadorSesionSchema,
  codigo: z.string().trim().min(1).optional(),
  nombre: z.string().trim().min(1).optional(),
  razonSocial: z.string().trim().min(1).optional(),
  estado: estadoEntidad,
  moneda: codigoMoneda.optional(),
  zonaHoraria: zonaHoraria.optional(),
  sucursales: z.array(SucursalEmpresarialSchema).optional(),
})

export const ContextoActivoEmpresarialSchema = ContextoEmpresarialSchema.extend({
  empresaId: IdentificadorSesionSchema,
  sucursalId: IdentificadorSesionSchema.nullable().optional(),
  version: z.union([z.string().trim().min(1), z.number().int().safe().nonnegative()]).optional(),
})

export const ListaEmpresasAutorizadasSchema = z.object({ empresas: z.array(EmpresaEmpresarialSchema) })
export const ListaSucursalesAutorizadasSchema = z.object({ sucursales: z.array(SucursalEmpresarialSchema) })
export const ContextoConfirmadoSchema = z.object({
  contexto: ContextoActivoEmpresarialSchema,
  permisos: z.array(z.string()).optional(),
  roles: z.array(z.string()).optional(),
})

export function validarEmpresasAutorizadas(valor) {
  return ListaEmpresasAutorizadasSchema.safeParse({ empresas: valor })
}

export function validarSucursalesAutorizadas(valor) {
  return ListaSucursalesAutorizadasSchema.safeParse({ sucursales: valor })
}

export function validarContextoConfirmado(valor) {
  return ContextoConfirmadoSchema.safeParse(valor)
}
