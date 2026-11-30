<script setup>
import { useI18n } from 'vue-i18n'
import SelectorPeriodo from '@/modulos/panel/componentes/filtros/SelectorPeriodo.vue'

defineProps({ modelo: { type: Object, required: true }, deshabilitado: { type: Boolean, default: false }, responsableDeshabilitado: { type: Boolean, default: true } })
const emitir = defineEmits(['actualizar:modelo', 'aplicar'])
const { t } = useI18n({ useScope: 'global' })
function cambiar(campo, valor) { emitir('actualizar:modelo', { [campo]: valor || null }) }
</script>

<template>
  <form class="filtros-reporte-crm" data-testid="filtros-reporte-crm" @submit.prevent="emitir('aplicar')">
    <SelectorPeriodo :model-value="modelo.periodoId || 'anio-actual'" :deshabilitado="deshabilitado" @update:model-value="cambiar('periodoId', $event)" />
    <template v-if="modelo.periodoId === 'personalizado'">
      <label><span>{{ t('crm.reportes.filtros.fechaInicial') }}</span><input type="date" :value="modelo.fechaInicial || ''" :disabled="deshabilitado" required @input="cambiar('fechaInicial', $event.target.value)"></label>
      <label><span>{{ t('crm.reportes.filtros.fechaFinal') }}</span><input type="date" :value="modelo.fechaFinal || ''" :disabled="deshabilitado" required @input="cambiar('fechaFinal', $event.target.value)"></label>
    </template>
    <label><span>{{ t('crm.reportes.filtros.estado') }}</span><input type="search" :value="modelo.estado || ''" :disabled="deshabilitado" @input="cambiar('estado', $event.target.value)"></label>
    <label><span>{{ t('crm.reportes.filtros.etapa') }}</span><input type="search" :value="modelo.etapa || ''" :disabled="deshabilitado" @input="cambiar('etapa', $event.target.value)"></label>
    <label><span>{{ t('crm.reportes.filtros.categoria') }}</span><input type="search" :value="modelo.categoria || ''" :disabled="deshabilitado" @input="cambiar('categoria', $event.target.value)"></label>
    <label><span>{{ t('crm.reportes.filtros.origen') }}</span><input type="search" :value="modelo.origen || ''" :disabled="deshabilitado" @input="cambiar('origen', $event.target.value)"></label>
    <label><span>{{ t('crm.reportes.filtros.responsable') }}</span><input type="search" :value="modelo.responsable || ''" :disabled="deshabilitado || responsableDeshabilitado" :title="responsableDeshabilitado ? t('crm.reportes.filtros.responsableNoDisponible') : ''" @input="cambiar('responsable', $event.target.value)"></label>
    <label><span>{{ t('crm.reportes.filtros.moneda') }}</span><input type="text" maxlength="3" :value="modelo.moneda || ''" :disabled="deshabilitado" @input="cambiar('moneda', $event.target.value.toUpperCase())"></label>
    <button type="submit" :disabled="deshabilitado">{{ t('crm.reportes.aplicar') }}</button>
  </form>
</template>

<style scoped>
.filtros-reporte-crm { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr)); align-items: end; gap: var(--erp-espacio-2); padding: var(--erp-padding-contenedor); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-tarjeta); background: var(--erp-color-superficie); }
.filtros-reporte-crm label { display: grid; gap: var(--erp-espacio-1); min-width: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); }
.filtros-reporte-crm input, .filtros-reporte-crm button { min-height: var(--erp-altura-campo); min-width: 0; padding-inline: var(--erp-espacio-2); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); color: var(--erp-color-texto); background: var(--erp-color-superficie); }
.filtros-reporte-crm button { cursor: pointer; font-weight: 600; }
.filtros-reporte-crm button:focus-visible, .filtros-reporte-crm input:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
</style>
