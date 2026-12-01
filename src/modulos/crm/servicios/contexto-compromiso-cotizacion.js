import { PERMISOS_ASIGNACIONES_COTIZACION } from '../configuraciones/asignaciones-cotizacion.configuracion'
import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import { PERMISOS_COMPROMISOS_COTIZACION, PERMISO_TODOS_COMPROMISOS } from '../configuraciones/compromisos-cotizacion.configuracion'
import { PERMISOS_COTIZACIONES, requisitosCotizacion } from '../configuraciones/cotizaciones-crm.configuracion'
import { PERMISOS_LLAMADAS_COTIZACION } from '../configuraciones/llamadas.configuracion'

const permite = (permiso) => autorizarEnSesionActual(requisitosCotizacion(permiso))
export function puedeConsultarCompromiso(recurso) {
  return permite('crm.consultar') && permite(PERMISOS_COTIZACIONES.consultar)
    && permite(PERMISOS_COMPROMISOS_COTIZACION[recurso].consultar)
}
export function puedeGestionarCompromiso(recurso) {
  return puedeConsultarCompromiso(recurso) && permite(PERMISOS_COMPROMISOS_COTIZACION[recurso].gestionar)
}
export function contextoLocalCompromiso(recurso) {
  return (sesion) => {
    const contexto = sesion.contextoEmpresarial
    const usuario = sesion.usuarioActual
    const privilegios = () => ({
      consultar: puedeConsultarCompromiso(recurso),
      vincular: puedeGestionarCompromiso(recurso),
      todas: permite(PERMISO_TODOS_COMPROMISOS),
      seguimientos: puedeConsultarCompromiso('seguimientos'),
      actividades: puedeConsultarCompromiso('actividades'),
      directorio: permite(PERMISOS_ASIGNACIONES_COTIZACION.ejecutivos),
      llamada: permite(PERMISOS_LLAMADAS_COTIZACION.consultar),
      todasLlamadas: permite(PERMISOS_LLAMADAS_COTIZACION.consultarTodas),
    })
    const acceso = privilegios()
    function confirmarContextoLocal() {
      const vigentes = privilegios()
      if (!usuario?.id || !sesion.modoDemostracionActivo || sesion.contextoEmpresarial !== contexto
        || sesion.usuarioActual !== usuario || !permite('crm.consultar')
        || !sesion.roles?.includes('Administrador de demostración')
        || Object.keys(acceso).some((clave) => acceso[clave] && !vigentes[clave])) {
        throw Object.assign(new Error('La sesión contextual de CRM cambió.'), {
          api: { estado: 403, tipo: 'autorizacion', claveMensaje: 'errores.api.accesoDenegado' },
        })
      }
    }
    confirmarContextoLocal()
    return { accesoCompromisosCotizacion: acceso, actorLlamada: { id: usuario.id, nombre: usuario.nombre }, confirmarContextoLocal }
  }
}
