import { z } from 'zod'
import {
  CategoriaComercialSchema,
  crearContratoActualizacionParcial,
  crearContratoLectura,
  EstadoComercialSchema,
  FechaCalendarioCrmSchema,
  ImporteMonetarioCrmSchema,
  IdentificadorCrmSchema,
  ReferenciaEntidadCrmSchema,
} from './crm.contratos'

const camposOportunidad = z.strictObject({
  lineaNegocioId: IdentificadorCrmSchema.nullable().optional(),
  solicitudComercialId: IdentificadorCrmSchema.nullable().optional(),
  titulo: z.string().trim().min(1),
  cliente: ReferenciaEntidadCrmSchema.nullable().optional(),
  empresa: ReferenciaEntidadCrmSchema.nullable().optional(),
  prospecto: ReferenciaEntidadCrmSchema.nullable().optional(),
  categoriaComercial: CategoriaComercialSchema.nullable().optional(),
  productoServicio: z.string().trim().min(1).nullable().optional(),
  etapaComercial: EstadoComercialSchema,
  estado: EstadoComercialSchema.nullable().optional(),
  importeEstimado: ImporteMonetarioCrmSchema.nullable().optional(),
  probabilidad: z.number().min(0).max(100).nullable().optional(),
  fechaEstimadaCierre: FechaCalendarioCrmSchema.nullable().optional(),
  ejecutivoResponsable: ReferenciaEntidadCrmSchema.nullable().optional(),
  fechaProximoSeguimiento: FechaCalendarioCrmSchema.nullable().optional(),
  observaciones: z.string().nullable().optional(),
})

export const OportunidadCreacionSchema = camposOportunidad
export const OportunidadActualizacionSchema = camposOportunidad
export const OportunidadActualizacionParcialSchema = crearContratoActualizacionParcial(camposOportunidad)
export const OportunidadLecturaSchema = crearContratoLectura(camposOportunidad)

/** Conserva identificadores de relaciones y presupuestos decimales tal como los define el contrato. */
export function normalizarFormularioOportunidad(valores) {
  const datos = structuredClone(valores)
  for (const campo of ['lineaNegocioId', 'solicitudComercialId', 'cliente', 'empresa', 'prospecto', 'categoriaComercial', 'estado', 'ejecutivoResponsable', 'productoServicio', 'fechaEstimadaCierre', 'fechaProximoSeguimiento', 'observaciones']) {
    if (datos[campo] === '') datos[campo] = null
  }
  if (datos.probabilidad === '') datos.probabilidad = null
  if (datos.importeEstimado && typeof datos.importeEstimado === 'object') {
    if (datos.importeEstimado.valor === '') datos.importeEstimado.valor = null
    if (datos.importeEstimado.moneda === '') datos.importeEstimado.moneda = null
    if (datos.importeEstimado.valor == null && datos.importeEstimado.moneda == null) datos.importeEstimado = null
  }
  return datos
}

export const OportunidadFormularioCreacionSchema = z.preprocess(normalizarFormularioOportunidad, OportunidadCreacionSchema)
export const OportunidadFormularioActualizacionSchema = z.preprocess(normalizarFormularioOportunidad, OportunidadActualizacionSchema)
