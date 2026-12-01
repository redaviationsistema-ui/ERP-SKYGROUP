import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAutorizacion } from '@/compartido/composables/useAutorizacion'
import { GRUPOS_INVENTARIO, SECCIONES_INVENTARIO } from '../configuraciones/inventario.configuracion'

export function useNavegacionInventario() {
  const router = useRouter()
  const { t } = useI18n()
  const { puede } = useAutorizacion()

  const secciones = computed(() => SECCIONES_INVENTARIO.flatMap((seccion) => {
    if (!router.hasRoute(seccion.nombreRuta)) return []
    const destino = router.resolve({ name: seccion.nombreRuta })
    if (!destino.matched.every(({ meta }) => puede(meta.requisitosAutorizacion))) return []
    return [{ ...seccion, ruta: destino.path, titulo: t(seccion.claveTitulo) }]
  }))

  const grupos = computed(() => GRUPOS_INVENTARIO.map((id) => ({
    id,
    titulo: t(`inventario.grupos.${id}`),
    secciones: secciones.value.filter(({ grupo }) => grupo === id),
  })).filter((grupo) => grupo.secciones.length))

  return { grupos, secciones }
}
