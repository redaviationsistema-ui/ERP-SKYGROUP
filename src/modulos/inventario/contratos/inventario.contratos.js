import { z } from 'zod'
import { esIdentificadorRecurso } from '@/compartido/contratos/recursos.contratos'

export const IdentificadorOriginalInventarioSchema = z.union([
  z.string().refine((valor) => valor.trim().length > 0),
  z.number().int(),
])
const IdentificadorInventarioSchema = z.union([z.string(), z.number()]).refine(esIdentificadorRecurso)

export const DecimalInventarioSchema = z.string().regex(/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/)

const idOpcional = IdentificadorInventarioSchema.nullish()
const texto = z.string().trim().min(1)
const textoOpcional = texto.nullish()
const registro = z.strictObject({
  id: IdentificadorInventarioSchema,
  empresaId: IdentificadorOriginalInventarioSchema,
  sucursalId: IdentificadorOriginalInventarioSchema,
})
const referencia = registro.extend({
  codigo: texto,
  nombre: texto,
  descripcion: textoOpcional,
})
const articuloTecnico = registro.extend({
  numeroParte: texto,
  descripcion: textoOpcional,
  fabricanteId: idOpcional,
})

const camposParte = articuloTecnico.pick({ numeroParte: true, descripcion: true, fabricanteId: true }).extend({
  unidadMedida: textoOpcional,
  modeloAeronaveId: idOpcional,
  modeloMotorId: idOpcional,
})
export const ParteInventarioEscrituraSchema = camposParte
export const ParteInventarioSchema = articuloTecnico.extend({
  ...camposParte.shape,
  referenciasAlternativas: z.array(texto).optional(),
  origen: z.strictObject({
    sistema: texto,
    identificador: IdentificadorOriginalInventarioSchema,
    folio: textoOpcional,
  }).nullish(),
  activo: z.boolean().optional(),
  creadoEn: z.iso.datetime({ offset: true }).nullish(),
  actualizadoEn: z.iso.datetime({ offset: true }).nullish(),
})
export const MotorInventarioSchema = articuloTecnico.extend({ modeloMotorId: idOpcional })
export const ComponenteInventarioSchema = articuloTecnico.extend({ modeloAeronaveId: idOpcional, modeloMotorId: idOpcional })
export const ParteAlternativaInventarioSchema = registro.extend({
  parteId: IdentificadorInventarioSchema,
  numeroParteAlternativo: texto,
  parteAlternativaId: idOpcional,
})
export const FabricanteInventarioSchema = referencia
export const ModeloAeronaveInventarioSchema = referencia.extend({ fabricanteId: idOpcional })
export const ModeloMotorInventarioSchema = referencia.extend({ fabricanteId: idOpcional })
export const CompatibilidadInventarioSchema = registro.extend({
  parteId: IdentificadorInventarioSchema,
  modeloAeronaveId: idOpcional,
  modeloMotorId: idOpcional,
  referenciaTecnica: textoOpcional,
}).refine(({ modeloAeronaveId, modeloMotorId }) => modeloAeronaveId != null || modeloMotorId != null,
  { message: 'La relación técnica requiere al menos un modelo.' })

export const CondicionInventarioSchema = referencia
export const CertificacionInventarioSchema = referencia.extend({
  referenciaDocumental: textoOpcional,
})
export const PrecioInventarioSchema = registro.extend({
  parteId: IdentificadorInventarioSchema,
  modalidadComercialId: idOpcional,
  precio: DecimalInventarioSchema.nullish(),
  or: DecimalInventarioSchema.nullish(),
  ex: DecimalInventarioSchema.nullish(),
  valorNucleo: DecimalInventarioSchema.nullish(),
  moneda: z.string().regex(/^[A-Z]{3}$/).nullable(),
  vigenteDesde: z.iso.date().nullish(),
  vigenteHasta: z.iso.date().nullish(),
})
export const ModalidadComercialInventarioSchema = referencia
export const ExistenciaInventarioSchema = registro.extend({
  parteId: IdentificadorInventarioSchema,
  numeroSerie: textoOpcional,
  lote: textoOpcional,
  cantidad: DecimalInventarioSchema.nullish(),
  unidadMedida: textoOpcional,
  condicionId: idOpcional,
  almacenId: idOpcional,
  ubicacionId: idOpcional,
  disponibilidadConfirmada: z.boolean().nullable(),
})
export const AlmacenInventarioSchema = referencia
export const UbicacionInventarioSchema = referencia.extend({ almacenId: IdentificadorInventarioSchema })
