import { z } from 'zod'
import {
  CategoriaComercialSchema,
  crearContratoActualizacionParcial,
  crearContratoLectura,
  DatosContactoCrmSchema,
  EstadoComercialSchema,
  FechaCalendarioCrmSchema,
  ImporteMonetarioCrmSchema,
  IdentificadorCrmSchema,
  ReferenciaEntidadCrmSchema,
} from './crm.contratos'

const camposProspecto = z.strictObject({
  lineaNegocioId: IdentificadorCrmSchema.nullable().optional(),
  solicitudComercialId: IdentificadorCrmSchema.nullable().optional(),
  nombre: z.string().trim().min(1),
  empresa: z.string().trim().min(1).nullable().optional(),
  empresaComercial: ReferenciaEntidadCrmSchema.nullable().optional(),
  datosContacto: DatosContactoCrmSchema.nullable().optional(),
  origenComercial: z.string().trim().min(1).nullable().optional(),
  categoriaInteres: CategoriaComercialSchema.nullable().optional(),
  productoServicioSolicitado: z.string().trim().min(1).nullable().optional(),
  presupuestoEstimado: ImporteMonetarioCrmSchema.nullable().optional(),
  calificacionComercial: z.string().trim().min(1).nullable().optional(),
  estado: EstadoComercialSchema.nullable().optional(),
  ejecutivoAsignado: ReferenciaEntidadCrmSchema.nullable().optional(),
  fechaProximoSeguimiento: FechaCalendarioCrmSchema.nullable().optional(),
  observaciones: z.string().nullable().optional(),
})

export const ProspectoCreacionSchema = camposProspecto
export const ProspectoActualizacionSchema = camposProspecto
export const ProspectoActualizacionParcialSchema = crearContratoActualizacionParcial(camposProspecto)
export const ProspectoLecturaSchema = crearContratoLectura(camposProspecto)

/** Normaliza los controles opcionales sin convertir importes ausentes en cero. */
export function normalizarFormularioProspecto(valores) {
  const datos = structuredClone(valores)
  for (const campo of ['lineaNegocioId', 'solicitudComercialId', 'empresaComercial', 'origenComercial', 'categoriaInteres', 'productoServicioSolicitado', 'calificacionComercial', 'estado', 'ejecutivoAsignado', 'fechaProximoSeguimiento', 'observaciones']) {
    if (datos[campo] === '') datos[campo] = null
  }
  const contacto = datos.datosContacto
  if (contacto && typeof contacto === 'object') {
    for (const campo of ['correoElectronico', 'telefono', 'sitioWeb']) if (contacto[campo] === '') contacto[campo] = null
    if (!Object.values(contacto).some((valor) => valor != null && valor !== '')) datos.datosContacto = null
  }
  const presupuesto = datos.presupuestoEstimado
  if (presupuesto && typeof presupuesto === 'object') {
    if (presupuesto.valor === '') presupuesto.valor = null
    if (presupuesto.moneda === '') presupuesto.moneda = null
    if (presupuesto.valor == null && presupuesto.moneda == null) datos.presupuestoEstimado = null
  }
  return datos
}

export const ProspectoFormularioCreacionSchema = z.preprocess(normalizarFormularioProspecto, ProspectoCreacionSchema)
export const ProspectoFormularioActualizacionSchema = z.preprocess(normalizarFormularioProspecto, ProspectoActualizacionSchema)
