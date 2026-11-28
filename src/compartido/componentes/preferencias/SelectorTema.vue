<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import { usePreferencias } from '@/compartido/composables/usePreferencias'
import { TEMAS_DISPONIBLES } from '@/compartido/contratos/preferencias.contratos'

defineProps({ compacto: Boolean })

const { t } = useI18n()
const { tema, cambiarTema } = usePreferencias()
const seleccionado = computed({ get: () => tema.value, set: cambiarTema })
</script>

<template>
  <label class="selector-tema" :class="{ 'selector-tema--compacto': compacto }">
    <span v-if="!compacto" class="selector-tema__etiqueta">{{ t('preferencias.tema') }}</span>
    <span class="selector-tema__control">
      <IconoBase :nombre="'temas.' + seleccionado" :tamano="18" class="selector-tema__icono" />
      <select
        v-model="seleccionado"
        :aria-label="t('preferencias.tema')"
        :title="compacto ? t('preferencias.tema') + ' · ' + t('preferencias.' + seleccionado) : undefined"
      >
        <option v-for="opcion in TEMAS_DISPONIBLES" :key="opcion" :value="opcion">{{ t('preferencias.' + opcion) }}</option>
      </select>
    </span>
  </label>
</template>

<style scoped>
.selector-tema { display: grid; gap: var(--erp-espacio-1); min-width: 0; }
.selector-tema__etiqueta { font-size: var(--erp-texto-sm); font-weight: 500; }
.selector-tema__control { position: relative; display: grid; align-items: center; min-height: var(--erp-altura-campo); border-radius: var(--erp-radio-md); }
.selector-tema__control select {
  width: 100%;
  min-height: inherit;
  border: var(--erp-borde-grosor) solid var(--erp-color-borde-control);
  border-radius: inherit;
  padding: var(--erp-espacio-1) var(--erp-espacio-2);
  padding-inline-start: calc(18px + 2 * var(--erp-espacio-2));
  background: var(--erp-color-superficie);
  color: var(--erp-color-texto);
  font: inherit;
}
.selector-tema__icono { position: absolute; inset-inline-start: var(--erp-espacio-2); pointer-events: none; }
.selector-tema__control:has(select:focus-visible) { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
.selector-tema__control select:focus-visible { outline: none; }
.selector-tema--compacto .selector-tema__control { width: var(--erp-altura-boton); justify-items: center; }
.selector-tema--compacto .selector-tema__control:hover { background: var(--erp-color-superficie-secundaria); }
.selector-tema--compacto .selector-tema__icono { position: static; }
.selector-tema--compacto select { position: absolute; inset: 0; padding: 0; opacity: 0; cursor: pointer; }
@media (pointer: coarse) {
  .selector-tema__control { min-height: max(44px, var(--erp-altura-campo)); }
  .selector-tema--compacto .selector-tema__control { width: max(44px, var(--erp-altura-boton)); }
}
</style>
