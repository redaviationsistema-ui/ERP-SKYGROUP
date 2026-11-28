<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import ConfirmacionBase from '../interacciones/ConfirmacionBase.vue'

const propiedades = defineProps({
  modelValue: Boolean,
  accion: { type: [Object, String], default: null },
  identificador: {},
  identificadores: { type: Array, default: () => [] },
  titulo: String,
  descripcion: String,
  consecuencias: String,
  etiquetaConfirmar: String,
  etiquetaCancelar: String,
  ejecutando: Boolean,
})
const emitir = defineEmits(['update:modelValue', 'confirmar', 'cancelar'])
const { t } = useI18n()
const cantidad = computed(() => propiedades.identificadores.length || (propiedades.identificador !== undefined ? 1 : 0))
const tituloActual = computed(() => propiedades.titulo
  || (typeof propiedades.accion === 'object' && propiedades.accion?.claveTituloConfirmacion
    ? t(propiedades.accion.claveTituloConfirmacion)
    : t(cantidad.value > 1 ? 'acciones.confirmarAccionMasiva' : 'acciones.confirmarAccion')))
const mensaje = computed(() => propiedades.consecuencias || propiedades.descripcion || '')
</script>

<template>
  <ConfirmacionBase
    :model-value="modelValue" :titulo="tituloActual" :mensaje="mensaje"
    :descripcion="descripcion" variante="peligro" icono="advertencia"
    :etiqueta-confirmar="etiquetaConfirmar || t('acciones.confirmar')"
    :etiqueta-cancelar="etiquetaCancelar || t('acciones.cancelar')"
    :cargando="ejecutando" :bloquear-cierre="ejecutando"
    @confirmar="emitir('confirmar')"
    @update:model-value="emitir('update:modelValue', $event)"
    @cancelar="emitir('cancelar')"
  >
    <template #default>
      <p v-if="cantidad" role="status" class="confirmacion-accion__cantidad">
        {{ t('acciones.cantidadRegistrosAfectados', { cantidad }) }}
      </p>
      <p v-if="identificador !== undefined" class="confirmacion-accion__referencia">
        {{ t('formulario.referenciaRegistro', { referencia: identificador }) }}
      </p>
    </template>
  </ConfirmacionBase>
</template>
