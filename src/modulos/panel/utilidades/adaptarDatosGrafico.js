import { validarGraficoPanel } from '../contratos/graficos.contratos'
import { compararDecimalCero, presentarValorIndicador } from './presentarIndicador'

function etiquetaPunto(punto) {
  return punto.fecha ?? punto.etiqueta
}

function etiquetaVisual(etiqueta, formatos, traducirEtiqueta) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(etiqueta)) return formatos?.formatearFecha(etiqueta, 'short') ?? etiqueta
  return traducirEtiqueta?.(etiqueta) ?? etiqueta
}

function numeroVisual(valor) {
  const numero = Number(valor)
  return Number.isFinite(numero) ? numero : null
}

function resultado(estado, extras = {}) {
  return Object.freeze({ estado, datos: null, filas: Object.freeze([]), error: null, ...extras })
}

/** Adapta una copia de las series a Chart.js; las cadenas originales se conservan para tooltips y tabla. */
export function adaptarDatosGrafico(entrada, { formatos, traducirEtiqueta } = {}) {
  const validacion = validarGraficoPanel(entrada)
  if (!validacion.success) return resultado('invalido', { error: validacion.error.issues })
  const grafico = validacion.data
  const series = grafico.series.filter((serie) => serie.disponibilidad === 'disponible')
  if (!series.length) return resultado('noDisponible')
  if (series.some((serie) => serie.tipoDato === 'monetario')
    && new Set(series.filter((serie) => serie.tipoDato === 'monetario').map((serie) => serie.moneda)).size > 1) {
    return resultado('noDisponible', { motivo: 'monedasIncompatibles' })
  }

  if (grafico.tipo === 'dona' || grafico.tipo === 'circular') {
    if (series.length !== 1 || series[0].tipoDato === 'monetario' || series[0].puntos.some(({ valor }) => valor === null)) {
      return resultado('invalido', { motivo: 'distribucionIncompatible' })
    }
    const puntos = series[0].puntos
    if (!puntos.length) return resultado('vacio')
    const datos = puntos.map(({ valor }) => numeroVisual(valor))
    if (datos.some((valor) => valor === null || valor < 0)) return resultado('invalido', { motivo: 'valorDistribucionInvalido' })
    if (!puntos.some(({ valor }) => compararDecimalCero(valor) > 0)) return resultado('vacio')
    const etiquetas = puntos.map((punto) => etiquetaVisual(etiquetaPunto(punto), formatos, traducirEtiqueta))
    const filas = puntos.map((punto) => ({ identificador: String(series[0].identificador), serie: series[0].nombre, etiqueta: etiquetaPunto(punto), valor: String(punto.valor), tipoDato: series[0].tipoDato, unidad: series[0].unidad, moneda: series[0].moneda }))
    return resultado('disponible', {
      datos: Object.freeze({ etiquetas: Object.freeze(etiquetas), series: Object.freeze([{ identificador: String(series[0].identificador), etiqueta: series[0].nombre, valores: Object.freeze(datos), valoresOriginales: Object.freeze(puntos.map(({ valor }) => String(valor))), tipoDato: series[0].tipoDato, unidad: series[0].unidad, moneda: series[0].moneda, periodo: series[0].periodo ?? null }]) }),
      filas: Object.freeze(filas.map(Object.freeze)),
    })
  }

  const etiquetasOriginales = [...new Set(series.flatMap((serie) => serie.puntos.map(etiquetaPunto)))]
  if (!etiquetasOriginales.length) return resultado('vacio')
  const adaptadas = []
  const filas = []
  for (const serie of series) {
    const puntos = new Map(serie.puntos.map((punto) => [etiquetaPunto(punto), punto.valor]))
    const valoresOriginales = etiquetasOriginales.map((etiqueta) => puntos.has(etiqueta) ? String(puntos.get(etiqueta)) : null)
    const valores = valoresOriginales.map((valor) => valor === null ? null : numeroVisual(valor))
    if (valores.some((valor, indice) => valoresOriginales[indice] !== null && (valor === null || !Number.isFinite(valor)))) return resultado('invalido', { motivo: 'valorNoFinito' })
    adaptadas.push(Object.freeze({
      identificador: String(serie.identificador),
      etiqueta: serie.nombre,
      valores: Object.freeze(valores),
      valoresOriginales: Object.freeze(valoresOriginales),
      tipoDato: serie.tipoDato,
      moneda: serie.moneda ?? null,
      unidad: serie.unidad ?? null,
      periodo: serie.periodo ?? null,
      granularidad: serie.granularidad ?? null,
      comparativa: /comparativo|anterior/i.test(`${serie.identificador} ${serie.nombre}`),
    }))
    serie.puntos.forEach((punto) => filas.push({
      identificador: String(serie.identificador),
      serie: serie.nombre,
      etiqueta: etiquetaPunto(punto),
      valor: String(punto.valor),
      tipoDato: serie.tipoDato,
      unidad: serie.unidad,
      moneda: serie.moneda ?? null,
    }))
  }
  if (adaptadas.every((serie) => serie.valores.every((valor) => valor === null))) return resultado('vacio')
  return resultado('disponible', {
    datos: Object.freeze({
      etiquetas: Object.freeze(etiquetasOriginales.map((etiqueta) => etiquetaVisual(etiqueta, formatos, traducirEtiqueta))),
      series: Object.freeze(adaptadas),
    }),
    filas: Object.freeze(filas.map(Object.freeze)),
  })
}

export function formatearFilaGrafico(fila, formatos) {
  const presentacion = presentarValorIndicador({
    valor: fila?.valor,
    tipo: fila?.tipoDato ?? 'numerico',
    unidad: fila?.unidad,
    moneda: fila?.moneda,
    formatos,
  })
  return presentacion.estado === 'disponible' ? presentacion.texto : '—'
}
