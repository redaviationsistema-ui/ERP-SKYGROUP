// @vitest-environment jsdom
import { defineComponent, ref } from 'vue'
import { setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, describe, expect, it } from 'vitest'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { montarComponente } from '../utilidades/montarComponente'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { resumenesModulosPanel } from '@/modulos/panel/configuraciones/resumenes-panel.configuracion'
import { ResumenModuloSchema } from '@/modulos/panel/contratos/resumenes-panel.contratos'
import { useResumenesPanel } from '@/modulos/panel/composables/useResumenesPanel'

const periodo = { fechaInicial: '2026-11-01', fechaFinal: '2026-11-28', zonaHoraria: 'America/Mexico_City' }
const contexto = { empresaId: 'empresa-resumen', sucursalId: 'sucursal-resumen' }
const indicador = (identificador, valor, opciones = {}) => ({
  identificador, valor, tipo: identificador === 'indicador-ventas' ? 'monetario' : 'cantidad',
  ...(identificador === 'indicador-ventas' ? { moneda: 'MXN' } : { unidad: 'personas' }),
  periodo, disponibilidad: 'disponible', metadatos: contexto, ...opciones,
})

let pinia
let router

async function montarResumenes({ indicadores = [], resumenes, erroresPorSeccion, permisos = [] } = {}) {
  pinia = crearPiniaPrueba()
  setActivePinia(pinia)
  useAlmacenSesion(pinia).$patch({
    usuario: { id: 'usuario-resumen', permisos, roles: [] },
    sesion: { autenticada: true, contextoEmpresarial: contexto },
    estado: 'autenticada',
  })
  router = createRouter({
    history: createMemoryHistory(),
    routes: resumenesModulosPanel.map(({ modulo }) => ({ path: modulo.rutaBase, name: modulo.id, component: { template: '<div />' }, meta: { requiereAutenticacion: true, requiereEmpresa: true } })),
  })
  await router.push('/ventas')
  await router.isReady()
  const indice = Object.fromEntries(indicadores.map((dato) => [dato.identificador, dato]))
  const fuente = {
    respuestaPanel: ref({ indicadores, resumenes, erroresPorSeccion }),
    estado: ref('exitoso'), cargando: ref(false), error: ref(null),
    obtenerIndicador: (identificador) => indice[identificador] ?? null,
    contextoConsultado: ref(contexto), periodoConsultado: ref(periodo), actualizadoEn: ref('2026-11-28T15:00:00-06:00'),
    resumenesDenegados: ref([]),
  }
  let resultado
  const consumidor = defineComponent({ setup() { resultado = useResumenesPanel({ fuente }); return () => null } })
  await montarComponente(consumidor, { pinia, enrutador: router, internacionalizacion: crearI18nPrueba() })
  return () => resultado
}

afterEach(() => {
  setActivePinia(undefined)
  pinia = null
  router = null
})

describe('resúmenes empresariales del panel', () => {
  it('valida contratos con moneda, periodo, contexto y requisitos de autorización', () => {
    const contrato = {
      identificador: 'ventas',
      indicadores: [indicador('indicador-ventas', '0.00')],
      disponibilidad: 'disponible', periodo, actualizadoEn: '2026-11-28T15:00:00-06:00',
      contexto, requisitosAutorizacion: { permiso: 'ventas.consultar' },
    }
    expect(ResumenModuloSchema.safeParse(contrato).success).toBe(true)
    expect(ResumenModuloSchema.safeParse({ ...contrato, disponibilidad: 'cero' }).success).toBe(false)
    expect(ResumenModuloSchema.safeParse({ ...contrato, actualizadoEn: 'ayer' }).success).toBe(false)
  })

  it('reutiliza indicadores ya consultados, conserva cero y no reemplaza un valor con datos duplicados', async () => {
    const obtener = await montarResumenes({
      permisos: ['crm.consultar'],
      indicadores: [indicador('indicador-ventas', '120000.00'), indicador('indicador-clientes', '0')],
      resumenes: [{
        identificador: 'ventas', indicadores: [indicador('indicador-ventas', '999999.00')],
        disponibilidad: 'disponible', periodo, actualizadoEn: '2026-11-28T15:00:00-06:00', contexto,
      }],
    })
    const ventas = obtener().resumenes.value.find(({ identificador }) => identificador === 'ventas')
    const crm = obtener().resumenes.value.find(({ identificador }) => identificador === 'crm')
    expect(ventas.estado).toBe('disponible')
    expect(ventas.indicadores[0].valor).toBe('120000.00')
    expect(crm.estado).toBe('disponible')
    expect(crm.indicadores[0].valor).toBe('0')
    expect(obtener().estado.value).toBe('disponible')
  })

  it('aísla resumen incompatible y contexto o periodo distintos sin afectar otros módulos', async () => {
    const obtener = await montarResumenes({
      permisos: ['crm.consultar'],
      indicadores: [indicador('indicador-clientes', '42')],
      resumenes: [
        { identificador: 'ventas', indicadores: 'formato incompatible' },
        { identificador: 'crm', indicadores: [], contexto: { empresaId: 'otra-empresa', sucursalId: contexto.sucursalId } },
      ],
    })
    const porId = Object.fromEntries(obtener().resumenes.value.map((resumen) => [resumen.identificador, resumen]))
    expect(porId.ventas.estado).toBe('error')
    expect(porId.crm.estado).toBe('error')
    expect(porId.crm.indicadores).toEqual([])
    expect(obtener().estado.value).toBe('error')
  })

  it('diferencia los datos ausentes de valores cero y filtra resúmenes no registrados', async () => {
    const obtener = await montarResumenes({
      indicadores: [indicador('indicador-compras', null, { disponibilidad: 'noDisponible' })],
      resumenes: [{ identificador: 'modulo-no-registrado', indicadores: [indicador('indicador-ventas', '50')] }],
    })
    const compras = obtener().resumenes.value.find(({ identificador }) => identificador === 'compras')
    expect(compras.estado).toBe('noDisponible')
    expect(compras.indicadores[0].valor).toBeNull()
    expect(obtener().resumenes.value.some(({ identificador }) => identificador === 'modulo-no-registrado')).toBe(false)
  })
})
