import { z } from 'zod'
import {
  CategoriaComercialSchema,
  crearContratoActualizacionParcial,
  DatosContactoCrmSchema,
  DireccionCrmSchema,
  EstadoComercialSchema,
  IdentificadorCrmSchema,
  MetadatosRegistroCrmSchema,
  ReferenciaEntidadCrmSchema,
} from './crm.contratos'

const tiposClientePredeterminados = Object.freeze(['individual', 'corporativo'])

/** La política de tipos queda configurable por empresa; ambos están permitidos inicialmente. */
export function crearEsquemaCliente({ permitirIndividual = true, permitirCorporativo = true } = {}) {
  if (typeof permitirIndividual !== 'boolean' || typeof permitirCorporativo !== 'boolean') {
    throw new TypeError('La configuración del tipo de cliente debe usar valores booleanos explícitos.')
  }
  const tipos = [
    ...(permitirIndividual ? ['individual'] : []),
    ...(permitirCorporativo ? ['corporativo'] : []),
  ]
  if (tipos.length === 0) throw new TypeError('La configuración del CRM debe permitir al menos un tipo de cliente.')
  const tipoCliente = z.enum(tipos)
  const formaBase = {
    tipoCliente,
    nombre: z.string().trim().min(1).nullable().optional(),
    razonSocial: z.string().trim().min(1).nullable().optional(),
    empresaComercial: ReferenciaEntidadCrmSchema.nullable().optional(),
    identificacionFiscal: z.string().trim().min(1).nullable().optional(),
    datosContacto: DatosContactoCrmSchema.nullable().optional(),
    pais: z.string().trim().min(2).max(3).nullable().optional(),
    monedaPreferida: z.string().regex(/^[A-Z]{3}$/).nullable().optional(),
    categoriaComercial: CategoriaComercialSchema.nullable().optional(),
    estado: EstadoComercialSchema.nullable().optional(),
    ejecutivoResponsable: ReferenciaEntidadCrmSchema.nullable().optional(),
    direccion: DireccionCrmSchema.nullable().optional(),
    observaciones: z.string().nullable().optional(),
  }
  const validarTipo = (datos, contexto) => {
    const campo = datos.tipoCliente === 'individual' ? 'nombre' : 'razonSocial'
    if (datos[campo] == null || datos[campo] === '') {
      contexto.addIssue({ code: 'custom', path: [campo], message: `El campo ${campo} es obligatorio para el tipo de cliente.` })
    }
  }

  const baseCreacion = z.strictObject(formaBase).superRefine(validarTipo)
  return { tipos, baseCreacion, validarTipo, formaBase }
}

export const ClienteTiposDisponibles = tiposClientePredeterminados
const contrato = crearEsquemaCliente()
export const ClienteCreacionSchema = contrato.baseCreacion
export const ClienteActualizacionSchema = ClienteCreacionSchema
export const ClienteActualizacionParcialSchema = crearContratoActualizacionParcial(
  z.strictObject(contrato.formaBase),
  (datos, contexto) => {
    if (datos.tipoCliente !== undefined) contrato.validarTipo(datos, contexto)
  },
)
export const ClienteLecturaSchema = z.object({
  ...contrato.formaBase,
  id: IdentificadorCrmSchema,
  metadatos: MetadatosRegistroCrmSchema.nullable().optional(),
}).passthrough().superRefine(contrato.validarTipo)

export function crearContratoCliente({ permitirIndividual = true, permitirCorporativo = true } = {}) {
  const personalizado = crearEsquemaCliente({ permitirIndividual, permitirCorporativo })
  const creacion = personalizado.baseCreacion
  const lectura = z.object({
    ...personalizado.formaBase,
    id: IdentificadorCrmSchema,
    metadatos: MetadatosRegistroCrmSchema.nullable().optional(),
  }).passthrough().superRefine(personalizado.validarTipo)
  const parcial = crearContratoActualizacionParcial(
    z.strictObject(personalizado.formaBase),
    (datos, contexto) => {
      if (datos.tipoCliente !== undefined) personalizado.validarTipo(datos, contexto)
    },
  )
  return Object.freeze({ lectura, creacion, actualizacion: creacion, actualizacionParcial: parcial })
}

/** Normaliza entradas opcionales de formularios; la validación final sigue siendo el contrato CRM. */
export function normalizarFormularioCliente(valores) {
  const datos = structuredClone(valores)
  for (const campo of ['nombre', 'razonSocial', 'empresaComercial', 'identificacionFiscal', 'pais', 'monedaPreferida', 'categoriaComercial', 'estado', 'ejecutivoResponsable', 'observaciones']) {
    if (datos[campo] === '') datos[campo] = null
  }
  for (const [contenedor, campos] of [['datosContacto', ['correoElectronico', 'telefono', 'sitioWeb']], ['direccion', ['linea1', 'linea2', 'localidad', 'region', 'codigoPostal', 'pais']]]) {
    if (!datos[contenedor] || typeof datos[contenedor] !== 'object') continue
    for (const campo of campos) if (datos[contenedor][campo] === '') datos[contenedor][campo] = null
    if (!Object.values(datos[contenedor]).some((valor) => valor !== undefined)) datos[contenedor] = null
  }
  return datos
}

export const ClienteFormularioCreacionSchema = z.preprocess(normalizarFormularioCliente, ClienteCreacionSchema)
export const ClienteFormularioActualizacionSchema = z.preprocess(normalizarFormularioCliente, ClienteActualizacionSchema)
