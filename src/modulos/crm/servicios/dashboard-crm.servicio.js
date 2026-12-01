import { getActivePinia } from 'pinia'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import { validarDashboardCrm, validarFiltrosDashboardCrm } from '../contratos/dashboard-crm.contratos'
import { DEFINICION_DASHBOARD_CRM } from '../configuraciones/dashboard-crm.configuracion'
import { PERMISO_REPORTES_ESPECIALIZADOS_CRM } from '../configuraciones/reportes-crm.configuracion'
import { PERMISOS_LINEAS_NEGOCIO } from '../configuraciones/lineas-negocio.configuracion'
import { PERMISOS_SOLICITUDES_COMERCIALES } from '../configuraciones/solicitudes-comerciales.configuracion'
import { PERMISOS_COTIZACIONES } from '../configuraciones/cotizaciones-crm.configuracion'
import { PERMISOS_ASIGNACIONES_COTIZACION } from '../configuraciones/asignaciones-cotizacion.configuracion'
import { PERMISOS_COMPROMISOS_COTIZACION, PERMISO_TODOS_COMPROMISOS } from '../configuraciones/compromisos-cotizacion.configuracion'
import { PERMISOS_LLAMADAS_COTIZACION } from '../configuraciones/llamadas.configuracion'
import { SIN_LINEA_NEGOCIO } from '../configuraciones/clasificacion-comercial.configuracion'

export class DashboardCrmNoDisponible extends Error {
  constructor() {
    super('El servicio de dashboard CRM no está configurado. No se enviaron solicitudes HTTP.')
    this.name = 'DashboardCrmNoDisponible'
    this.api = { tipo: 'noDisponible', estado: null, claveMensaje: 'crm.dashboard.servicioNoDisponible' }
  }
}

export function accesoReporteDenegado() {
  return Object.assign(new Error('El alcance de consulta comercial no está autorizado.'), {
    api: { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado' },
  })
}

const permite = (permiso) => autorizarEnSesionActual({ permiso, alcanceEmpresarial: 'sucursal' })

function prepararContextoLocal(sesion) {
  const contexto = sesion?.contextoEmpresarial
  const usuario = sesion?.usuarioActual
  const habilitado = () => sesion?.modoDemostracionActivo && sesion.roles?.includes('Administrador de demostración')
    && autorizarEnSesionActual(DEFINICION_DASHBOARD_CRM.permiso)
  if (!contexto?.sucursalId || !usuario?.id || !habilitado()) throw new DashboardCrmNoDisponible()
  function permisosActuales() {
    const especializado = permite(PERMISO_REPORTES_ESPECIALIZADOS_CRM)
    const cotizaciones = permite(PERMISOS_COTIZACIONES.consultar)
    return {
      especializado,
      cotizaciones: especializado && cotizaciones,
      solicitudes: especializado && permite(PERMISOS_SOLICITUDES_COMERCIALES.consultar),
      asignaciones: especializado && cotizaciones && permite(PERMISOS_ASIGNACIONES_COTIZACION.consultar),
      lineas: permite(PERMISOS_LINEAS_NEGOCIO.consultar),
      ejecutivos: permite(PERMISOS_ASIGNACIONES_COTIZACION.ejecutivos),
      llamadas: cotizaciones && permite(PERMISOS_LLAMADAS_COTIZACION.consultar) && permite(PERMISOS_LLAMADAS_COTIZACION.consultarTodas),
      ...Object.fromEntries(Object.entries(PERMISOS_COMPROMISOS_COTIZACION).map(([recurso, { consultar }]) =>
        [recurso, cotizaciones && permite(consultar) && permite(PERMISO_TODOS_COMPROMISOS)])),
    }
  }
  const acceso = permisosActuales()
  function confirmarContextoLocal() {
    const actual = permisosActuales()
    if (!habilitado() || sesion.contextoEmpresarial !== contexto || sesion.usuarioActual !== usuario
      || Object.keys(acceso).some((clave) => acceso[clave] && !actual[clave])) throw accesoReporteDenegado()
  }
  return {
    empresaId: String(contexto.empresaId), sucursalId: String(contexto.sucursalId),
    zonaHoraria: contexto.zonaHoraria, usuarioId: String(usuario.id), acceso, confirmarContextoLocal,
  }
}

export async function consultarDashboardCrm(filtros = {}, { signal } = {}) {
  const filtrosValidados = validarFiltrosDashboardCrm(filtros)
  if (import.meta.env.DEV && !import.meta.env.PROD && import.meta.env.VITE_MODO_DEMOSTRACION === 'true') {
    const pinia = getActivePinia()
    const contexto = prepararContextoLocal(pinia ? useAlmacenSesion(pinia) : null)
    const { acceso } = contexto
    if ((filtrosValidados.asignacion && !acceso.asignaciones)
      || (filtrosValidados.vinculacion && !acceso.cotizaciones)
      || (filtrosValidados.canal && !acceso.solicitudes)
      || (filtrosValidados.lineaNegocioId && !acceso.lineas)
      || (filtrosValidados.responsable && !acceso.ejecutivos)) throw accesoReporteDenegado()
    signal?.throwIfAborted()
    const { consultarDatosDashboardDemostracion } = await import('@/desarrollo/crm/clientes-contactos.adaptador')
    const resultado = await consultarDatosDashboardDemostracion(contexto, filtrosValidados, signal)
    signal?.throwIfAborted()
    contexto.confirmarContextoLocal()
    if (filtrosValidados.responsable && !resultado.opciones.ejecutivos?.some(({ id }) => id === filtrosValidados.responsable)) throw accesoReporteDenegado()
    if (filtrosValidados.lineaNegocioId && filtrosValidados.lineaNegocioId !== SIN_LINEA_NEGOCIO
      && !resultado.opciones.lineas?.some(({ id }) => id === filtrosValidados.lineaNegocioId)) throw accesoReporteDenegado()
    return validarDashboardCrm(resultado)
  }
  throw new DashboardCrmNoDisponible()
}
