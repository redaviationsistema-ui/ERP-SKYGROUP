import { z } from 'zod'

const identificador = z.union([z.string().trim().min(1), z.number().finite()])
const decimal = z.union([z.number().finite(), z.string().regex(/^-?\d+(?:\.\d+)?$/)]).nullable()
const fechaCalendario = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((valor) => {
  const fecha = new Date(`${valor}T00:00:00.000Z`)
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor
}, 'La fecha calendario no es válida.')
const periodoSchema = z.object({
  periodoId: z.string().optional(),
  fechaInicial: fechaCalendario,
  fechaFinal: fechaCalendario,
  periodoComparativo: z.object({ fechaInicial: fechaCalendario, fechaFinal: fechaCalendario }).optional().nullable(),
  comparativa: z.enum(['sin-comparativa', 'periodo-anterior-equivalente', 'mismo-periodo-anio-anterior']).optional(),
  zonaHoraria: z.string().trim().min(1).optional(),
  granularidad: z.enum(['hora', 'dia', 'semana', 'mes', 'trimestre', 'anio']).optional(),
}).refine(({ fechaInicial, fechaFinal }) => fechaInicial <= fechaFinal, 'El rango del periodo es incompatible.')
  .refine(({ periodoComparativo }) => !periodoComparativo || periodoComparativo.fechaInicial <= periodoComparativo.fechaFinal, 'El rango comparativo es incompatible.')
  .passthrough()

export const ESTADOS_INDICADOR = Object.freeze(['disponible', 'noDisponible', 'noAutorizado', 'invalido'])
export const TIPOS_INDICADOR = Object.freeze(['numerico', 'monetario', 'porcentual', 'cantidad', 'duracion'])
export const CONVENCIONES_PORCENTUALES = Object.freeze(['fraccion', 'directo'])

export const PeriodoIndicadorSchema = periodoSchema
export const IndicadorSchema = z.object({
  identificador: identificador,
  valor: decimal,
  valorPeriodoAnterior: decimal.optional(),
  tipo: z.enum(TIPOS_INDICADOR),
  unidad: z.string().trim().min(1).nullable().optional(),
  moneda: z.string().regex(/^[A-Z]{3}$/).optional().nullable(),
  monedaPeriodoAnterior: z.string().regex(/^[A-Z]{3}$/).optional().nullable(),
  monedaVariacion: z.string().regex(/^[A-Z]{3}$/).optional().nullable(),
  convencionPorcentual: z.enum(CONVENCIONES_PORCENTUALES).optional(),
  variacionAbsoluta: decimal.optional(),
  variacionPorcentual: decimal.optional(),
  periodo: periodoSchema.optional().nullable(),
  actualizadoEn: z.string().datetime({ offset: true }).optional().nullable(),
  disponibilidad: z.enum(ESTADOS_INDICADOR).default('disponible'),
  metadatos: z.object({ empresaId: identificador, sucursalId: identificador.nullable().optional(), demostracion: z.boolean().optional() }).passthrough().optional(),
}).passthrough().superRefine((indicador, contexto) => {
  if (indicador.tipo === 'monetario' && !indicador.moneda) contexto.addIssue({ code: 'custom', path: ['moneda'], message: 'Un indicador monetario requiere código de moneda.' })
  if (indicador.disponibilidad !== 'disponible' && indicador.valor !== null) contexto.addIssue({ code: 'custom', path: ['valor'], message: 'Un indicador no disponible no puede contener un valor.' })
  if ((indicador.tipo === 'porcentual' && indicador.valor !== null || indicador.variacionPorcentual !== undefined && indicador.variacionPorcentual !== null)
    && !indicador.convencionPorcentual) contexto.addIssue({ code: 'custom', path: ['convencionPorcentual'], message: 'El porcentaje requiere indicar si está expresado como fracción o directamente.' })
})

export const ResumenPanelSchema = z.object({
  indicadores: z.array(IndicadorSchema),
  // Cada gráfico valida sus series de forma aislada para conservar otras secciones válidas ante respuestas parciales.
  series: z.array(z.unknown()).optional(),
  // Los resúmenes se validan por módulo para aislar registros incompatibles.
  resumenes: z.unknown().optional(),
  actividades: z.unknown().optional(),
  tareas: z.unknown().optional(),
  alertas: z.unknown().optional(),
  periodo: periodoSchema.optional().nullable(),
  actualizadoEn: z.string().datetime({ offset: true }).optional().nullable(),
  metadatos: z.object({ empresaId: identificador, sucursalId: identificador.nullable().optional(), demostracion: z.boolean().optional() }).passthrough().optional(),
  erroresPorSeccion: z.record(z.string(), z.object({ codigo: z.union([z.string(), z.number()]).optional(), mensaje: z.string().optional(), disponibilidad: z.enum(ESTADOS_INDICADOR).optional() }).passthrough()).optional(),
  parcial: z.boolean().optional(),
}).passthrough().superRefine((respuesta, contexto) => {
  const ids = new Set()
  respuesta.indicadores.forEach((indicador, indice) => {
    const id = String(indicador.identificador)
    if (ids.has(id)) contexto.addIssue({ code: 'custom', path: ['indicadores', indice, 'identificador'], message: 'El identificador de indicador está duplicado.' })
    ids.add(id)
  })
})

/** Convierte sin alterar el valor ni su precisión; conserva null y cero de forma distinta. */
export function validarIndicador(valor) { return IndicadorSchema.safeParse(valor) }
export function validarPeriodoIndicador(valor) { return PeriodoIndicadorSchema.safeParse(valor) }
export function validarResumenPanel(valor) { return ResumenPanelSchema.safeParse(valor) }
