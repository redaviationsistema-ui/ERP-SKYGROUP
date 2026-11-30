import { z } from 'zod'
import { esIdentificadorRecurso } from '@/compartido/contratos/recursos.contratos'

const identificadorTexto = z.string().refine(esIdentificadorRecurso, 'Identificador inválido.')
export const IdentificadorCrmSchema = z.union([
  identificadorTexto,
  z.number().refine(esIdentificadorRecurso, 'Identificador inválido.'),
])

export const ReferenciaEntidadCrmSchema = z.union([
  IdentificadorCrmSchema,
  z.object({
    id: IdentificadorCrmSchema,
    nombre: z.string().trim().min(1).nullable().optional(),
  }).passthrough(),
])

export const EstadoComercialSchema = z.union([identificadorTexto, ReferenciaEntidadCrmSchema])
export const CategoriaComercialSchema = z.union([identificadorTexto, ReferenciaEntidadCrmSchema])
export const FechaCalendarioCrmSchema = z.iso.date()
export const InstanteCrmSchema = z.iso.datetime({ offset: true })
export const PaisCrmSchema = z.string().trim().min(2).max(3)
export const MonedaCrmSchema = z.string().regex(/^[A-Z]{3}$/, 'La moneda debe usar un código de tres letras.')

/** El importe es texto decimal para evitar pérdida de precisión de punto flotante. */
export const ImporteCrmSchema = z.string().regex(/^(?:0|[1-9]\d*)(?:\.\d+)?$/, 'El importe debe ser un decimal no negativo sin notación exponencial.')
export const ImporteMonetarioCrmSchema = z.strictObject({
  valor: ImporteCrmSchema,
  moneda: MonedaCrmSchema,
})

export const DatosContactoCrmSchema = z.strictObject({
  telefono: z.string().trim().min(1).nullable().optional(),
  correoElectronico: z.email().nullable().optional(),
  sitioWeb: z.url().nullable().optional(),
})

export const DireccionCrmSchema = z.strictObject({
  linea1: z.string().trim().min(1).nullable().optional(),
  linea2: z.string().trim().min(1).nullable().optional(),
  localidad: z.string().trim().min(1).nullable().optional(),
  region: z.string().trim().min(1).nullable().optional(),
  codigoPostal: z.string().trim().min(1).nullable().optional(),
  pais: PaisCrmSchema.nullable().optional(),
})

export const MetadatosRegistroCrmSchema = z.object({
  creadoEn: InstanteCrmSchema.nullable().optional(),
  actualizadoEn: InstanteCrmSchema.nullable().optional(),
  creadoPor: ReferenciaEntidadCrmSchema.nullable().optional(),
  actualizadoPor: ReferenciaEntidadCrmSchema.nullable().optional(),
}).passthrough()

export function crearContratoLectura(base) {
  return z.object({
    ...base.shape,
    id: IdentificadorCrmSchema,
    metadatos: MetadatosRegistroCrmSchema.nullable().optional(),
  }).passthrough()
}

export function crearContratoActualizacionParcial(esquema, validarCampos = () => {}) {
  const camposOpcionales = Object.fromEntries(Object.entries(esquema.shape).map(([campo, campoSchema]) => [
    campo,
    campoSchema.optional(),
  ]))
  return z.strictObject(camposOpcionales).superRefine((datos, contexto) => {
    if (Object.keys(datos).length === 0) {
      contexto.addIssue({ code: 'custom', message: 'La actualización parcial requiere al menos un campo.' })
    }
    validarCampos(datos, contexto)
  })
}

export function exigirCampos(oReglas) {
  return (datos, contexto) => {
    for (const [condicion, campo, mensaje] of oReglas) {
      if (condicion(datos) && datos[campo] == null) {
        contexto.addIssue({ code: 'custom', path: [campo], message: mensaje })
      }
    }
  }
}
