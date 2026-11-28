<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import PaletaComandos from '@/compartido/componentes/navegacion/PaletaComandos.vue'

const emitir = defineEmits(['navegar'])
const { t } = useI18n()
const abierta = ref(false)
const usaMeta = /Mac|iPhone|iPad/i.test(navigator.userAgentData?.platform || navigator.platform)

function abrir(evento) {
  evento.currentTarget.focus()
  abierta.value = true
}

function atajo(evento) {
  if (evento.defaultPrevented || evento.repeat || evento.isComposing || evento.altKey || evento.shiftKey || evento.key.toLowerCase() !== 'k') return
  if (usaMeta ? !evento.metaKey || evento.ctrlKey : !evento.ctrlKey || evento.metaKey) return
  if (abierta.value || document.querySelector('[role="dialog"], [aria-busy="true"]:focus-within')) return
  evento.preventDefault()
  abierta.value = true
}

onMounted(() => window.addEventListener('keydown', atajo))
onUnmounted(() => window.removeEventListener('keydown', atajo))
</script>

<template>
  <BotonBase
    icono="buscar"
    apariencia="contorno"
    variante="secundario"
    :aria-label="t('navegacion.buscarModulo')"
    :aria-keyshortcuts="usaMeta ? 'Meta+K' : 'Control+K'"
    aria-haspopup="dialog"
    :aria-expanded="abierta"
    class="busqueda-global"
    @click="abrir"
  >
    <span class="busqueda-global__texto">{{ t('navegacion.buscarModulo') }}</span>
    <kbd class="busqueda-global__texto" aria-hidden="true">{{ usaMeta ? '⌘ K' : 'Ctrl K' }}</kbd>
  </BotonBase>
  <PaletaComandos v-model="abierta" @navegar="emitir('navegar')" />
</template>

<style scoped>
.busqueda-global { min-width: 0; }
kbd { color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); margin-inline-start: var(--erp-espacio-2); }
@media (max-width: 960px) {
  .busqueda-global__texto { display: none; }
  .busqueda-global { width: var(--erp-altura-boton); padding-inline: 0; justify-content: center; gap: 0; }
}
@media (max-width: 960px) and (pointer: coarse) { .busqueda-global { width: max(44px, var(--erp-altura-boton)); } }
</style>
