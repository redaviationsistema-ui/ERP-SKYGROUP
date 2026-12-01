<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  CampoBase, EntradaTexto, EntradaNumero, EntradaFecha, EntradaHora, SelectorBase, SelectorMultiple,
} from '../formularios'

const propiedades = defineProps({
  filtro: { type: Object, required: true },
  configuracion: { type: Object, default: () => ({}) },
  error: String,
  deshabilitado: Boolean,
})
const emitir = defineEmits(['cambiar'])
const { t } = useI18n()
const etiqueta = computed(() => propiedades.configuracion.claveTitulo
  ? t(propiedades.configuracion.claveTitulo) : propiedades.filtro.campo)
const esRango = computed(() => ['rangoNumerico', 'rangoFechas'].includes(propiedades.filtro.tipo))
const control = computed(() => ({
  texto: EntradaTexto, moneda: EntradaTexto, numero: EntradaNumero, fecha: EntradaFecha,
  hora: EntradaHora, seleccion: SelectorBase, seleccionMultiple: SelectorMultiple,
  rangoNumerico: EntradaNumero, rangoFechas: EntradaFecha,
})[propiedades.filtro.tipo])
const ocultarValor = computed(() => ['esNulo', 'noEsNulo'].includes(propiedades.filtro.operador))
const nuloExplicito = computed(() => propiedades.filtro.permitirNulo && propiedades.filtro.valor === null)
const opciones = computed(() => (propiedades.configuracion.opciones ?? []).map((opcion) => ({
  ...opcion,
  etiqueta: opcion.claveTitulo ? t(opcion.claveTitulo) : opcion.etiqueta,
})))

function actualizar(valor) {
  const { tipo, permitirVacio } = propiedades.filtro
  const ausente = valor === null || (valor === '' && (tipo !== 'texto' || !permitirVacio))
    || (Array.isArray(valor) && !valor.length)
  emitir('cambiar', { valor: ausente ? undefined : valor, activo: true })
}

function actualizarExtremo(indice, valor) {
  const rango = [...(propiedades.filtro.valor ?? [null, null])]
  rango[indice] = valor
  actualizar(rango.every((extremo) => extremo == null) ? undefined : rango)
}

function cambiarOperador(operador) {
  const sinValor = ['esNulo', 'noEsNulo'].includes(operador)
  emitir('cambiar', { operador, activo: true, ...(sinValor ? { valor: undefined } : {}) })
}
</script>

<template>
  <CampoBase grupo :etiqueta="etiqueta" :error="error" :deshabilitado="deshabilitado" v-slot="campo">
    <div class="filtro-dinamico">
      <label v-if="filtro.operadoresPermitidos.length > 1">
        {{ t('filtros.operador') }}
        <select :value="filtro.operador" :disabled="deshabilitado" @change="cambiarOperador($event.target.value)">
          <option v-for="operador in filtro.operadoresPermitidos" :key="operador" :value="operador">{{ t('filtros.operadores.' + operador) }}</option>
        </select>
      </label>
      <template v-if="!ocultarValor">
        <label v-if="filtro.permitirNulo">
          <input type="checkbox" :checked="nuloExplicito" :disabled="deshabilitado" @change="emitir('cambiar', { valor: $event.target.checked ? null : undefined, activo: true })" />
          {{ t('filtros.nulo') }}
        </label>
        <template v-if="!nuloExplicito">
          <label v-if="filtro.tipo === 'booleano'">
            <span class="sr-only">{{ etiqueta }}</span>
            <select :value="filtro.valor === undefined ? '' : String(filtro.valor)" :aria-describedby="campo.describedBy" :disabled="deshabilitado"
              :aria-invalid="campo['aria-invalid']" @change="actualizar($event.target.value === '' ? undefined : $event.target.value === 'true')">
              <option value="">{{ t('filtros.cualquierValor') }}</option>
              <option value="true">{{ t('tabla.si') }}</option>
              <option value="false">{{ t('tabla.no') }}</option>
            </select>
          </label>
          <div v-else-if="esRango" class="filtro-dinamico__rango">
            <component v-for="(extremo, indice) in ['desde', 'hasta']" :key="extremo" :is="control"
              :etiqueta="etiqueta + ' · ' + t('filtros.' + extremo)" :model-value="filtro.valor?.[indice]" :deshabilitado="deshabilitado"
              :aria-describedby="campo.describedBy" :aria-invalid="campo['aria-invalid']" @update:model-value="actualizarExtremo(indice, $event)" />
          </div>
          <component v-else :is="control" :etiqueta="filtro.tipo === 'moneda' && configuracion.moneda ? etiqueta + ' (' + configuracion.moneda + ')' : etiqueta"
            :model-value="filtro.valor ?? undefined" :error="error" :deshabilitado="deshabilitado"
            v-bind="filtro.tipo.startsWith('seleccion') ? { opciones, permitirLimpiar: true } : filtro.tipo === 'moneda' ? { inputmode: 'decimal' } : {}"
            @update:model-value="actualizar" />
        </template>
      </template>
    </div>
  </CampoBase>
</template>

<style scoped>
.filtro-dinamico, .filtro-dinamico label, .filtro-dinamico__rango { display: grid; gap: var(--erp-espacio-1); min-width: 0; width: 100%; }
.filtro-dinamico label:has(input[type="checkbox"]) { display: flex; align-items: center; min-height: var(--erp-altura-campo); }
.filtro-dinamico select { min-height: var(--erp-altura-campo); max-width: 100%; color: var(--erp-color-texto); background: var(--erp-color-superficie); border: var(--erp-borde-grosor) solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); padding-inline: var(--erp-espacio-2); }
@media (pointer: coarse) { .filtro-dinamico select, .filtro-dinamico label:has(input[type="checkbox"]) { min-height: max(44px, var(--erp-altura-campo)); } }
</style>
