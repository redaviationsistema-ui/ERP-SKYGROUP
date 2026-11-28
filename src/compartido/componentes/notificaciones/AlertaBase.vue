<script setup>
import { computed } from 'vue'
import Message from 'primevue/message'
import IconoBase from '../iconografia/IconoBase.vue'
import BarraAcciones from '../botones/BarraAcciones.vue'
import { VARIANTES_NOTIFICACIONES } from '../../contratos/notificaciones.contratos'

const propiedades = defineProps({
  titulo: String,
  mensaje: String,
  variante: { type: String, default: 'informacion', validator: (valor) => Object.hasOwn(VARIANTES_NOTIFICACIONES, valor) },
  icono: String,
  cerrable: Boolean,
  visible: { type: Boolean, default: true },
})
const emitir = defineEmits(['cerrar', 'update:visible'])
const visual = computed(() => VARIANTES_NOTIFICACIONES[propiedades.variante] ?? VARIANTES_NOTIFICACIONES.informacion)

function cerrar() {
  emitir('update:visible', false)
  emitir('cerrar')
}
</script>

<template>
  <Message
    v-if="visible"
    class="alerta-base"
    :severity="visual.severidad"
    :closable="cerrable"
    :pt="{
      root: variante === 'peligro' ? undefined : { role: 'status', 'aria-live': 'polite' },
      content: { class: 'alerta-base__contenido' },
      closeButton: { class: 'alerta-base__cierre', type: 'button' },
    }"
    @close="cerrar"
  >
    <template #icon><IconoBase :nombre="icono || visual.icono" :tamano="18" /></template>
    <strong v-if="titulo" class="alerta-base__titulo">{{ titulo }}</strong>
    <p v-if="mensaje" class="alerta-base__mensaje">{{ mensaje }}</p>
    <slot />
    <BarraAcciones v-if="$slots.acciones" alineacion="inicio" class="alerta-base__acciones">
      <slot name="acciones" />
    </BarraAcciones>
    <template #closeicon><IconoBase nombre="cerrar" :tamano="16" /></template>
  </Message>
</template>

<style scoped>
.alerta-base { overflow-wrap: anywhere; }
.alerta-base :deep(.alerta-base__contenido) { align-items: flex-start; gap: var(--erp-separacion-elementos); padding: var(--erp-padding-contenedor); }
.alerta-base__titulo { display: block; }
.alerta-base__mensaje { margin: 0; }
.alerta-base__acciones { margin-top: var(--erp-separacion-elementos); }
.alerta-base :deep(.alerta-base__cierre) { min-width: var(--erp-altura-boton); min-height: var(--erp-altura-boton); }
@media (pointer: coarse) {
  .alerta-base :deep(.alerta-base__cierre) { min-width: 44px; min-height: 44px; }
}
@media (prefers-reduced-motion: reduce) {
  .alerta-base { animation-duration: 1ms; transition-duration: 1ms; }
}
</style>
