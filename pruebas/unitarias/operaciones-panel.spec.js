// @vitest-environment jsdom
import { defineComponent, ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it } from 'vitest'
import { setActivePinia } from 'pinia'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { montarComponente } from '../utilidades/montarComponente'
import {
  validarActividadReciente,
  validarAlertaEmpresarial,
  validarTareaPendiente,
} from '@/modulos/panel/contratos/operaciones-panel.contratos'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { useOperacionesPanel } from '@/modulos/panel/composables/useOperacionesPanel'

const contexto = { empresaId: 'empresa-prueba', sucursalId: 'sucursal-prueba' }
const actividad = (opciones = {}) => ({
  identificador: 'actividad-1', tipo: 'actualizacion', modulo: 'inventario', titulo: 'Existencia actualizada',
  fechaHora: '2026-11-28T10:00:00-06:00', contexto, ...opciones,
})
const tarea = (opciones = {}) => ({ identificador: 'tarea-1', titulo: 'Revisar compra', modulo: 'compras', fechaVencimiento: '2026-02-28', ...opciones })
const alerta = (opciones = {}) => ({
  identificador: 'alerta-1', tipo: 'operativa', severidad: 'advertencia', titulo: 'Revisar operación', modulo: 'compras',
  fechaGeneracion: '2026-11-28T10:00:00-06:00', estado: 'activa', ...opciones,
})

async function montarOperaciones(respuesta, { permisos = [] } = {}) {
  const pinia = crearPiniaPrueba()
  setActivePinia(pinia)
  useAlmacenSesion(pinia).$patch({
    usuario: { id: 'usuario-prueba', permisos, roles: [] },
    sesion: { autenticada: true, contextoEmpresarial: contexto },
    estado: 'autenticada',
  })
  let resultado
  const fuente = {
    respuestaPanel: ref(respuesta), estado: ref('exitoso'), cargando: ref(false), error: ref(null),
    contextoConsultado: ref(contexto), operacionesDenegadas: ref([]),
  }
  const enrutador = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/registro', name: 'registro-prueba', component: { template: '<div />' }, meta: { requisitosAutorizacion: { permiso: 'registro.consultar' } } }],
  })
  await enrutador.push('/registro')
  await enrutador.isReady()
  const componente = defineComponent({ setup() { resultado = useOperacionesPanel({ fuente }); return () => null } })
  await montarComponente(componente, { pinia, enrutador })
  return { resultado, pinia }
}

describe('operaciones del panel', () => {
  it('valida registros, severidad y fechas calendario, y rechaza destinos externos', () => {
    expect(validarActividadReciente(actividad()).success).toBe(true)
    expect(validarActividadReciente(actividad({ destinoInterno: 'https://example.com' })).success).toBe(false)
    expect(validarActividadReciente(actividad({ fechaHora: 'ayer' })).success).toBe(false)
    expect(validarTareaPendiente(tarea()).success).toBe(true)
    expect(validarTareaPendiente(tarea({ fechaVencimiento: '2026-02-30' })).success).toBe(false)
    expect(validarAlertaEmpresarial(alerta()).success).toBe(true)
    expect(validarAlertaEmpresarial(alerta({ severidad: 'urgente' })).success).toBe(false)
  })

  it('conserva registros válidos, marca respuestas parciales, ordena actividades y aísla contexto', async () => {
    const { resultado } = await montarOperaciones({
      actividades: [actividad({ identificador: 'antigua', fechaHora: '2026-11-27T10:00:00-06:00' }), null, actividad({ identificador: 'nueva', fechaHora: '2026-11-28T12:00:00-06:00' }), actividad({ identificador: 'otra-empresa', contexto: { empresaId: 'otra', sucursalId: 'sucursal-prueba' } })],
      tareas: [tarea()], alertas: [alerta()], erroresPorSeccion: { actividades: { disponibilidad: 'invalido' } },
    })
    expect(resultado.obtenerOperacion('operacion-actividad-reciente')).toMatchObject({ estado: 'disponible', parcial: true })
    expect(resultado.obtenerOperacion('operacion-actividad-reciente').elementos.map(({ identificador }) => identificador)).toEqual(['nueva', 'antigua'])
    expect(resultado.obtenerOperacion('operacion-tareas')).toMatchObject({ estado: 'disponible', elementos: [{ identificador: 'tarea-1' }] })
  })

  it('distingue colección vacía de sección ausente y filtra destinos sin autorización', async () => {
    const { resultado } = await montarOperaciones({
      actividades: [actividad({ destinoInterno: 'registro-prueba' })], tareas: [],
    })
    expect(resultado.obtenerOperacion('operacion-actividad-reciente').elementos[0].destinoInternoAutorizado).toBeNull()
    expect(resultado.obtenerOperacion('operacion-tareas').estado).toBe('vacio')
    expect(resultado.obtenerOperacion('operacion-alertas').estado).toBe('noDisponible')
  })
})
