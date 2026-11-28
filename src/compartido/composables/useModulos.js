import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { GRUPOS_MODULOS } from '@/compartido/contratos/modulos.contratos'
import { obtenerModulos, obtenerModulosNavegables } from '@/modulos'

export function useModulos() {
  const { t } = useI18n({ useScope: 'global' })

  const traducirModulo = (modulo) => ({
    ...modulo,
    titulo: t(modulo.claveTitulo),
    tituloGrupo: t(`modulos.grupos.${modulo.grupo}`),
    tituloEstado: t(`modulos.estadosImplementacion.${modulo.estadoImplementacion}`),
  })

  const modulos = computed(() => obtenerModulos().map(traducirModulo))
  const modulosNavegables = computed(() => obtenerModulosNavegables().map(traducirModulo))
  const grupos = computed(() => GRUPOS_MODULOS.map((id) => ({
    id,
    titulo: t(`modulos.grupos.${id}`),
  })))

  return {
    modulos,
    modulosNavegables,
    grupos,
  }
}
