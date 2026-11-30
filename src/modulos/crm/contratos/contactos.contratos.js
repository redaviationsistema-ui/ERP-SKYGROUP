import { z } from 'zod'
import {
  crearContratoActualizacionParcial,
  crearContratoLectura,
  EstadoComercialSchema,
  ReferenciaEntidadCrmSchema,
} from './crm.contratos'

const camposContacto = z.strictObject({
  nombre: z.string().trim().min(1),
  apellidos: z.string().trim().min(1).nullable().optional(),
  cargo: z.string().trim().min(1).nullable().optional(),
  empresa: ReferenciaEntidadCrmSchema.nullable().optional(),
  cliente: ReferenciaEntidadCrmSchema.nullable().optional(),
  correoElectronico: z.email().nullable().optional(),
  telefono: z.string().trim().min(1).nullable().optional(),
  canalContactoPreferido: z.string().trim().min(1).nullable().optional(),
  contactoPrincipal: z.boolean().nullable().optional(),
  estado: EstadoComercialSchema.nullable().optional(),
  observaciones: z.string().nullable().optional(),
})

export const ContactoCreacionSchema = camposContacto
export const ContactoActualizacionSchema = camposContacto
export const ContactoActualizacionParcialSchema = crearContratoActualizacionParcial(camposContacto)
export const ContactoLecturaSchema = crearContratoLectura(camposContacto)

/** Normaliza los campos opcionales de captura sin alterar las reglas del contrato. */
export function normalizarFormularioContacto(valores) {
  const datos = structuredClone(valores)
  for (const campo of ['apellidos', 'cargo', 'empresa', 'cliente', 'correoElectronico', 'telefono', 'canalContactoPreferido', 'estado', 'observaciones']) {
    if (datos[campo] === '') datos[campo] = null
  }
  return datos
}

export const ContactoFormularioCreacionSchema = z.preprocess(normalizarFormularioContacto, ContactoCreacionSchema)
export const ContactoFormularioActualizacionSchema = z.preprocess(normalizarFormularioContacto, ContactoActualizacionSchema)
