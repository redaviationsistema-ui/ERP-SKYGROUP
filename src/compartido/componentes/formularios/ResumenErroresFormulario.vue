<script setup>
import { useI18n } from 'vue-i18n'
import AlertaBase from '../notificaciones/AlertaBase.vue'

defineProps({
  entradas: { type: Array, default: () => [] },
})
defineEmits(['enfocar'])
const { t } = useI18n()
</script>

<template>
  <AlertaBase v-if="entradas.length" variante="peligro" :titulo="t('formulario.resumenErrores')">
    <ul class="resumen-errores-formulario">
      <template v-for="{ ruta, mensajes, etiqueta, enfocable } in entradas" :key="ruta">
        <li v-if="ruta">
          <button v-if="enfocable" type="button" @click="$emit('enfocar', ruta)">{{ etiqueta }}</button>
          <strong v-else-if="etiqueta">{{ etiqueta }}</strong>
          <ul>
            <li v-for="(mensaje, indice) in mensajes" :key="indice">{{ mensaje }}</li>
          </ul>
        </li>
        <template v-else>
          <li v-for="(mensaje, indice) in mensajes" :key="indice">{{ mensaje }}</li>
        </template>
      </template>
    </ul>
  </AlertaBase>
</template>

<style scoped>
.resumen-errores-formulario, .resumen-errores-formulario ul { padding-inline-start: var(--erp-espacio-5); list-style: disc; }
.resumen-errores-formulario { margin-block: var(--erp-espacio-1) 0; }
.resumen-errores-formulario button { background: none; border: 0; padding: 0; color: inherit; cursor: pointer; text-decoration: underline; text-align: start; }
.resumen-errores-formulario button:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
</style>
