<script setup>
import { useI18n } from 'vue-i18n'
import EstadoBase from '@/compartido/componentes/estados/EstadoBase.vue'

defineProps({
  empresa: { type: Object, default: null },
  sucursal: { type: Object, default: null },
  moneda: { type: String, default: null },
  zonaHoraria: { type: String, default: null },
  confirmado: Boolean,
})
const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <section class="resumen-contexto" data-testid="resumen-contexto" :aria-label="t('contexto.resumen')">
    <h2>{{ t('contexto.resumen') }}</h2>
    <dl>
      <div><dt>{{ t('contexto.empresa') }}</dt><dd>{{ empresa?.nombre || empresa?.razonSocial || empresa?.codigo || empresa?.id || t('contexto.noSeleccionada') }}</dd></div>
      <div><dt>{{ t('contexto.sucursal') }}</dt><dd>{{ sucursal?.nombre || sucursal?.codigo || sucursal?.id || t('contexto.sinSucursal') }}</dd></div>
      <div v-if="moneda"><dt>{{ t('contexto.moneda') }}</dt><dd>{{ moneda }}</dd></div>
      <div v-if="zonaHoraria"><dt>{{ t('contexto.zonaHoraria') }}</dt><dd>{{ zonaHoraria }}</dd></div>
    </dl>
    <EstadoBase
      :etiqueta="confirmado ? t('contexto.confirmado') : t('contexto.porConfirmar')"
      :variante="confirmado ? 'exito' : 'advertencia'"
      :icono="confirmado ? 'estados.correcto' : 'estados.advertencia'"
    />
  </section>
</template>

<style scoped>
.resumen-contexto { display: grid; gap: var(--erp-espacio-3); padding: var(--erp-espacio-4); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-lg); background: var(--erp-color-superficie); }
.resumen-contexto h2 { margin: 0; font-size: var(--erp-texto-md); }
.resumen-contexto dl { display: grid; gap: var(--erp-espacio-2); margin: 0; }
.resumen-contexto dl > div { display: grid; grid-template-columns: minmax(8rem, .7fr) minmax(0, 1fr); gap: var(--erp-espacio-2); }
.resumen-contexto dt { color: var(--erp-color-texto-secundario); }
.resumen-contexto dd { margin: 0; overflow-wrap: anywhere; }
@media (max-width: 480px) { .resumen-contexto dl > div { grid-template-columns: 1fr; gap: 0; } }
</style>
