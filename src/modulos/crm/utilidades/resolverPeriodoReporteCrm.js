import { resolverPeriodoPanel } from '@/modulos/panel/utilidades/resolverPeriodoPanel'

/** Resuelve el mismo catálogo y zona horaria empresarial usados por el panel principal. */
export function resolverFiltrosReporteCrm(filtros, zonaHoraria, ahora = new Date()) {
  if (!zonaHoraria) throw new Error('El periodo comercial requiere una zona horaria empresarial confirmada.')
  const resultado = resolverPeriodoPanel({
    periodoId: filtros.periodoId ?? 'anio-actual',
    fechaInicial: filtros.fechaInicial ?? null,
    fechaFinal: filtros.fechaFinal ?? null,
    comparativa: 'sin-comparativa',
    zonaHoraria,
    ahora,
  })
  if (!resultado.success) throw resultado.error ?? new TypeError('El periodo comercial no es válido.')
  return { ...filtros, fechaInicial: resultado.data.fechaInicial, fechaFinal: resultado.data.fechaFinal }
}
