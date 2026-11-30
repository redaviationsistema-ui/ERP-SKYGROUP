import { contextoDemostracion } from './demostracion.configuracion'
import { IndicadorSchema } from '@/modulos/panel/contratos/indicadores.contratos'

const valores = Object.freeze([
  ['indicador-ventas', 'monetario', '120000.00', 'MXN', 'MXN', '100000.00', '20000.00', '20'],
  ['indicador-compras', 'monetario', '0.00', 'MXN', 'MXN', '0.00', '0.00', null],
  ['indicador-clientes', 'cantidad', '42', 'personas', null, '40', '2', '5'],
  ['indicador-inventario', 'cantidad', '1500', 'unidades', null, '1400', '100', '7.14'],
  ['indicador-cuentas-por-cobrar', 'monetario', '53420.10', 'MXN', 'MXN', '50000.00', '3420.10', '6.84'],
  ['indicador-cuentas-por-pagar', 'monetario', null, 'MXN', 'MXN', null, null, null],
])

const periodoDemostracion = Object.freeze({
  fechaInicial: '2026-11-01',
  fechaFinal: '2026-11-28',
  periodoComparativo: Object.freeze({ fechaInicial: '2026-10-04', fechaFinal: '2026-10-31' }),
  zonaHoraria: 'America/Mexico_City',
})

const metadatosOperativosDemostracion = Object.freeze({
  empresaId: contextoDemostracion.empresaId,
  sucursalId: contextoDemostracion.sucursalId,
})

const indicadoresPorResumenDemostracion = Object.freeze({
  crm: ['indicador-clientes'],
  ventas: ['indicador-ventas'],
  inventario: ['indicador-inventario'],
  compras: ['indicador-compras'],
  finanzas: ['indicador-cuentas-por-cobrar', 'indicador-cuentas-por-pagar'],
  facturacion: [],
  'recursos-humanos': [],
  proyectos: [],
})

const actividadesDemostracion = Object.freeze([
  {
    identificador: 'demo-actividad-venta-2048', tipo: 'creacion', modulo: 'ventas',
    titulo: 'Pedido VN-2048 registrado', descripcion: 'Pedido de demostración agregado al periodo.',
    referencia: { tipo: 'pedido', identificador: 'DEMO-VN-2048', etiqueta: 'Pedido VN-2048' },
    fechaHora: '2026-11-28T13:20:00-06:00', estado: 'registrada',
    responsable: { identificador: 'demo-usuario-1', nombre: 'María García (demostración)' },
  },
  {
    identificador: 'demo-actividad-inventario-81', tipo: 'actualizacion', modulo: 'inventario',
    titulo: 'Existencia de artículo actualizada', descripcion: 'Movimiento de inventario de demostración.',
    referencia: { tipo: 'articulo', identificador: 'DEMO-ART-81', etiqueta: 'Artículo ART-81' },
    fechaHora: '2026-11-27T10:15:00-06:00', estado: 'registrada',
  },
  {
    identificador: 'demo-actividad-crm-52', tipo: 'comentario', modulo: 'crm',
    titulo: 'Nota agregada a una oportunidad',
    referencia: { tipo: 'oportunidad', identificador: 'DEMO-OP-52', etiqueta: 'Oportunidad OP-52' },
    fechaHora: '2026-11-26T16:40:00-06:00', estado: 'registrada',
  },
].map((actividad) => Object.freeze({ ...actividad, contexto: metadatosOperativosDemostracion })))

const tareasDemostracion = Object.freeze([
  {
    identificador: 'demo-tarea-ventas-16', titulo: 'Revisar pedido VN-2048', descripcion: 'Tarea ilustrativa de seguimiento.',
    modulo: 'ventas', responsable: { identificador: 'demo-usuario-2', nombre: 'Jorge López (demostración)' },
    fechaVencimiento: '2026-11-30', prioridad: 'alta', estado: 'pendiente', pendiente: true, completada: false, vencida: false,
    referencia: { tipo: 'pedido', identificador: 'DEMO-VN-2048', etiqueta: 'Pedido VN-2048' },
  },
  {
    identificador: 'demo-tarea-compras-09', titulo: 'Confirmar recepción de compra',
    modulo: 'compras', fechaVencimiento: '2026-11-20', prioridad: 'normal', estado: 'pendiente', pendiente: true, completada: false, vencida: true,
    referencia: { tipo: 'compra', identificador: 'DEMO-CMP-09', etiqueta: 'Compra CMP-09' },
  },
].map((tarea) => Object.freeze({ ...tarea, contexto: metadatosOperativosDemostracion })))

