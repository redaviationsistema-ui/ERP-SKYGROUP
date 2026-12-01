import { z } from 'zod'
import { IdentificadorCrmSchema } from './crm.contratos'

const valor = z.union([z.string(), z.number()]).nullish()
const direccion = z.object({
  company: valor, street: valor, number: valor, city: valor, postal: valor, country: valor,
}).nullish()

export const PartidaQuoteHeredadaSchema = z.object({
  inventory_id: valor, part_number: valor, description: valor, aircraft: valor,
  code: valor, cd: valor, um: valor, qty: valor, delivery: valor, unitPrice: valor,
  or_value: valor, ex_value: valor, core_value: valor, cert_type: valor,
})

export const QuoteHeredadaSchema = z.object({
  id: IdentificadorCrmSchema,
  quote_number: valor, customer_code: valor, customer_id: valor, created_at: valor,
  status: valor, items: z.array(PartidaQuoteHeredadaSchema).nullish(),
  client_email: valor, client_name: valor, client_contact: valor, client_phone: valor,
  client_fax: valor, client_ref: valor, client_exw: valor,
  bill_to: direccion, ship_to: direccion, final_destination: direccion,
  sales_info: z.object({ email: valor, terms: valor, validUntil: valor, salesPerson: valor }).nullish(),
  sent_at: valor, sale_status: valor, validation_description: valor,
})
