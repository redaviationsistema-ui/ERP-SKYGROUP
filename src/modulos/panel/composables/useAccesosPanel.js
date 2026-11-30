import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { obtenerModuloPorId } from '@/modulos'
import { useModulos } from '@/compartido/composables/useModulos'
import { useSesion } from '@/compartido/composables/useSesion'
import { useContextoEmpresarial } from '@/compartido/composables/useContextoEmpresarial'
import { useAutorizacion } from '@/compartido/composables/useAutorizacion'
import { accesosPanel } from '../configuraciones/accesos-panel.configuracion'

export function useAccesosPanel() {
  const router = useRouter()
  const sesion = useSesion()
  const contexto = useContextoEmpresarial()
  const autorizacion = useAutorizacion()
  const registroModulos = useModulos()

  function resolverAcceso(configuracion) {
    if (configuracion.tipo !== 'modulo' || configuracion.estadoImplementacion === 'inactivo') return null
    const modulo = obtenerModuloPorId(configuracion.moduloId)
    const moduloTraducido = registroModulos.modulosNavegables.value.find(({ id }) => id === configuracion.moduloId)
    if (!modulo || !moduloTraducido || !configuracion.nombreRuta || !router.hasRoute(configuracion.nombreRuta)) return null
    if (modulo.requiereAutenticacion && !sesion.estaAutenticado.value) return null
    if (configuracion.requiereContextoEmpresarial && !contexto.existeContextoConfirmado.value) return null
    if (configuracion.requisitosAutorizacion && !autorizacion.evaluar(configuracion.requisitosAutorizacion).autorizado) return null

    const destino = router.resolve({ name: configuracion.nombreRuta })
    if (!destino.matched.length || !destino.href.startsWith('/') || destino.href.startsWith('//')) return null
    for (const ruta of destino.matched) {
      const meta = ruta.meta ?? {}
      if (meta.requiereAutenticacion === true && !sesion.estaAutenticado.value) return null
      if (meta.requiereEmpresa === true && !contexto.existeContextoConfirmado.value) return null
      if (meta.requisitosAutorizacion && !autorizacion.evaluar(meta.requisitosAutorizacion).autorizado) return null
    }
    return Object.freeze({ ...configuracion, modulo: moduloTraducido })
  }

  const accesos = computed(() => accesosPanel
    .map(resolverAcceso)
    .filter(Boolean)
    .sort((primero, segundo) => primero.orden - segundo.orden))
  const estado = computed(() => {
    if (!sesion.estaAutenticado.value) return 'noAutorizado'
    if (!contexto.existeContextoConfirmado.value) return 'noDisponible'
    return accesos.value.length ? 'disponible' : 'vacio'
  })

  function puedeNavegar(identificador) {
    const configuracion = accesosPanel.find(({ identificador: id }) => id === identificador)
    if (!configuracion) return false
    return Boolean(resolverAcceso(configuracion))
  }

  async function navegar(identificador) {
    const configuracion = accesosPanel.find(({ identificador: id }) => id === identificador)
    const acceso = configuracion ? resolverAcceso(configuracion) : null
    if (!acceso) return false
    return router.push({ name: acceso.nombreRuta })
  }

  return { accesos, estado, puedeNavegar, navegar }
}