const alertasDemostracion = Object.freeze([
  {
    identificador: 'demo-alerta-inventario-04', tipo: 'existencia_baja', severidad: 'advertencia',
    titulo: 'Revisar existencia de artículo ART-81', descripcion: 'Alerta ilustrativa, no calculada por el frontend.',
    modulo: 'inventario', fechaGeneracion: '2026-11-28T09:30:00-06:00', estado: 'activa',
    referencia: { tipo: 'articulo', identificador: 'DEMO-ART-81', etiqueta: 'Artículo ART-81' },
  },
  {
    identificador: 'demo-alerta-operacion-02', tipo: 'actividad_pendiente', severidad: 'informativa',
    titulo: 'Hay una actividad comercial pendiente de revisión', modulo: 'crm',
    fechaGeneracion: '2026-11-27T14:05:00-06:00', estado: 'activa',
  },
].map((alerta) => Object.freeze({ ...alerta, contexto: metadatosOperativosDemostracion })))

const seriesDemostracion = Object.freeze([
  {
    graficoId: 'grafico-resumen-ventas', identificador: 'ventas-periodo-actual', nombre: 'Ventas del periodo actual', tipoDato: 'monetario', moneda: 'MXN', granularidad: 'semana',
    puntos: [20000, 25000, 35000, 40000].map((valor, indice) => ({ etiqueta: `Semana ${indice + 1}`, valor: String(valor) })),
  },
  {
    graficoId: 'grafico-resumen-ventas', identificador: 'ventas-periodo-comparativo', nombre: 'Ventas del periodo comparativo', tipoDato: 'monetario', moneda: 'MXN', granularidad: 'semana',
    puntos: [15000, 20000, 30000, 35000].map((valor, indice) => ({ etiqueta: `Semana ${indice + 1}`, valor: String(valor) })),
  },
  {
    graficoId: 'grafico-ingresos-egresos', identificador: 'ingresos', nombre: 'Ingresos', tipoDato: 'monetario', moneda: 'MXN', granularidad: 'semana',
    puntos: [42000, 36000, 44000, 42000].map((valor, indice) => ({ etiqueta: `Semana ${indice + 1}`, valor: String(valor) })),
  },
  {
    graficoId: 'grafico-ingresos-egresos', identificador: 'egresos', nombre: 'Egresos', tipoDato: 'monetario', moneda: 'MXN', granularidad: 'semana',
    puntos: [28000, 32000, 31000, 32000].map((valor, indice) => ({ etiqueta: `Semana ${indice + 1}`, valor: String(valor) })),
  },
  {
    graficoId: 'grafico-actividad-comercial', identificador: 'actividad-comercial', nombre: 'Actividad comercial', tipoDato: 'cantidad', unidad: 'operaciones', granularidad: 'categoria',
    puntos: [['prospectos', 12], ['oportunidades', 8], ['cotizaciones', 6], ['negociaciones', 4], ['ganadas', 3]].map(([etiqueta, valor]) => ({ etiqueta, valor: String(valor) })),
  },
].map((serie) => Object.freeze({
  ...serie,
  disponibilidad: 'disponible',
  periodo: serie.identificador === 'ventas-periodo-comparativo'
    ? periodoDemostracion.periodoComparativo
    : periodoDemostracion,
  metadatos: { empresaId: contextoDemostracion.empresaId, sucursalId: contextoDemostracion.sucursalId },
})))

function mismoRango(primero, segundo) {
  return primero?.fechaInicial === segundo?.fechaInicial && primero?.fechaFinal === segundo?.fechaFinal
}

