import { z } from 'zod'
import { PeriodoIndicadorSchema } from './indicadores.contratos'

const identificador = z.union([z.string().trim().min(1), z.number().finite()])
const valorGrafico = z.union([z.number().finite(), z.string().regex(/^-?\d+(?:\.\d+)?$/)]).nullable()

export const TIPOS_GRAFICO = Object.freeze(['linea', 'barras', 'circular', 'dona'])
export const TIPOS_DATO_GRAFICO = Object.freeze(['numerico', 'monetario', 'cantidad', 'porcentual'])
export const ESTADOS_GRAFICO = Object.freeze(['disponible', 'noDisponible', 'noAutorizado', 'invalido'])
export const GRANULARIDADES_GRAFICO = Object.freeze(['hora', 'dia', 'semana', 'mes', 'trimestre', 'anio', 'categoria'])

export const PuntoGraficoSchema = z.object({
  fecha: z.string().trim().min(1).optional(),
  etiqueta: z.string().trim().min(1).optional(),
  valor: valorGrafico,
}).passthrough().refine((punto) => Boolean(punto.fecha || punto.etiqueta), 'Cada punto requiere fecha o etiqueta.')

export const SerieGraficoSchema = z.object({
  graficoId: identificador,
  identificador: identificador,
  nombre: z.string().trim().min(1),
  tipoDato: z.enum(TIPOS_DATO_GRAFICO),
  unidad: z.string().trim().min(1).nullable().optional(),
  moneda: z.string().regex(/^[A-Z]{3}$/).nullable().optional(),
  periodo: PeriodoIndicadorSchema.nullable().optional(),
  granularidad: z.enum(GRANULARIDADES_GRAFICO).optional(),
  disponibilidad: z.enum(ESTADOS_GRAFICO).default('disponible'),
  puntos: z.array(PuntoGraficoSchema),
  metadatos: z.object({ empresaId: identificador, sucursalId: identificador.nullable().optional() }).passthrough().optional(),
}).passthrough().superRefine((serie, contexto) => {
  if (serie.tipoDato === 'monetario' && !serie.moneda) contexto.addIssue({ code: 'custom', path: ['moneda'], message: 'Una serie monetaria requiere código de moneda.' })
  const etiquetas = new Set()
  serie.puntos.forEach((punto, indice) => {
    const etiqueta = punto.fecha ?? punto.etiqueta
    if (etiquetas.has(etiqueta)) contexto.addIssue({ code: 'custom', path: ['puntos', indice], message: 'Una serie no puede repetir etiquetas.' })
    etiquetas.add(etiqueta)
  })
  if (serie.disponibilidad === 'disponible' && serie.puntos.some(({ valor }) => valor === null)) {
    contexto.addIssue({ code: 'custom', path: ['puntos'], message: 'Una serie disponible no puede incluir valores nulos.' })
  }
})

export const GraficoPanelSchema = z.object({
  identificador,
  tipo: z.enum(TIPOS_GRAFICO),
  series: z.array(SerieGraficoSchema),
  periodo: PeriodoIndicadorSchema.nullable().optional(),
  actualizadoEn: z.string().datetime({ offset: true }).nullable().optional(),
  disponibilidad: z.enum(ESTADOS_GRAFICO),
  parcial: z.boolean().default(false),
}).passthrough().superRefine((grafico, contexto) => {
  if (grafico.disponibilidad === 'disponible' && !grafico.series.some(({ disponibilidad }) => disponibilidad === 'disponible')) {
    contexto.addIssue({ code: 'custom', path: ['series'], message: 'Un gráfico disponible requiere al menos una serie disponible.' })
  }
})

export function validarSerieGrafico(valor) { return SerieGraficoSchema.safeParse(valor) }
export function validarGraficoPanel(valor) { return GraficoPanelSchema.safeParse(valor) }
