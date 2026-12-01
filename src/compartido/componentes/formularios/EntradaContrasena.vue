<script setup>
import { computed } from 'vue'
import Password from 'primevue/password'
import CampoBase from './CampoBase.vue'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import { crearPropiedadesCampo, extraerPropiedadesCampo } from '@/compartido/contratos/formularios.contratos'

defineOptions({ inheritAttrs: false })
const propiedades = defineProps({ ...crearPropiedadesCampo(), modelValue: { type: String, default: '' }, mostrarContrasena: { type: Boolean, default: true }, indicadorFortaleza: { type: Boolean, default: false }, autocomplete: { type: String, default: 'current-password' }, placeholder: { type: String, default: '' }, etiquetaMostrar: { type: String, default: 'Mostrar contraseña' }, etiquetaOcultar: { type: String, default: 'Ocultar contraseña' } })
const emitir = defineEmits(['update:modelValue', 'blur', 'focus'])
const propiedadesCampo = computed(() => extraerPropiedadesCampo(propiedades))
</script>

<template>
  <CampoBase v-bind="propiedadesCampo" v-slot="campo">
    <Password v-bind="$attrs" :input-id="campo.id" :model-value="modelValue" :feedback="indicadorFortaleza" :toggle-mask="mostrarContrasena"
      :autocomplete="autocomplete" :placeholder="placeholder" :required="campo.required" :disabled="campo.disabled" :readonly="campo.readonly"
      :invalid="campo.invalid"
      :input-props="{
        autocomplete,
        readonly: campo.readonly,
        'aria-invalid': campo.ariaInvalid,
        'aria-describedby': campo.describedBy,
        'aria-labelledby': campo.etiquetaId,
      }"
      @update:model-value="emitir('update:modelValue', $event ?? '')" @blur="emitir('blur', $event)" @focus="emitir('focus', $event)">
      <template #showicon="{ toggleCallback }">
        <button type="button" class="entrada-contrasena__alternar" :disabled="campo.disabled" :aria-label="etiquetaMostrar" @click="toggleCallback">
          <IconoBase nombre="consultar" :tamano="18" />
        </button>
      </template>
      <template #hideicon="{ toggleCallback }">
        <button type="button" class="entrada-contrasena__alternar" :disabled="campo.disabled" :aria-label="etiquetaOcultar" @click="toggleCallback">
          <IconoBase nombre="consultar" :tamano="18" />
        </button>
      </template>
    </Password>
  </CampoBase>
</template>

<style scoped>
.entrada-contrasena__alternar { display: inline-grid; place-items: center; padding: var(--erp-espacio-2); border: 0; border-radius: var(--erp-radio-sm); color: var(--erp-color-texto-secundario); background: transparent; cursor: pointer; }
.entrada-contrasena__alternar:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
</style>
