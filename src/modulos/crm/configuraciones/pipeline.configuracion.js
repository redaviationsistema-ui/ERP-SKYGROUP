import { z } from 'zod'
import { filtroLineaNegocio } from './clasificacion-comercial.configuracion'
import { EtapaPipelineSchema, TransicionPipelineSchema } from '../contratos/pipeline.contratos'

export const FiltrosPipelineSchema = z.array(z.strictObject({
  identificador: z.string().min(1),
  campo: z.string().min(1),
  tipo: z.enum(['texto', 'seleccion', 'fecha']),
  operador: z.literal('igual'),
}))

export const filtrosPipeline = FiltrosPipelineSchema.parse([
  filtroLineaNegocio,
  { identificador: 'empresa', campo: 'empresa', tipo: 'texto', operador: 'igual' },
  { identificador: 'cliente', campo: 'cliente', tipo: 'texto', operador: 'igual' },
  { identificador: 'prospecto', campo: 'prospecto', tipo: 'texto', operador: 'igual' },
  { identificador: 'categoriaComercial', campo: 'categoriaComercial', tipo: 'texto', operador: 'igual' },
  { identificador: 'estado', campo: 'estado', tipo: 'texto', operador: 'igual' },
  { identificador: 'etapaComercial', campo: 'etapaComercial', tipo: 'seleccion', operador: 'igual' },
  { identificador: 'moneda', campo: 'importeEstimado.moneda', tipo: 'texto', operador: 'igual' },
  { identificador: 'ejecutivoResponsable', campo: 'ejecutivoResponsable', tipo: 'texto', operador: 'igual' },
  { identificador: 'fechaEstimadaCierre', campo: 'fechaEstimadaCierre', tipo: 'fecha', operador: 'igual' },
])

export function validarCatalogoEtapas(etapas) {
  const validadas = z.array(EtapaPipelineSchema).parse(etapas)
  if (new Set(validadas.map(({ id }) => String(id))).size !== validadas.length) throw new TypeError('El catálogo de etapas contiene identificadores duplicados.')
  return [...validadas].filter(({ activa }) => activa).sort((a, b) => a.orden - b.orden)
}

export function validarTransicionesPipeline(transiciones, etapas) {
  const validadas = z.array(TransicionPipelineSchema).parse(transiciones)
  const identificadores = new Set(etapas.map(({ id }) => String(id)))
  if (validadas.some(({ origen, destino }) => !identificadores.has(String(origen)) || !identificadores.has(String(destino)))) {
    throw new TypeError('Una transición refiere una etapa fuera del catálogo disponible.')
  }
  return validadas
}
