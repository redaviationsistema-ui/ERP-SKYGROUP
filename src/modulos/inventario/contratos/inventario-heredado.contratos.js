import { z } from 'zod'
import { DecimalInventarioSchema, IdentificadorOriginalInventarioSchema } from './inventario.contratos'

// Forma candidata. Conserva columnas adicionales y acepta celdas sin interpretar.
const celda = z.unknown().optional()
export const RegistroInventarioHeredadoCandidatoSchema = z.looseObject({
  id: IdentificadorOriginalInventarioSchema,
  PartNumber: celda,
  Description: celda,
  AlternatePartNumber: celda,
  ConditionCode: celda,
  Quantity: celda,
  UoM: celda,
  Manufacturer: celda,
  EngineType: celda,
  AircraftType: celda,
  PRICE: celda,
  'CORE VALUE': celda,
  'CERT TYPE': celda,
  OR: celda,
  EX: celda,
  created_at: celda,
  updated_at: celda,
  codigofolio: celda,
}).refine((registro) => Object.hasOwn(registro, 'id'))

function campoObservado(valor) {
  return z.discriminatedUnion('estado', [
    z.strictObject({ estado: z.literal('valido'), valor }),
    z.strictObject({ estado: z.enum(['ausente', 'nulo', 'vacio', 'noAplica', 'invalido']) }),
  ])
}

const texto = campoObservado(z.string().min(1))
const decimal = campoObservado(DecimalInventarioSchema)

export const RegistroInventarioCandidatoNormalizadoSchema = z.strictObject({
  origen: z.strictObject({ identificador: IdentificadorOriginalInventarioSchema, estado: z.literal('pendienteVerificacion') }),
  catalogoTecnico: z.strictObject({
    numeroParte: texto,
    descripcion: texto,
    fabricante: texto,
    modeloMotor: texto,
    modeloAeronave: texto,
    numeroParteAlternativo: texto,
    intercambiabilidadConfirmada: z.null(),
  }),
  existenciasFisicas: z.strictObject({
    cantidad: decimal,
    unidadMedida: texto,
    condicion: texto,
    numeroSerie: z.null(),
    lote: z.null(),
    almacen: z.null(),
    ubicacion: z.null(),
    disponibilidadConfirmada: z.null(),
  }),
  informacionComercial: z.strictObject({
    precio: decimal,
    or: decimal,
    ex: decimal,
    valorNucleo: decimal,
    moneda: z.null(),
  }),
  certificacion: z.strictObject({
    tipo: texto,
    verificacion: z.literal('noVerificada'),
    aeronavegabilidadConfirmada: z.null(),
  }),
  metadatos: z.strictObject({ folio: texto, creadoEn: texto, actualizadoEn: texto }),
  original: RegistroInventarioHeredadoCandidatoSchema,
})
