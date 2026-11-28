<script setup>
import { computed, ref, watch } from 'vue'
import InputText from 'primevue/inputtext'
import CampoBase from './CampoBase.vue'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { compararDecimalesCanonicos, crearPropiedadesCampo, extraerPropiedadesCampo, validarCodigoMoneda, validarDecimalCanonico } from '@/compartido/contratos/formularios.contratos'

defineOptions({ inheritAttrs: false })
const propiedades = defineProps({ ...crearPropiedadesCampo(), modelValue: { type: String, default: null }, moneda: { type: String, required: true, validator: validarCodigoMoneda }, minimo: { type: String, default: undefined }, maximo: { type: String, default: undefined }, precision: { type: Number, default: undefined, validator: (valor) => valor === undefined || (Number.isInteger(valor) && valor >= 0 && valor <= 20) }, placeholder: { type: String, default: '' } })
const emitir = defineEmits(['update:modelValue', 'blur', 'focus'])
const regionales = useFormatosRegionales()
const propiedadesCampo = computed(() => extraerPropiedadesCampo(propiedades))
const borrador = ref(propiedades.modelValue == null ? '' : String(propiedades.modelValue))
watch(() => propiedades.modelValue, (valor) => { borrador.value = valor == null ? '' : String(valor) })
const monedaValida = computed(() => validarCodigoMoneda(propiedades.moneda))
const precisionMonetaria = computed(() => propiedades.precision ?? (monedaValida.value
  ? new Intl.NumberFormat(regionales.idioma.value, { style: 'currency', currency: propiedades.moneda }).resolvedOptions().maximumFractionDigits
  : 2))
const etiquetaMoneda = computed(() => monedaValida.value ? propiedades.moneda : '')
const simboloMoneda = computed(() => {
  if (!monedaValida.value) return ''
  return new Intl.NumberFormat(regionales.idioma.value, { style: 'currency', currency: propiedades.moneda, currencyDisplay: 'narrowSymbol' })
    .formatToParts(0).find((parte) => parte.type === 'currency')?.value ?? propiedades.moneda
})
function estaDentroDeRango(valor) {
  if (propiedades.minimo && (!validarDecimalCanonico(propiedades.minimo) || compararDecimalesCanonicos(valor, propiedades.minimo) < 0)) return false
  if (propiedades.maximo && (!validarDecimalCanonico(propiedades.maximo) || compararDecimalesCanonicos(valor, propiedades.maximo) > 0)) return false
  return true
}
function actualizar(valor) {
  borrador.value = valor
  if (valor === '') emitir('update:modelValue', null)
  else if (validarDecimalCanonico(valor, precisionMonetaria.value) && estaDentroDeRango(valor)) emitir('update:modelValue', valor)
}
</script>

<template>
  <CampoBase v-bind="propiedadesCampo" v-slot="campo">
    <div class="entrada-moneda">
      <span class="entrada-moneda__codigo" aria-hidden="true">{{ simboloMoneda }} {{ etiquetaMoneda }}</span>
      <InputText v-bind="$attrs" :id="campo.id" :model-value="borrador" inputmode="decimal" :placeholder="placeholder" :maxlength="precisionMonetaria + 24"
        :required="campo.required" :disabled="campo.disabled" :readonly="campo.readonly" :invalid="campo.invalid" :aria-invalid="campo.invalid ? 'true' : undefined"
        :aria-describedby="campo.describedBy" :aria-labelledby="campo.etiquetaId" :data-moneda="moneda"
        @update:model-value="actualizar" @blur="emitir('blur', $event)" @focus="emitir('focus', $event)" />
    </div>
  </CampoBase>
</template>

<style scoped>
.entrada-moneda { display: flex; width: 100%; min-width: 0; align-items: center; }
.entrada-moneda__codigo { flex: none; padding: 0 var(--erp-espacio-3); color: var(--erp-color-texto-secundario); }
.entrada-moneda :deep(.p-inputtext) { min-width: 0; flex: 1; }
</style>
