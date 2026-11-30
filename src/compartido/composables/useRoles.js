import { computed } from 'vue'
import { useSesion } from './useSesion'
import { evaluarPermisos } from '@/compartido/utilidades/evaluarPermisos'

export function useRoles() {
  const sesion = useSesion()
  const rolesActuales = computed(() => sesion.estaAutenticado.value && Array.isArray(sesion.roles.value)
    ? [...sesion.roles.value] : [])
  const contexto = () => ({ estaAutenticado: sesion.estaAutenticado.value, estado: sesion.estado.value, roles: rolesActuales.value })
  const tieneRol = (rol) => evaluarPermisos({ rol }, contexto()).autorizado
  const tieneAlgunRol = (roles) => evaluarPermisos({ roles, modo: 'cualquiera' }, contexto()).autorizado
  const tieneTodosLosRoles = (roles) => evaluarPermisos({ roles, modo: 'todos' }, contexto()).autorizado
  return { rolesActuales, tieneRol, tieneAlgunRol, tieneTodosLosRoles }
}
