import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { validarSerieGrafico } from '../contratos/graficos.contratos'
import { graficosPanel } from '../configuraciones/graficos.configuracion'
import { adaptarDatosGrafico } from '../utilidades/adaptarDatosGrafico'

function crearErrorGrafico(claveMensaje = 'panel.graficos.respuestaInvalida') {
  return Object.freeze({ tipo: 'contrato', estado: null, claveMensaje, cancelado: false, reintentable: false })
}

export function useGraficosPanel({ fuente } = {}) {
  if (!fuente?.respuestaPanel || !fuente?.estado) throw new TypeError('useGraficosPanel requiere la fuente consolidada de useIndicadoresPanel.')
  const formatos = useFormatosRegionales()
  const { t, te } = useI18n({ useScope: 'global' })

  const graficos = computed(() => graficosPanel.map((configuracion) => {
    const base = { ...configuracion, grafico: null, datos: null, filas: [], error: null, parcial: false }
    if (fuente.cargando.value || fuente.estado.value === 'cargando') return { ...base, estado: 'cargando' }
    if (fuente.error.value || fuente.estado.value === 'error') return { ...base, estado: 'error', error: fuente.error.value }
    if (fuente.graficosDenegados?.value?.includes(configuracion.identificador)) return { ...base, estado: 'noAutorizado' }

    const respuesta = fuente.respuestaPanel.value
    if (!respuesta) return { ...base, estado: 'noDisponible' }
    const originales = (Array.isArray(respuesta.series) ? respuesta.series : [])
      .filter((serie) => String(serie?.graficoId ?? '') === configuracion.identificador)
    const analisis = originales.map((serie) => ({ original: serie, resultado: validarSerieGrafico(serie) }))
    const seriesValidas = analisis.filter(({ resultado }) => resultado.success).map(({ resultado }) => resultado.data)
    const seriesDisponibles = seriesValidas.filter((serie) => serie.disponibilidad === 'disponible')
    if (!seriesDisponibles.length) {
      const errorParcial = respuesta.erroresPorSeccion?.[configuracion.identificador]
      if (errorParcial || originales.length && analisis.every(({ resultado }) => !resultado.success)) {
        return { ...base, estado: 'error', error: crearErrorGrafico() }
      }
      return { ...base, estado: originales.length ? 'vacio' : 'noDisponible' }
    }

    const esperadas = new Set(configuracion.seriesEsperadas)
    const recibidas = new Set(seriesDisponibles.map(({ identificador }) => String(identificador)))
    const parcial = analisis.some(({ resultado }) => !resultado.success)
      || [...esperadas].some((identificador) => !recibidas.has(identificador))
      || seriesValidas.some((serie) => serie.disponibilidad !== 'disponible')
    const grafico = {
      identificador: configuracion.identificador,
      tipo: configuracion.tipo,
      series: seriesDisponibles,
      periodo: respuesta.periodo ?? null,
      actualizadoEn: respuesta.actualizadoEn ?? null,
      disponibilidad: 'disponible',
      parcial,
    }
    const traducirEtiqueta = (etiqueta) => {
      const clave = `panel.graficos.categorias.${etiqueta}`
      return te(clave) ? t(clave) : etiqueta
    }
    const adaptacion = adaptarDatosGrafico(grafico, { formatos, traducirEtiqueta })
    if (adaptacion.estado === 'invalido') return { ...base, estado: 'error', error: crearErrorGrafico() }
    if (adaptacion.estado !== 'disponible') return {
      ...base,
      estado: adaptacion.estado,
      descripcion: adaptacion.motivo === 'monedasIncompatibles' ? t('panel.graficos.monedasIncompatibles') : '',
    }
    const seriesTraducidas = adaptacion.datos.series.map((serie) => {
      const clave = `panel.graficos.series.${serie.identificador}`
      return { ...serie, etiqueta: te(clave) ? t(clave) : serie.etiqueta }
    })
    const datos = { ...adaptacion.datos, series: seriesTraducidas }
    const filas = adaptacion.filas.map((fila) => {
      const claveSerie = `panel.graficos.series.${fila.identificador}`
      const claveEtiqueta = `panel.graficos.categorias.${fila.etiqueta}`
      const etiqueta = /^\d{4}-\d{2}-\d{2}$/.test(fila.etiqueta)
        ? formatos.formatearFecha(fila.etiqueta, 'short')
        : te(claveEtiqueta) ? t(claveEtiqueta) : fila.etiqueta
      return { ...fila, serie: te(claveSerie) ? t(claveSerie) : fila.serie, etiqueta }
    })
    return { ...base, estado: 'disponible', grafico, datos, filas, parcial }
  }))

  function obtenerGrafico(identificador) {
    return graficos.value.find((grafico) => grafico.identificador === identificador) ?? null
  }

  return { graficos, obtenerGrafico }
}
