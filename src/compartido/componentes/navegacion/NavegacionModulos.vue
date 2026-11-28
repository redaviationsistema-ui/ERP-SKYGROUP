<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import GrupoMenu from '@/layouts/componentes/menu/GrupoMenu.vue'
import { useModulos } from '@/compartido/composables/useModulos'

defineProps({ compacta: Boolean })
const emitir = defineEmits(['navegar'])
const ruta = useRoute()
const { t } = useI18n({ useScope: 'global' })
const { grupos, modulosNavegables } = useModulos()

const gruposNavegables = computed(() => grupos.value
  .map((grupo) => ({
    ...grupo,
    modulos: modulosNavegables.value.filter((modulo) => modulo.grupo === grupo.id),
  }))
  .filter((grupo) => grupo.modulos.length > 0))

function grupoActivo(grupo) {
  return grupo.modulos.some(({ id }) => ruta.matched.some(({ meta }) => meta.moduloId === id))
}
</script>

<template>
  <nav data-testid="navegacion-modulos" :aria-label="t('navegacion.modulosEmpresariales')" class="navegacion-modulos">
    <GrupoMenu
      v-for="grupo in gruposNavegables"
      :key="grupo.id"
      :grupo="grupo"
      :compacta="compacta"
      :activo="grupoActivo(grupo)"
      @navegar="emitir('navegar')"
    />
  </nav>
</template>

<style scoped>
.navegacion-modulos { display: grid; gap: var(--erp-separacion-elementos); min-width: 0; }
</style>
