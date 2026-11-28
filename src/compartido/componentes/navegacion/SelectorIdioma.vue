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
.selector-idioma { display: inline-flex; flex-direction: column; gap: var(--erp-espacio-1); }
.selector-idioma__etiqueta { font-size: var(--erp-texto-sm); font-weight: 500; }
.selector-idioma__control { min-height: var(--erp-altura-campo); max-width: 100%; padding: var(--erp-espacio-1) var(--erp-espacio-2); border: var(--erp-borde-grosor) solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); font: inherit; color: inherit; background: var(--erp-color-superficie); }
.selector-idioma__control:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.selector-idioma__control:disabled { opacity: 0.6; cursor: not-allowed; }
@media (pointer: coarse) { .selector-idioma__control { min-height: max(44px, var(--erp-altura-campo)); } }
</style>
