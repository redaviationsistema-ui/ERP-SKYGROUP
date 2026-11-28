<script setup>
import { computed, useSlots } from 'vue'
import { useCampoFormulario } from '@/compartido/composables/useCampoFormulario'
import { crearPropiedadesCampo } from '@/compartido/contratos/formularios.contratos'

const propiedades = defineProps({
  ...crearPropiedadesCampo(),
  grupo: { type: Boolean, default: false },
})

const espacios = useSlots()
const campo = useCampoFormulario(propiedades)
const etiquetaVisible = computed(() => Boolean(propiedades.etiqueta || espacios.etiqueta))
const ayudaVisible = computed(() => Boolean(propiedades.ayuda || espacios.ayuda))
const errorVisible = computed(() => campo.mensajesError.value.length > 0 || Boolean(espacios.error))
const descripciones = computed(() => campo.obtenerDescripciones({
  ayudaVisible: ayudaVisible.value,
  errorVisible: errorVisible.value,
}))
const clases = computed(() => [
  'campo-base',
  `campo-base--${propiedades.tamano}`,
  { 'campo-base--invalido': campo.invalido.value || Boolean(espacios.error) },
  { 'campo-base--deshabilitado': propiedades.deshabilitado },
  { 'campo-base--solo-lectura': propiedades.soloLectura },
  { 'campo-base--grupo': propiedades.grupo },
])
</script>

<template>
  <component
    :is="grupo ? 'fieldset' : 'div'"
    :id="grupo ? campo.identificador.value : undefined"
    :disabled="grupo ? deshabilitado : undefined"
    :class="clases"
    :data-invalido="errorVisible ? 'true' : undefined"
  >
    <legend
      v-if="grupo && etiquetaVisible"
      :id="campo.identificadorEtiqueta.value"
      class="campo-base__etiqueta campo-base__etiqueta--leyenda"
    >
      <slot name="etiqueta">{{ etiqueta }}</slot>
      <span v-if="obligatorio" class="campo-base__requerido" aria-hidden="true">*</span>
    </legend>
    <label
      v-else-if="!grupo && etiquetaVisible"
      :id="campo.identificadorEtiqueta.value"
      :for="campo.identificador.value"
      class="campo-base__etiqueta"
    >
      <slot name="etiqueta">{{ etiqueta }}</slot>
      <span v-if="obligatorio" class="campo-base__requerido" aria-hidden="true">*</span>
    </label>

    <div class="campo-base__control">
      <slot
        :id="campo.identificador.value"
        :etiqueta-id="campo.identificadorEtiqueta.value"
        :ayuda-id="campo.identificadorAyuda.value"
        :error-id="campo.identificadorError.value"
        :described-by="descripciones"
        :invalid="errorVisible"
        :aria-invalid="errorVisible ? 'true' : undefined"
        :required="obligatorio"
        :disabled="deshabilitado"
        :readonly="soloLectura"
      />
    </div>

    <div v-if="ayudaVisible" :id="campo.identificadorAyuda.value" class="campo-base__ayuda">
      <slot name="ayuda">{{ ayuda }}</slot>
    </div>
    <div
      v-if="errorVisible"
      :id="campo.identificadorError.value"
      class="campo-base__errores"
      aria-live="polite"
    >
      <slot name="error">
        <p v-for="(mensaje, indice) in campo.mensajesError.value" :key="`${indice}-${mensaje}`" class="campo-base__error">
          {{ mensaje }}
        </p>
      </slot>
    </div>
  </component>
</template>

<style scoped>
.campo-base { display: grid; min-width: 0; gap: var(--erp-espacio-1); color: var(--erp-color-texto); }
.campo-base--grupo { min-inline-size: 0; margin: 0; padding: 0; border: 0; }
.campo-base--pequeno .campo-base__control { font-size: var(--erp-texto-xs); }
.campo-base--grande .campo-base__control { font-size: var(--erp-texto-base); }
.campo-base__etiqueta { width: fit-content; max-width: 100%; color: var(--erp-color-texto); font-size: var(--erp-texto-sm); font-weight: 600; overflow-wrap: anywhere; }
.campo-base__etiqueta--leyenda { padding: 0; }
.campo-base__requerido { margin-inline-start: var(--erp-espacio-1); color: var(--erp-color-error); }
.campo-base__control { display: flex; min-width: 0; align-items: stretch; }
.campo-base__control :deep(.p-inputtext), .campo-base__control :deep(.p-inputnumber), .campo-base__control :deep(.p-textarea), .campo-base__control :deep(.p-select), .campo-base__control :deep(.p-multiselect), .campo-base__control :deep(.p-datepicker), .campo-base__control :deep(.p-password), .campo-base__control :deep(.entrada-hora) { width: 100%; min-width: 0; min-height: var(--erp-altura-campo); font-family: var(--erp-fuente-principal); }
.campo-base__control :deep(.p-inputtext), .campo-base__control :deep(.p-textarea) { color: var(--erp-color-texto); }
.campo-base--invalido .campo-base__control :deep(.p-inputtext), .campo-base--invalido .campo-base__control :deep(.p-inputnumber), .campo-base--invalido .campo-base__control :deep(.p-textarea), .campo-base--invalido .campo-base__control :deep(.p-select), .campo-base--invalido .campo-base__control :deep(.p-multiselect), .campo-base--invalido .campo-base__control :deep(.p-datepicker), .campo-base--invalido .campo-base__control :deep(.p-password) { border-color: var(--erp-color-error); }
.campo-base__control :deep(:focus-visible) { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
.campo-base__ayuda { color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); overflow-wrap: anywhere; }
.campo-base__errores { display: grid; gap: var(--erp-espacio-1); color: var(--erp-color-error); font-size: var(--erp-texto-xs); overflow-wrap: anywhere; }
.campo-base__error { margin: 0; }
.campo-base--deshabilitado { opacity: 0.72; }
.campo-base--solo-lectura { color: var(--erp-color-texto-secundario); }
@media (pointer: coarse) { .campo-base__control :deep(.p-inputtext), .campo-base__control :deep(.p-inputnumber), .campo-base__control :deep(.p-select), .campo-base__control :deep(.p-multiselect), .campo-base__control :deep(.p-datepicker), .campo-base__control :deep(.p-password), .campo-base__control :deep(.entrada-hora) { min-height: max(var(--erp-altura-campo), 44px); } }
</style>
