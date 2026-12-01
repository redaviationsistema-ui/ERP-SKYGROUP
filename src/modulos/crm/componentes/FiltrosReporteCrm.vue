<script setup>
import { computed, useId } from 'vue'
import { SIN_LINEA_NEGOCIO } from '../configuraciones/clasificacion-comercial.configuracion'
import { useI18n } from 'vue-i18n'
import SelectorPeriodo from '@/modulos/panel/componentes/filtros/SelectorPeriodo.vue'

const propiedades = defineProps({
  modelo: { type: Object, required: true },
  deshabilitado: { type: Boolean, default: false },
  opciones: { type: Object, default: null },
  campos: { type: Array, default: null },
  busqueda: { type: String, default: null },
  estadoSolicitud: { type: Boolean, default: false },
  compacto: { type: Boolean, default: false },
  abierto: { type: Boolean, default: false },
})
const emitir = defineEmits(['actualizar:modelo', 'aplicar', 'alternar', 'actualizar', 'actualizar:busqueda'])
const { t } = useI18n({ useScope: 'global' })
const identificadorAvanzados = `filtros-crm-${useId()}`
const periodoPersonalizado = computed(() => propiedades.modelo.periodoId === 'personalizado')
const mostrar = (campo) => !propiedades.campos || propiedades.campos.includes(campo)
const listas = {
  estado: ['recibida', 'enRevision', 'atendida', 'descartada'],
  canal: ['web', 'whatsapp', 'correo', 'llamada', 'capturaAdministrativa'],
  vinculacion: ['vinculada', 'sinVincular'],
  asignacion: ['vigente', 'sinAsignar'],
}
function etiquetaOpcion(campo, valor) {
  if (campo === 'estado') return t(`crm.solicitudesComerciales.opciones.estado.${valor}`)
  return t(campo === 'canal' ? `crm.solicitudesComerciales.opciones.canal.${valor}` : `crm.dashboard.especializado.${valor}`)
}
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
      <label v-if="busqueda !== null"><span>{{ t('crm.reportes.filtros.busqueda') }}</span><input type="search" maxlength="120" :value="busqueda" :disabled="deshabilitado" @input="emitir('actualizar:busqueda', $event.target.value)"></label>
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
      <label v-if="mostrar('estado') && !estadoSolicitud"><span>{{ t('crm.reportes.filtros.estado') }}</span><input type="search" :value="modelo.estado || ''" :disabled="deshabilitado" @input="cambiar('estado', $event.target.value)"></label>
      <label v-if="mostrar('etapa')"><span>{{ t('crm.reportes.filtros.etapa') }}</span><input type="search" :value="modelo.etapa || ''" :disabled="deshabilitado" @input="cambiar('etapa', $event.target.value)"></label>
      <label v-if="mostrar('categoria')"><span>{{ t('crm.reportes.filtros.categoria') }}</span><input type="search" :value="modelo.categoria || ''" :disabled="deshabilitado" @input="cambiar('categoria', $event.target.value)"></label>
      <label v-if="mostrar('origen')"><span>{{ t('crm.reportes.filtros.origen') }}</span><input type="search" :value="modelo.origen || ''" :disabled="deshabilitado" @input="cambiar('origen', $event.target.value)"></label>
      <label v-if="mostrar('responsable')"><span>{{ t('crm.reportes.filtros.responsable') }}</span>
        <select :value="modelo.responsable || ''" :disabled="deshabilitado || !opciones?.ejecutivos" :title="!opciones?.ejecutivos ? t('crm.reportes.filtros.responsableNoDisponible') : ''" @change="cambiar('responsable', $event.target.value)">
          <option value="">{{ t('crm.reportes.filtros.todos') }}</option>
          <option v-for="opcion in opciones?.ejecutivos" :key="opcion.id" :value="opcion.id">{{ opcion.nombre }}</option>
        </select>
      </label>
      <label v-if="mostrar('lineaNegocioId')"><span>{{ t('crm.clasificacion.linea') }}</span>
        <select :value="modelo.lineaNegocioId || ''" :disabled="deshabilitado || !opciones?.lineas" @change="cambiar('lineaNegocioId', $event.target.value)">
          <option value="">{{ t('crm.reportes.filtros.todos') }}</option>
          <option :value="SIN_LINEA_NEGOCIO">{{ t('crm.clasificacion.sinLinea') }}</option>
          <option v-for="opcion in opciones?.lineas" :key="opcion.id" :value="opcion.id">{{ opcion.nombre }}</option>
        </select>
      </label>
      <template v-for="(valores, campo) in listas" :key="campo">
        <label v-if="mostrar(campo) && (campo !== 'estado' || estadoSolicitud)"><span>{{ t(`crm.reportes.filtros.${campo}`) }}</span>
          <select :value="modelo[campo] || ''" :disabled="deshabilitado || (campo !== 'estado' && !opciones?.filtros?.includes(campo))" @change="cambiar(campo, $event.target.value)">
            <option value="">{{ t('crm.reportes.filtros.todos') }}</option>
            <option v-for="valor in valores" :key="valor" :value="valor">{{ etiquetaOpcion(campo, valor) }}</option>
          </select>
        </label>
      </template>
      <label v-if="mostrar('moneda')"><span>{{ t('crm.reportes.filtros.moneda') }}</span><input type="text" maxlength="3" :value="modelo.moneda || ''" :disabled="deshabilitado" @input="cambiar('moneda', $event.target.value.toUpperCase())"></label>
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
.filtros-reporte-crm input, .filtros-reporte-crm select, .filtros-reporte-crm button { min-height: var(--erp-altura-campo); min-width: 0; padding-inline: var(--erp-espacio-2); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); color: var(--erp-color-texto); background: var(--erp-color-superficie); font: inherit; }
.filtros-reporte-crm button { cursor: pointer; font-weight: 600; }
.filtros-reporte-crm button:disabled { opacity: .65; cursor: not-allowed; }
.filtros-reporte-crm__aplicar:not(:disabled) { border-color: var(--erp-color-primario); color: var(--erp-color-primario); }
.filtros-reporte-crm input, .filtros-reporte-crm select { width: 100%; box-sizing: border-box; }
.filtros-reporte-crm button:focus-visible, .filtros-reporte-crm input:focus-visible, .filtros-reporte-crm select:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
@media (max-width: 520px) {
  .filtros-reporte-crm--compacto .filtros-reporte-crm__principal > :first-child { flex-basis: 100%; }
}
</style>
