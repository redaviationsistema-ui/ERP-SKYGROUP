import { z } from 'zod'
import { IdentificadorCrmSchema } from './crm.contratos'

export const EtapaPipelineSchema = z.strictObject({
  id: IdentificadorCrmSchema,
  nombre: z.string().trim().min(1),
  claveNombre: z.string().trim().min(1),
  orden: z.number().int().nonnegative(),
  color: z.string().trim().min(1),
  activa: z.boolean(),
})

export const TransicionPipelineSchema = z.strictObject({
  origen: IdentificadorCrmSchema,
  destino: IdentificadorCrmSchema,
})

export function validarTransicionPipeline(transiciones, origen, destino) {
  return transiciones.some((transicion) => String(transicion.origen) === String(origen)
    && String(transicion.destino) === String(destino))
}
