<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePreferencias } from '@/compartido/composables/usePreferencias'
import { IDIOMAS_DISPONIBLES } from '@/compartido/contratos/preferencias.contratos'

defineProps({
  mostrarEtiqueta: { type: Boolean, default: true },
  deshabilitado: { type: Boolean, default: false },
})

const { t } = useI18n()
const { idioma, cambiarIdioma } = usePreferencias()

const nombresIdiomas = Object.freeze({
  'es-MX': 'Español',
  'en-US': 'English',
})

const idiomas = computed(() => IDIOMAS_DISPONIBLES.map((codigo) => ({
  codigo,
  nombre: nombresIdiomas[codigo] ?? codigo,
})))

const idiomaSeleccionado = computed({
  get: () => idioma.value,
  set: (codigo) => cambiarIdioma(codigo),
})
</script>

<template>
  <label class="selector-idioma">
    <span v-if="mostrarEtiqueta" class="selector-idioma__etiqueta">
      {{ t('preferencias.idioma') }}
    </span>
    <select
      v-model="idiomaSeleccionado"
      :disabled="deshabilitado"
      :aria-label="t('preferencias.idioma')"
      class="selector-idioma__control"
    >
      <option v-for="opcion in idiomas" :key="opcion.codigo" :value="opcion.codigo">
        {{ opcion.nombre }}
      </option>
    </select>
  </label>
</template>

<style scoped>
.selector-idioma { display: inline-flex; flex-direction: column; gap: 0.375rem; }
.selector-idioma__etiqueta { font-size: 0.8125rem; font-weight: 500; }
.selector-idioma__control { min-height: 2.125rem; padding: 0.375rem 0.625rem; border: 1px solid currentColor; border-radius: 0.375rem; font: inherit; color: inherit; background: transparent; }
.selector-idioma__control:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.selector-idioma__control:disabled { opacity: 0.6; cursor: not-allowed; }
</style>