/** Datos deterministas locales; solo existe el rango fijo de noviembre de 2026. */
export async function consultarIndicadoresDemostracion({ identificadores = [], graficoIds = [], operacionesSolicitadas = [], resumenesSolicitados = [], periodo = null, contexto, signal } = {}) {
  if (signal?.aborted) throw Object.assign(new Error('Consulta cancelada.'), { name: 'AbortError' })
  if (String(contexto?.empresaId) !== String(contextoDemostracion.empresaId)
    || String(contexto?.sucursalId ?? '') !== String(contextoDemostracion.sucursalId ?? '')) {
    throw new Error('El contexto no pertenece a la demostración local.')
  }
  const periodoSolicitado = periodo ?? { ...periodoDemostracion, comparativa: 'periodo-anterior-equivalente' }
  const rangoDisponible = mismoRango(periodoSolicitado, periodoDemostracion)
  const comparativaDisponible = rangoDisponible
    && periodoSolicitado.comparativa !== 'sin-comparativa'
    && mismoRango(periodoSolicitado.periodoComparativo, periodoDemostracion.periodoComparativo)
  const periodoUsado = {
    ...periodoSolicitado,
    periodoComparativo: comparativaDisponible ? periodoDemostracion.periodoComparativo : null,
  }
  const actualizadoEn = '2026-11-28T15:30:00-06:00'
  const indicadores = (rangoDisponible ? valores : []).filter(([id]) => identificadores.includes(id)).map(([identificador, tipo, valor, unidad, moneda, valorPeriodoAnterior, variacionAbsoluta, variacionPorcentual]) => IndicadorSchema.parse({
    identificador,
    tipo,
    valor,
    valorPeriodoAnterior: comparativaDisponible ? valorPeriodoAnterior : null,
    variacionAbsoluta: comparativaDisponible ? variacionAbsoluta : null,
    variacionPorcentual: comparativaDisponible ? variacionPorcentual : null,
    ...(comparativaDisponible && variacionPorcentual !== null ? { convencionPorcentual: 'directo' } : {}),
    unidad,
    ...(moneda ? { moneda } : {}),
    ...(moneda && comparativaDisponible ? { monedaPeriodoAnterior: moneda, monedaVariacion: moneda } : {}),
    disponibilidad: valor === null ? 'noDisponible' : 'disponible',
    periodo: periodoUsado,
    actualizadoEn,
    metadatos: { empresaId: contextoDemostracion.empresaId, sucursalId: contextoDemostracion.sucursalId, demostracion: true },
  }))
  return {
    indicadores,
    series: rangoDisponible ? seriesDemostracion.filter((serie) => graficoIds.includes(serie.graficoId)
      && (serie.identificador !== 'ventas-periodo-comparativo' || comparativaDisponible)
      && (serie.identificador !== 'ventas-periodo-actual' || serie.graficoId !== 'grafico-resumen-ventas' || periodoUsado.fechaInicial === periodoDemostracion.fechaInicial)
    ).map((serie) => ({
      ...serie,
      periodo: serie.identificador === 'ventas-periodo-comparativo'
        ? periodoDemostracion.periodoComparativo
        : { fechaInicial: periodoUsado.fechaInicial, fechaFinal: periodoUsado.fechaFinal, zonaHoraria: periodoUsado.zonaHoraria },
    })) : [],
    periodo: periodoUsado,
    actualizadoEn,
    ...(operacionesSolicitadas.includes('operacion-actividad-reciente') ? {
      actividades: rangoDisponible ? actividadesDemostracion : [],
    } : {}),
    ...(operacionesSolicitadas.includes('operacion-tareas') ? { tareas: tareasDemostracion } : {}),
    ...(operacionesSolicitadas.includes('operacion-alertas') ? { alertas: alertasDemostracion } : {}),
    ...(resumenesSolicitados.length ? {
      resumenes: resumenesSolicitados.filter((identificador) => Object.hasOwn(indicadoresPorResumenDemostracion, identificador)).map((identificador) => {
        const idsIndicadores = indicadoresPorResumenDemostracion[identificador]
        const resumenIndicadores = indicadores.filter((indicador) => idsIndicadores.includes(String(indicador.identificador)))
        return {
          identificador,
          indicadores: resumenIndicadores,
          disponibilidad: resumenIndicadores.some(({ disponibilidad, valor }) => disponibilidad === 'disponible' && valor !== null)
            ? 'disponible'
            : 'noDisponible',
          periodo: periodoUsado,
          actualizadoEn,
          contexto: metadatosOperativosDemostracion,
          demostracion: true,
        }
      }),
    } : {}),
    metadatos: { empresaId: contextoDemostracion.empresaId, sucursalId: contextoDemostracion.sucursalId, demostracion: true },
  }
}
