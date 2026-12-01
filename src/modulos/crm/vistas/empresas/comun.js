import { computed } from 'vue'
import { useSesion } from '@/compartido/composables/useSesion'
import { servicioEmpresas } from '../../servicios'

export const autorizacionEscrituraDemostracion = import.meta.env.DEV && !import.meta.env.PROD
  ? Object.freeze({ roles: ['Administrador de demostración'], alcanceEmpresarial: 'empresa' }) : null
export function useEstadoEmpresas() {
  const sesion = useSesion()
  const demostracion = computed(() => import.meta.env.DEV && !import.meta.env.PROD
    && import.meta.env.VITE_MODO_DEMOSTRACION === 'true' && sesion.modoDemostracionActivo.value
    && sesion.roles.value?.includes('Administrador de demostración'))
  const disponible = computed(() => demostracion.value || servicioEmpresas.disponible)
  return { sesion, demostracion, disponible }
}

export function registrarDevolver(router) {
  return (origen) => { void router.push({ name: 'crm-empresas', query: origen === 'regresar' ? router.currentRoute.value.query : undefined }) }
}
