// @vitest-environment jsdom
import { defineComponent, ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { montarComponente } from '../utilidades/montarComponente'
import { validarGraficoPanel, validarSerieGrafico } from '@/modulos/panel/contratos/graficos.contratos'
import { graficosPanel } from '@/modulos/panel/configuraciones/graficos.configuracion'
import { useGraficosPanel } from '@/modulos/panel/composables/useGraficosPanel'
import { adaptarDatosGrafico } from '@/modulos/panel/utilidades/adaptarDatosGrafico'

const serieBase = (opciones = {}) => ({
  graficoId: 'grafico-resumen-ventas',
  identificador: 'ventas-periodo-actual',
  nombre: 'Ventas',
  tipoDato: 'monetario',
  moneda: 'MXN',
  disponibilidad: 'disponible',
  granularidad: 'semana',
  puntos: [{ etiqueta: 'Semana 1', valor: '0.00' }, { etiqueta: 'Semana 2', valor: '125.35' }],
  ...opciones,
})

const graficoBase = (series, opciones = {}) => ({
  identificador: 'grafico-resumen-ventas',
  tipo: 'linea',
  series,
  disponibilidad: 'disponible',
  ...opciones,
})

describe('contratos y adaptación de gráficos', () => {
  it('acepta cero, rechaza datos ausentes o no finitos y exige etiqueta por punto', () => {
    expect(validarSerieGrafico(serieBase()).success).toBe(true)
    expect(validarSerieGrafico(serieBase({ puntos: [{ etiqueta: 'Semana 1', valor: null }] })).success).toBe(false)
    expect(validarSerieGrafico(serieBase({ puntos: [{ etiqueta: 'Semana 1', valor: Number.POSITIVE_INFINITY }] })).success).toBe(false)
    expect(validarSerieGrafico(serieBase({ puntos: [{ valor: '3' }] })).success).toBe(false)
    expect(validarSerieGrafico(serieBase({ puntos: [{ etiqueta: 'Semana 1', valor: '1' }, { etiqueta: 'Semana 1', valor: '2' }] })).success).toBe(false)
  })

  it('requiere moneda en series monetarias y valida el tipo del gráfico', () => {
    expect(validarSerieGrafico(serieBase({ moneda: null })).success).toBe(false)
    expect(validarGraficoPanel(graficoBase([serieBase()], { tipo: 'columnas' })).success).toBe(false)
  })

  it('declara exactamente los tres widgets de gráficos existentes sin crear permisos', () => {
    expect(graficosPanel.map(({ identificador }) => identificador)).toEqual([
      'grafico-resumen-ventas', 'grafico-ingresos-egresos', 'grafico-actividad-comercial',
    ])
    expect(graficosPanel.every(({ requisitosAutorizacion }) => requisitosAutorizacion === null)).toBe(true)
  })

  it('adapta series alineadas sin alterar las cadenas originales y preserva el cero', () => {
    const comparativa = serieBase({
      identificador: 'ventas-periodo-comparativo',
      nombre: 'Ventas comparativas',
      puntos: [{ etiqueta: 'Semana 1', valor: '0.00' }, { etiqueta: 'Semana 2', valor: '100.10' }],
    })
    const origen = graficoBase([serieBase(), comparativa])
    const resultado = adaptarDatosGrafico(origen)
    expect(resultado.estado).toBe('disponible')
    expect(resultado.datos.series[0].valores).toEqual([0, 125.35])
    expect(resultado.datos.series[0].valoresOriginales).toEqual(['0.00', '125.35'])
    expect(origen.series[0].puntos[0].valor).toBe('0.00')
  })

  it('no compara monedas distintas en un mismo eje monetario', () => {
    const resultado = adaptarDatosGrafico(graficoBase([
      serieBase(),
      serieBase({ identificador: 'ventas-comparativo', moneda: 'USD' }),
    ]))
    expect(resultado).toMatchObject({ estado: 'noDisponible', motivo: 'monedasIncompatibles' })
  })

  it('rechaza distribuciones negativas y vacías, y acepta cantidades cero si el total tiene datos', () => {
    const serieDistribucion = (puntos) => serieBase({
      graficoId: 'grafico-actividad-comercial', identificador: 'actividad-comercial', nombre: 'Actividad',
      tipoDato: 'cantidad', moneda: undefined, puntos,
    })
    const configurar = (serie) => adaptarDatosGrafico({ identificador: 'grafico-actividad-comercial', tipo: 'dona', disponibilidad: 'disponible', series: [serie] })
    expect(configurar(serieDistribucion([{ etiqueta: 'prospectos', valor: '0' }, { etiqueta: 'ganadas', valor: '2' }])).estado).toBe('disponible')
    expect(configurar(serieDistribucion([{ etiqueta: 'prospectos', valor: '0' }])).estado).toBe('vacio')
    expect(configurar(serieDistribucion([{ etiqueta: 'prospectos', valor: '-1' }])).estado).toBe('invalido')
  })

  it('mantiene válidos los datos gráficos de otras secciones aunque una serie esté mal formada', () => {
    const respuesta = { indicadores: [], series: [null, serieBase()] }
    expect(respuesta.series[1].identificador).toBe('ventas-periodo-actual')
    expect(validarSerieGrafico(respuesta.series[1]).success).toBe(true)
    expect(validarSerieGrafico(respuesta.series[0]).success).toBe(false)
  })

  it('conserva las series válidas ante respuestas parciales y representa autorización denegada', async () => {
    const fuente = {
      respuestaPanel: ref({ series: [null, serieBase()] }),
      estado: ref('exitoso'),
      cargando: ref(false),
      error: ref(null),
      graficosDenegados: ref(['grafico-ingresos-egresos']),
    }
    let resultado
    const componente = defineComponent({
      setup() {
        resultado = useGraficosPanel({ fuente })
        return () => null
      },
    })
    await montarComponente(componente, { pinia: crearPiniaPrueba(), internacionalizacion: crearI18nPrueba() })

    expect(resultado.obtenerGrafico('grafico-resumen-ventas')).toMatchObject({ estado: 'disponible', parcial: true })
    expect(resultado.obtenerGrafico('grafico-resumen-ventas').datos.series).toHaveLength(1)
    expect(resultado.obtenerGrafico('grafico-ingresos-egresos').estado).toBe('noAutorizado')
  })
})
