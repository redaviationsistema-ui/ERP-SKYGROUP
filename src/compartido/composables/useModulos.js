import { computed } from 'vue'
import { getActivePinia } from 'pinia'
import { useI18n } from 'vue-i18n'
import { GRUPOS_MODULOS } from '@/compartido/contratos/modulos.contratos'
import { obtenerModulos, obtenerModulosNavegables } from '@/modulos'
import { useAutorizacion } from './useAutorizacion'

export function useModulos() {
  const { t } = useI18n({ useScope: 'global' })
  const autorizacion = getActivePinia() ? useAutorizacion() : null

  const puedeVerModulo = (modulo) => {
    const requisitos = modulo.requisitosAutorizacion ?? modulo.autorizacion
    return requisitos == null || autorizacion?.puede(requisitos) === true
  }

  const traducirModulo = (modulo) => ({
    ...modulo,
    titulo: t(modulo.claveTitulo),
    tituloGrupo: t(`modulos.grupos.${modulo.grupo}`),
    tituloEstado: t(`modulos.estadosImplementacion.${modulo.estadoImplementacion}`),
  })

  const modulos = computed(() => obtenerModulos().filter(puedeVerModulo).map(traducirModulo))
  const modulosNavegables = computed(() => obtenerModulosNavegables().filter(puedeVerModulo).map(traducirModulo))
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
