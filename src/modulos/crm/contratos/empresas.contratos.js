import { z } from 'zod'
import {
  CategoriaComercialSchema,
  crearContratoActualizacionParcial,
  crearContratoLectura,
  DatosContactoCrmSchema,
  DireccionCrmSchema,
  EstadoComercialSchema,
  ReferenciaEntidadCrmSchema,
} from './crm.contratos'

const camposEmpresa = z.strictObject({
  razonSocial: z.string().trim().min(1),
  nombreComercial: z.string().trim().min(1).nullable().optional(),
  identificacionFiscal: z.string().trim().min(1).nullable().optional(),
  pais: z.string().trim().min(2).max(3).nullable().optional(),
  direccion: DireccionCrmSchema.nullable().optional(),
  telefono: DatosContactoCrmSchema.shape.telefono,
  correoElectronico: DatosContactoCrmSchema.shape.correoElectronico,
  sitioWeb: DatosContactoCrmSchema.shape.sitioWeb,
  sectorEmpresarial: CategoriaComercialSchema.nullable().optional(),
  estado: EstadoComercialSchema.nullable().optional(),
  responsableComercial: ReferenciaEntidadCrmSchema.nullable().optional(),
  observaciones: z.string().nullable().optional(),
})

export const EmpresaCreacionSchema = camposEmpresa
export const EmpresaActualizacionSchema = camposEmpresa
export const EmpresaActualizacionParcialSchema = crearContratoActualizacionParcial(camposEmpresa)
export const EmpresaLecturaSchema = crearContratoLectura(camposEmpresa)

/** Convierte controles de texto vacíos en null únicamente para los campos opcionales del contrato. */
export function normalizarFormularioEmpresa(valores) {
  const datos = structuredClone(valores)
  for (const campo of ['nombreComercial', 'identificacionFiscal', 'pais', 'telefono', 'correoElectronico', 'sitioWeb', 'sectorEmpresarial', 'estado', 'responsableComercial', 'observaciones']) {
    if (datos[campo] === '') datos[campo] = null
  }
  if (datos.direccion && typeof datos.direccion === 'object') {
    for (const campo of ['linea1', 'linea2', 'localidad', 'region', 'codigoPostal', 'pais']) {
      if (datos.direccion[campo] === '') datos.direccion[campo] = null
    }
    if (!Object.values(datos.direccion).some((valor) => valor !== undefined)) datos.direccion = null
  }
  return datos
}

export const EmpresaFormularioCreacionSchema = z.preprocess(normalizarFormularioEmpresa, EmpresaCreacionSchema)
export const EmpresaFormularioActualizacionSchema = z.preprocess(normalizarFormularioEmpresa, EmpresaActualizacionSchema)
