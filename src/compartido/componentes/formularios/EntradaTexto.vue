<script setup>
import { computed } from 'vue'
import InputText from 'primevue/inputtext'
import CampoBase from './CampoBase.vue'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import { crearPropiedadesCampo, extraerPropiedadesCampo, TIPOS_ENTRADA, VALORES_VACIOS_CAMPO } from '@/compartido/contratos/formularios.contratos'

defineOptions({ inheritAttrs: false })
const propiedades = defineProps({
  ...crearPropiedadesCampo(),
  modelValue: { type: String, default: VALORES_VACIOS_CAMPO.texto },
  placeholder: { type: String, default: '' },
  tipo: { type: String, default: 'texto', validator: (valor) => TIPOS_ENTRADA.includes(valor) },
  longitudMaxima: { type: Number, default: undefined },
  autocomplete: { type: String, default: undefined },
  icono: { type: String, default: '' },
})
const emitir = defineEmits(['update:modelValue', 'blur', 'focus'])
const propiedadesCampo = computed(() => extraerPropiedadesCampo(propiedades))
const tiposNativos = { texto: 'text', correo: 'email', telefono: 'tel', busqueda: 'search', url: 'url' }
</script>

<template>
  <CampoBase v-bind="propiedadesCampo" v-slot="campo">
    <span v-if="icono" class="entrada-texto__contenedor">
      <span class="entrada-texto__icono"><IconoBase :nombre="icono" :tamano="18" /></span>
      <InputText
        v-bind="$attrs"
        :id="campo.id"
        :model-value="modelValue"
        :type="tiposNativos[tipo]"
        :placeholder="placeholder"
        :maxlength="longitudMaxima"
        :autocomplete="autocomplete"
        :required="campo.required"
        :disabled="campo.disabled"
        :readonly="campo.readonly"
        :invalid="campo.invalid"
        :aria-invalid="campo.invalid ? 'true' : undefined"
        :aria-describedby="campo.describedBy"
        :aria-labelledby="campo.etiquetaId"
        class="entrada-texto__control"
        @update:model-value="emitir('update:modelValue', $event ?? '')"
        @blur="emitir('blur', $event)"
        @focus="emitir('focus', $event)"
      />
    </span>
    <InputText
      v-else
      v-bind="$attrs"
      :id="campo.id"
      :model-value="modelValue"
      :type="tiposNativos[tipo]"
      :placeholder="placeholder"
      :maxlength="longitudMaxima"
      :autocomplete="autocomplete"
      :required="campo.required"
      :disabled="campo.disabled"
      :readonly="campo.readonly"
      :invalid="campo.invalid"
      :aria-invalid="campo.invalid ? 'true' : undefined"
      :aria-describedby="campo.describedBy"
      :aria-labelledby="campo.etiquetaId"
      @update:model-value="emitir('update:modelValue', $event ?? '')"
      @blur="emitir('blur', $event)"
      @focus="emitir('focus', $event)"
    />
  </CampoBase>
</template>

<style scoped>
.entrada-texto__contenedor { display: flex; position: relative; width: 100%; min-width: 0; align-items: center; }
.entrada-texto__icono { position: absolute; inset-inline-start: var(--erp-espacio-3); z-index: 1; color: var(--erp-color-texto-secundario); }
.entrada-texto__control { padding-inline-start: 2.5rem; }
</style>
