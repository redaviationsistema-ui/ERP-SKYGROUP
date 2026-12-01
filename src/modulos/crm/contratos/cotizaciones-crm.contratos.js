import { z } from 'zod'
import { IdentificadorCrmSchema, MonedaCrmSchema } from './crm.contratos'
import { QuoteHeredadaSchema } from './quotes-heredadas.contratos'

export const camposVinculosCotizacion = Object.freeze([
  'empresaComercialId', 'clienteId', 'contactoId', 'prospectoId',
  'solicitudComercialId', 'oportunidadId', 'lineaNegocioId',
])

export const VinculosCotizacionSchema = z.strictObject(Object.fromEntries(
  camposVinculosCotizacion.map((campo) => [campo, IdentificadorCrmSchema.optional()]),
))
export const VinculacionCotizacionSchema = VinculosCotizacionSchema.refine(
  (datos) => Object.values(datos).some((id) => id !== undefined),
)

const ContextoIdSchema = z.union([IdentificadorCrmSchema, z.string().regex(/^[\w.-]+:[\w.-]+$/)])

export const OrigenCotizacionSchema = z.strictObject({
  sistema: z.string().trim().min(1), identificador: IdentificadorCrmSchema,
  empresaId: ContextoIdSchema, sucursalId: ContextoIdSchema,
})

const valor = z.union([z.string(), z.number()]).nullish()
const decimal = z.strictObject({ original: valor, decimal: z.string().regex(/^-?\d+(?:\.\d+)?$/).nullable() })
const direccion = z.strictObject({
  empresa: valor, calle: valor, numero: valor, ciudad: valor, codigoPostal: valor, pais: valor,
}).nullish()

export const PartidaCotizacionSchema = z.strictObject({
  inventarioId: valor, numeroParte: valor, descripcion: valor, aeronave: valor,
  codigo: valor, codigoCondicion: valor, unidadMedida: valor, cantidad: decimal, entrega: valor,
  precioUnitario: decimal, valorOriginal: decimal, valorIntercambio: decimal, valorNucleo: decimal,
  tipoCertificado: valor,
})

export const ResumenCotizacionSchema = z.strictObject({
  id: IdentificadorCrmSchema, origen: OrigenCotizacionSchema, folio: valor,
  nombreCliente: valor, creadaEn: valor, estadoOriginal: valor, estadoVentaOriginal: valor,
  moneda: MonedaCrmSchema.nullable(), vinculos: VinculosCotizacionSchema,
})

export const CotizacionCrmSchema = ResumenCotizacionSchema.extend({
  codigoClienteHistorico: valor, clienteHistoricoId: valor, correoCliente: valor,
  contactoCliente: valor, telefonoCliente: valor, faxCliente: valor, referenciaCliente: valor,
  exwCliente: valor, facturacion: direccion, envio: direccion, destinoFinal: direccion,
  informacionComercial: z.strictObject({ correo: valor, condiciones: valor, validaHasta: valor, vendedorHistorico: valor }).nullish(),
  enviadaEn: valor, descripcionValidacion: valor,
})

export const CotizacionNormalizadaSchema = CotizacionCrmSchema.extend({
  partidas: z.array(PartidaCotizacionSchema).nullish(),
  original: QuoteHeredadaSchema,
})
