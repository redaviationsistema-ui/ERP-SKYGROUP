<script setup>
import { useI18n } from 'vue-i18n'
import TarjetaBase from './TarjetaBase.vue'
import { VARIANTES_COMPONENTES } from '@/compartido/contratos/componentes.contratos'

const propiedades = defineProps({
  titulo: { type: String, required: true },
  valor: { type: [String, Number], default: null },
  descripcion: { type: String, default: '' },
  icono: { type: String, default: '' },
  variante: { type: String, default: 'primario', validator: (valor) => VARIANTES_COMPONENTES.includes(valor) },
  cargando: { type: Boolean, default: false },
})

const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <TarjetaBase :titulo="propiedades.titulo" :icono="propiedades.icono" :aria-busy="propiedades.cargando" class="tarjeta-indicador">
    <template #acciones>
      <span class="tarjeta-indicador__marca" :class="`tarjeta-indicador__marca--${propiedades.variante}`" aria-hidden="true" />
    </template>
    <div v-if="propiedades.cargando" class="tarjeta-indicador__cargando" role="status" aria-live="polite">
      <span class="tarjeta-indicador__sr-only">{{ t('estados.cargando') }}</span>
      <span class="tarjeta-indicador__linea" />
      <span class="tarjeta-indicador__linea tarjeta-indicador__linea--corta" />
    </div>
    <template v-else>
      <p v-if="propiedades.valor !== null && propiedades.valor !== undefined" class="tarjeta-indicador__valor">{{ propiedades.valor }}</p>
      <p v-if="propiedades.descripcion" class="tarjeta-indicador__descripcion">{{ propiedades.descripcion }}</p>
    </template>
  </TarjetaBase>
</template>

<style scoped>
.tarjeta-indicador__marca { width: 10px; height: 10px; flex: 0 0 auto; border-radius: 50%; background: var(--erp-color-secundario); }
.tarjeta-indicador__marca--primario { background: var(--erp-color-primario); }
.tarjeta-indicador__marca--secundario, .tarjeta-indicador__marca--neutro { background: var(--erp-color-secundario); }
.tarjeta-indicador__marca--exito { background: var(--erp-color-correcto); }
.tarjeta-indicador__marca--advertencia { background: var(--erp-color-advertencia); }
.tarjeta-indicador__marca--peligro { background: var(--erp-color-error); }
.tarjeta-indicador__marca--informacion { background: var(--erp-color-informacion); }
.tarjeta-indicador__valor { margin: 0; color: var(--erp-color-texto); font-size: var(--erp-texto-2xl); font-weight: 700; line-height: 1.2; overflow-wrap: anywhere; }
.tarjeta-indicador__descripcion { margin: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); overflow-wrap: anywhere; }
.tarjeta-indicador__cargando { display: grid; gap: var(--erp-espacio-2); }
.tarjeta-indicador__linea { display: block; width: min(100%, 180px); height: 1.25rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
.tarjeta-indicador__linea--corta { width: min(65%, 120px); height: 0.75rem; }
.tarjeta-indicador__sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
@media (prefers-reduced-motion: no-preference) { .tarjeta-indicador__linea { animation: indicador-pulso 1.4s ease-in-out infinite alternate; } }
@keyframes indicador-pulso { to { opacity: 0.55; } }
</style>
