<script setup>
import ProgressSpinner from 'primevue/progressspinner'
import { useI18n } from 'vue-i18n'
import { TAMANOS_COMPONENTES } from '../../contratos/componentes.contratos'

defineProps({
  mensaje: String,
  tamano: { type: String, default: 'normal', validator: (valor) => TAMANOS_COMPONENTES.includes(valor) },
  visible: { type: Boolean, default: true },
  centrado: Boolean,
  bloquearContenido: Boolean,
})

const { t } = useI18n()
</script>

<template>
  <div class="cargando-base">
    <div v-if="$slots.default" :aria-busy="visible" :inert.attr="visible && bloquearContenido ? '' : null">
      <slot />
    </div>
    <div
      role="status"
      :class="['cargando-base__estado', 'cargando-base__estado--' + tamano, { 'cargando-base__estado--centrado': centrado }]"
    >
      <template v-if="visible">
        <span v-if="tamano === 'pequeno'" class="erp-carga-puntos" aria-hidden="true"></span>
        <ProgressSpinner
          v-else
          class="cargando-base__indicador"
          :pt="{ root: { 'aria-hidden': true }, circle: { class: 'cargando-base__circulo' }, circleRange: { class: 'cargando-base__trazo' } }"
        />
        <span :class="{ 'sr-only': !mensaje }">{{ mensaje || t('estados.cargando') }}</span>
      </template>
    </div>
  </div>
</template>

<style scoped>
.cargando-base__estado {
  display: flex;
  align-items: center;
  gap: var(--erp-separacion-elementos);
  color: var(--erp-color-texto-secundario);
  font-size: var(--erp-texto-sm);
}
.cargando-base__estado--centrado { justify-content: center; }
.cargando-base__estado--pequeno { --dimension-carga: calc(var(--erp-altura-boton) / 2); }
.cargando-base__estado--grande { --dimension-carga: var(--erp-altura-boton); }
.cargando-base__indicador {
  flex: none;
  width: var(--dimension-carga, calc(var(--erp-altura-boton) * 0.75));
  height: var(--dimension-carga, calc(var(--erp-altura-boton) * 0.75));
}
@media (prefers-reduced-motion: reduce) {
  .cargando-base__indicador :deep(.cargando-base__circulo),
  .cargando-base__indicador :deep(.cargando-base__trazo) { animation: none; }
  .cargando-base__indicador :deep(.cargando-base__trazo) { stroke-dasharray: 80 302; }
}
</style>
