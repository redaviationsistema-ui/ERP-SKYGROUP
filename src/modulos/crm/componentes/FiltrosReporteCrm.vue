<script setup>
import { computed, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import SelectorPeriodo from '@/modulos/panel/componentes/filtros/SelectorPeriodo.vue'

const propiedades = defineProps({
  modelo: { type: Object, required: true },
  deshabilitado: { type: Boolean, default: false },
  responsableDeshabilitado: { type: Boolean, default: true },
  compacto: { type: Boolean, default: false },
  abierto: { type: Boolean, default: false },
})
const emitir = defineEmits(['actualizar:modelo', 'aplicar', 'alternar', 'actualizar'])
const { t } = useI18n({ useScope: 'global' })
const identificadorAvanzados = `filtros-crm-${useId()}`
const periodoPersonalizado = computed(() => propiedades.modelo.periodoId === 'personalizado')
function cambiar(campo, valor) { emitir('actualizar:modelo', { [campo]: valor || null }) }
</script>

<template>
  <form
    class="filtros-reporte-crm"
    :class="{ 'filtros-reporte-crm--compacto': compacto }"
    data-testid="filtros-reporte-crm"
    @submit.prevent="!deshabilitado && emitir('aplicar')"
  >
    <div class="filtros-reporte-crm__principal">
      <SelectorPeriodo
        :model-value="modelo.periodoId || 'anio-actual'"
        :deshabilitado="deshabilitado"
        @update:model-value="cambiar('periodoId', $event)"
      />
      <template v-if="periodoPersonalizado">
        <label><span>{{ t('crm.reportes.filtros.fechaInicial') }}</span><input type="date" :value="modelo.fechaInicial || ''" :disabled="deshabilitado" required @input="cambiar('fechaInicial', $event.target.value)"></label>
        <label><span>{{ t('crm.reportes.filtros.fechaFinal') }}</span><input type="date" :value="modelo.fechaFinal || ''" :disabled="deshabilitado" required @input="cambiar('fechaFinal', $event.target.value)"></label>
      </template>
      <button
        v-if="compacto"
        class="filtros-reporte-crm__alternar"
        type="button"
        :disabled="deshabilitado"
        :aria-expanded="abierto"
        :aria-controls="identificadorAvanzados"
        @click="emitir('alternar')"
      >{{ t('filtros.titulo') }}</button>
      <button v-if="compacto" class="filtros-reporte-crm__aplicar" type="submit" :disabled="deshabilitado">{{ t('crm.reportes.aplicar') }}</button>
      <button v-if="compacto" class="filtros-reporte-crm__actualizar" type="button" :disabled="deshabilitado" @click="emitir('actualizar')">{{ t('crm.dashboard.actualizar') }}</button>
    </div>

    <div v-show="!compacto || abierto" :id="identificadorAvanzados" class="filtros-reporte-crm__avanzados">
      <label><span>{{ t('crm.reportes.filtros.estado') }}</span><input type="search" :value="modelo.estado || ''" :disabled="deshabilitado" @input="cambiar('estado', $event.target.value)"></label>
      <label><span>{{ t('crm.reportes.filtros.etapa') }}</span><input type="search" :value="modelo.etapa || ''" :disabled="deshabilitado" @input="cambiar('etapa', $event.target.value)"></label>
      <label><span>{{ t('crm.reportes.filtros.categoria') }}</span><input type="search" :value="modelo.categoria || ''" :disabled="deshabilitado" @input="cambiar('categoria', $event.target.value)"></label>
      <label><span>{{ t('crm.reportes.filtros.origen') }}</span><input type="search" :value="modelo.origen || ''" :disabled="deshabilitado" @input="cambiar('origen', $event.target.value)"></label>
      <label><span>{{ t('crm.reportes.filtros.responsable') }}</span><input type="search" :value="modelo.responsable || ''" :disabled="deshabilitado || responsableDeshabilitado" :title="responsableDeshabilitado ? t('crm.reportes.filtros.responsableNoDisponible') : ''" @input="cambiar('responsable', $event.target.value)"></label>
      <label><span>{{ t('crm.reportes.filtros.moneda') }}</span><input type="text" maxlength="3" :value="modelo.moneda || ''" :disabled="deshabilitado" @input="cambiar('moneda', $event.target.value.toUpperCase())"></label>
      <button v-if="!compacto" class="filtros-reporte-crm__aplicar" type="submit" :disabled="deshabilitado">{{ t('crm.reportes.aplicar') }}</button>
    </div>
  </form>
</template>

<style scoped>
.filtros-reporte-crm { display: grid; min-width: 0; gap: var(--erp-espacio-3); padding: var(--erp-padding-contenedor); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-tarjeta); background: var(--erp-color-superficie); }
.filtros-reporte-crm__principal, .filtros-reporte-crm__avanzados { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr)); align-items: end; gap: var(--erp-espacio-2); min-width: 0; }
.filtros-reporte-crm--compacto { padding: 0; border: 0; background: transparent; }
.filtros-reporte-crm--compacto .filtros-reporte-crm__principal { display: flex; flex-wrap: wrap; }
.filtros-reporte-crm--compacto .filtros-reporte-crm__principal > :first-child { flex: 1 1 14rem; }
.filtros-reporte-crm--compacto .filtros-reporte-crm__avanzados { grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); padding: var(--erp-padding-contenedor); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-tarjeta); background: var(--erp-color-superficie); }
.filtros-reporte-crm label { display: grid; gap: var(--erp-espacio-1); min-width: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
.filtros-reporte-crm input, .filtros-reporte-crm button { min-height: var(--erp-altura-campo); min-width: 0; padding-inline: var(--erp-espacio-2); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); color: var(--erp-color-texto); background: var(--erp-color-superficie); font: inherit; }
.filtros-reporte-crm button { cursor: pointer; font-weight: 600; }
.filtros-reporte-crm button:disabled { opacity: .65; cursor: not-allowed; }
.filtros-reporte-crm__aplicar:not(:disabled) { border-color: var(--erp-color-primario); color: var(--erp-color-primario); }
.filtros-reporte-crm input { width: 100%; box-sizing: border-box; }
.filtros-reporte-crm button:focus-visible, .filtros-reporte-crm input:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
@media (max-width: 520px) {
  .filtros-reporte-crm--compacto .filtros-reporte-crm__principal > :first-child { flex-basis: 100%; }
}
</style>
