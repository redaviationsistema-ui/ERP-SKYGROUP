import { computed } from 'vue'
import { getActivePinia } from 'pinia'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { useSesion } from './useSesion'
import { usePermisos } from './usePermisos'
import { useRoles } from './useRoles'
import { evaluarPermisos } from '@/compartido/utilidades/evaluarPermisos'

export function useAutorizacion() {
  const sesion = useSesion()
  const permisos = usePermisos()
  const roles = useRoles()
  const evaluar = (requisitos) => evaluarPermisos(requisitos, {
    estaAutenticado: sesion.estaAutenticado.value,
    estado: sesion.estado.value,
    permisos: permisos.permisosActuales.value,
    roles: roles.rolesActuales.value,
    contextoEmpresarial: sesion.contextoEmpresarial.value,
  })
  const puede = (requisitos) => evaluar(requisitos).autorizado
  const estado = computed(() => sesion.estaAutenticado.value ? 'autorizado'
    : sesion.estado.value === 'noVerificable' ? 'noVerificable' : 'denegado')
  return { estado, permisosActuales: permisos.permisosActuales, rolesActuales: roles.rolesActuales, puede, evaluar, tienePermiso: permisos.tienePermiso, tieneRol: roles.tieneRol }
}

/** Revalida sincrónicamente una acción al ejecutarse, no solo al renderizarla. */
export function autorizarEnSesionActual(requisitos) {
  if (requisitos === undefined || requisitos === null) return true
  const pinia = getActivePinia()
  if (!pinia) return false
  const sesion = useAlmacenSesion(pinia)
  return evaluarPermisos(requisitos, {
    estaAutenticado: sesion.estaAutenticado,
    estado: sesion.estado,
    permisos: sesion.permisos ?? [],
    roles: sesion.roles ?? [],
    contextoEmpresarial: sesion.contextoEmpresarial,
  }).autorizado
}
