import { computed } from 'vue'
import { useSesion } from './useSesion'
import { evaluarPermisos } from '@/compartido/utilidades/evaluarPermisos'

export function usePermisos() {
  const sesion = useSesion()
  const permisosActuales = computed(() => sesion.estaAutenticado.value && Array.isArray(sesion.permisos.value)
    ? [...sesion.permisos.value] : [])
  const contexto = () => ({
    estaAutenticado: sesion.estaAutenticado.value,
    estado: sesion.estado.value,
    permisos: permisosActuales.value,
    roles: sesion.roles.value ?? [],
    contextoEmpresarial: sesion.contextoEmpresarial.value,
  })
  const tienePermiso = (permiso) => evaluarPermisos({ permiso }, contexto()).autorizado
  const tieneTodosLosPermisos = (permisos) => evaluarPermisos({ permisos, modo: 'todos' }, contexto()).autorizado
  const tieneAlgunPermiso = (permisos) => evaluarPermisos({ permisos, modo: 'cualquiera' }, contexto()).autorizado
  const puedeEjecutar = (requisitos) => evaluarPermisos(requisitos, contexto()).autorizado

  return { permisosActuales, tienePermiso, tieneTodosLosPermisos, tieneAlgunPermiso, puedeEjecutar, evaluar: (r) => evaluarPermisos(r, contexto()) }
}
