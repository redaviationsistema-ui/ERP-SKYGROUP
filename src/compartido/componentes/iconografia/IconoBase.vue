<script setup>
import { computed, watch } from 'vue'
import { obtenerIcono } from '@/compartido/constantes/iconos'

const props = defineProps({
  nombre: {
    type: String,
    required: true,
  },
  tamano: {
    type: Number,
    default: 20,
    validator: (valor) => Number.isFinite(valor) && valor > 0,
  },
  grosor: {
    type: Number,
    default: 1.75,
    validator: (valor) => Number.isFinite(valor) && valor > 0,
  },
  decorativo: {
    type: Boolean,
    default: true,
  },
  etiqueta: {
    type: String,
    default: '',
    validator: (valor) => typeof valor === 'string',
  },
})

const componente = computed(() => obtenerIcono(props.nombre))
const etiquetaAccesible = computed(() => props.etiqueta.trim())
const etiquetaInformativaValida = computed(() => props.decorativo || Boolean(etiquetaAccesible.value))

watch(etiquetaInformativaValida, (valida) => {
  if (!valida) {
    console.warn('[IconoBase] Los iconos informativos requieren una etiqueta accesible no vacía.')
  }
}, { immediate: true })
</script>

<template>
  <component
    :is="componente"
    v-if="etiquetaInformativaValida"
    :size="tamano"
    :stroke-width="grosor"
    :aria-hidden="decorativo ? 'true' : undefined"
    :aria-label="decorativo ? undefined : etiquetaAccesible"
    :role="decorativo ? undefined : 'img'"
    focusable="false"
    class="icono-base"
  />
</template>

<style scoped>
.icono-base {
  display: inline-block;
  flex-shrink: 0;
  vertical-align: middle;
}
</style>
