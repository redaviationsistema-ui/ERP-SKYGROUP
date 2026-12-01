import { computed } from 'vue'
import { useSesion } from '@/compartido/composables/useSesion'

export const autorizacionEscrituraDemostracionCrm = import.meta.env.DEV && !import.meta.env.PROD
  ? Object.freeze({ roles: ['Administrador de demostración'], alcanceEmpresarial: 'empresa' }) : null

export function useEstadoCrm() {
  const sesion = useSesion()
  const demostracion = computed(() => import.meta.env.DEV && !import.meta.env.PROD
    && import.meta.env.VITE_MODO_DEMOSTRACION === 'true' && sesion.modoDemostracionActivo.value
    && sesion.roles.value?.includes('Administrador de demostración'))
  return { sesion, demostracion }
}
