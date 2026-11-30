import { getActivePinia } from 'pinia'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import { validarDashboardCrm, validarFiltrosDashboardCrm } from '../contratos/dashboard-crm.contratos'
import { DEFINICION_DASHBOARD_CRM } from '../configuraciones/dashboard-crm.configuracion'

const cargarDatosDemostracion = import.meta.env.DEV && !import.meta.env.PROD
  && import.meta.env.VITE_MODO_DEMOSTRACION === 'true'
  ? () => import('@/desarrollo/crm/clientes-contactos.adaptador') : null

export class DashboardCrmNoDisponible extends Error {
  constructor() {
    super('El servicio de dashboard CRM no está configurado. No se enviaron solicitudes HTTP.')
    this.name = 'DashboardCrmNoDisponible'
    this.api = { tipo: 'noDisponible', estado: null, claveMensaje: 'crm.dashboard.servicioNoDisponible' }
  }
}

function sesionDemostracionValida() {
  if (!import.meta.env.DEV || import.meta.env.PROD || import.meta.env.VITE_MODO_DEMOSTRACION !== 'true') return null
  const pinia = getActivePinia()
  if (!pinia) return null
  const sesion = useAlmacenSesion(pinia)
  if (!sesion.modoDemostracionActivo || !sesion.contextoEmpresarial?.empresaId
    || !sesion.roles?.includes('Administrador de demostración')
    || !autorizarEnSesionActual(DEFINICION_DASHBOARD_CRM.permiso)) return null
  return {
    empresaId: String(sesion.contextoEmpresarial.empresaId),
    sucursalId: sesion.contextoEmpresarial.sucursalId == null ? null : String(sesion.contextoEmpresarial.sucursalId),
    zonaHoraria: sesion.contextoEmpresarial.zonaHoraria ?? null,
    usuarioId: String(sesion.usuarioActual.id),
  }
}

export async function consultarDashboardCrm(filtros = {}, { signal } = {}) {
  const filtrosValidados = validarFiltrosDashboardCrm(filtros)
  const contexto = sesionDemostracionValida()
  if (!contexto || !cargarDatosDemostracion) throw new DashboardCrmNoDisponible()
  if (signal?.aborted) { const error = new Error('Consulta cancelada.'); error.name = 'AbortError'; throw error }
  const { consultarDatosDashboardDemostracion } = await cargarDatosDemostracion()
  if (signal?.aborted) { const error = new Error('Consulta cancelada.'); error.name = 'AbortError'; throw error }
  const resultado = await consultarDatosDashboardDemostracion(contexto, filtrosValidados)
  if (signal?.aborted) { const error = new Error('Consulta cancelada.'); error.name = 'AbortError'; throw error }
  return validarDashboardCrm(resultado)
}
