import { z } from 'zod'
import { validarFechaCalendario } from '@/compartido/contratos/formularios.contratos'

export const PERIODOS_PANEL = Object.freeze([
  'hoy', 'ayer', 'semana-actual', 'semana-anterior', 'mes-actual',
  'mes-anterior', 'trimestre-actual', 'anio-actual', 'personalizado',
])

export const COMPARATIVAS_PANEL = Object.freeze([
  'sin-comparativa', 'periodo-anterior-equivalente', 'mismo-periodo-anio-anterior',
])

export const FiltrosPanelSchema = z.object({
  periodoId: z.enum(PERIODOS_PANEL),
  fechaInicial: z.string().nullable().optional(),
  fechaFinal: z.string().nullable().optional(),
  comparativa: z.enum(COMPARATIVAS_PANEL),
  zonaHoraria: z.string().trim().min(1),
}).superRefine((filtros, contexto) => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: filtros.zonaHoraria })
  } catch {
    contexto.addIssue({ code: 'custom', path: ['zonaHoraria'], message: 'La zona horaria no es válida.' })
  }
  if (filtros.periodoId !== 'personalizado') return
  if (!validarFechaCalendario(filtros.fechaInicial) || !validarFechaCalendario(filtros.fechaFinal)) {
    contexto.addIssue({ code: 'custom', path: ['fechaInicial'], message: 'Captura un rango completo con fechas reales.' })
  } else if (filtros.fechaInicial > filtros.fechaFinal) {
    contexto.addIssue({ code: 'custom', path: ['fechaFinal'], message: 'La fecha final debe ser igual o posterior a la inicial.' })
  }
})

export const PeriodoPanelSchema = z.object({
  periodoId: z.enum(PERIODOS_PANEL).optional(),
  fechaInicial: z.string().refine(validarFechaCalendario),
  fechaFinal: z.string().refine(validarFechaCalendario),
  comparativa: z.enum(COMPARATIVAS_PANEL),
  periodoComparativo: z.object({
    fechaInicial: z.string().refine(validarFechaCalendario),
    fechaFinal: z.string().refine(validarFechaCalendario),
  }).nullable(),
  zonaHoraria: z.string().trim().min(1),
}).refine(({ fechaInicial, fechaFinal }) => fechaInicial <= fechaFinal, 'El rango del periodo es inválido.')

export function validarFiltrosPanel(valor) { return FiltrosPanelSchema.safeParse(valor) }
export function validarPeriodoPanel(valor) { return PeriodoPanelSchema.safeParse(valor) }
