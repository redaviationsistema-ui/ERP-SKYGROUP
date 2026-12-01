import { QuoteHeredadaSchema } from '../contratos/quotes-heredadas.contratos'
import { CotizacionNormalizadaSchema } from '../contratos/cotizaciones-crm.contratos'

function decimalExacto(original) {
  const texto = typeof original === 'number' && Math.abs(original) <= Number.MAX_SAFE_INTEGER
    ? String(original) : typeof original === 'string' ? original.trim() : ''
  const coincidencia = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(texto)
  if (!coincidencia) return { original, decimal: null }
  const [, signo, entero, fraccion = '', potencia = '0'] = coincidencia
  const digitos = entero + fraccion
  const exponente = Number(potencia)
  if (!digitos.length || !Number.isInteger(exponente) || Math.abs(exponente) > 1000) return { original, decimal: null }

  const posicion = entero.length + exponente
  const parteEntera = posicion <= 0 ? '0' : digitos.slice(0, posicion).padEnd(posicion, '0')
  const parteDecimal = posicion <= 0 ? '0'.repeat(-posicion) + digitos : digitos.slice(posicion)
  const magnitud = parteEntera.replace(/^0+(?=\d)/, '') + (parteDecimal ? `.${parteDecimal}` : '')
  return { original, decimal: (signo === '-' ? '-' : '') + magnitud }
}

function direccion(valor) {
  if (valor == null) return valor
  const { company, street, number, city, postal, country } = valor
  return { empresa: company, calle: street, numero: number, ciudad: city, codigoPostal: postal, pais: country }
}

function partida(valor) {
  return {
    inventarioId: valor.inventory_id, numeroParte: valor.part_number, descripcion: valor.description,
    aeronave: valor.aircraft, codigo: valor.code, codigoCondicion: valor.cd, unidadMedida: valor.um,
    cantidad: decimalExacto(valor.qty), entrega: valor.delivery, tipoCertificado: valor.cert_type,
    precioUnitario: decimalExacto(valor.unitPrice), valorOriginal: decimalExacto(valor.or_value),
    valorIntercambio: decimalExacto(valor.ex_value), valorNucleo: decimalExacto(valor.core_value),
  }
}

export function normalizarQuoteHeredada(entrada, { id, sistema, empresaId, sucursalId }) {
  const original = QuoteHeredadaSchema.parse(entrada)
  const comercial = original.sales_info
  return CotizacionNormalizadaSchema.parse({
    id, origen: { sistema, identificador: original.id, empresaId, sucursalId },
    folio: original.quote_number, nombreCliente: original.client_name, creadaEn: original.created_at,
    estadoOriginal: original.status, estadoVentaOriginal: original.sale_status,
    codigoClienteHistorico: original.customer_code, clienteHistoricoId: original.customer_id,
    correoCliente: original.client_email, contactoCliente: original.client_contact, telefonoCliente: original.client_phone,
    faxCliente: original.client_fax, referenciaCliente: original.client_ref, exwCliente: original.client_exw,
    facturacion: direccion(original.bill_to), envio: direccion(original.ship_to), destinoFinal: direccion(original.final_destination),
    informacionComercial: comercial == null ? comercial : {
      correo: comercial.email, condiciones: comercial.terms, validaHasta: comercial.validUntil, vendedorHistorico: comercial.salesPerson,
    },
    enviadaEn: original.sent_at, descripcionValidacion: original.validation_description,
    partidas: original.items == null ? original.items : original.items.map(partida),
    moneda: null, vinculos: {}, original,
  })
}
