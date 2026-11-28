<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import ProgresoBase from '../estados/ProgresoBase.vue'
import AlertaBase from '../notificaciones/AlertaBase.vue'
import EstadoError from '../estados/EstadoError.vue'

const propiedades = defineProps({
  resultado: { type: Object, default: null },
  ejecutando: Boolean,
  detenido: Boolean,
  procesando: {},
})
const { t } = useI18n()
const resultado = computed(() => propiedades.resultado ?? {
  solicitado: 0, confirmados: [], fallidos: [], inciertos: [], noEjecutados: [],
})
const valor = computed(() => resultado.value.confirmados.length + resultado.value.fallidos.length
  + resultado.value.inciertos.length + resultado.value.noEjecutados.length)
const variante = computed(() => resultado.value.fallidos.length || resultado.value.inciertos.length
  ? 'advertencia' : resultado.value.confirmados.length ? 'exito' : 'informacion')
const parcial = computed(() => resultado.value.confirmados.length > 0
  && (resultado.value.fallidos.length || resultado.value.inciertos.length || resultado.value.noEjecutados.length))
</script>

<template>
  <section v-if="resultado.solicitado" class="resultado-accion-masiva" aria-live="polite">
    <ProgresoBase :valor="valor" :total="resultado.solicitado" :indeterminado="ejecutando"
      :mensaje="ejecutando ? t('acciones.ejecutandoAccionMasiva') : t('acciones.resultadoAccionMasiva')"
      :variante="variante" />
    <AlertaBase v-if="parcial" variante="advertencia"
      :titulo="t('acciones.resultadoAccionMasivaParcial')"
      :mensaje="t('acciones.resultadoAccionMasivaDetalle')" />
    <dl class="resultado-accion-masiva__totales">
      <div><dt>{{ t('acciones.totalSolicitado') }}</dt><dd>{{ resultado.solicitado }}</dd></div>
      <div><dt>{{ t('acciones.confirmados') }}</dt><dd>{{ resultado.confirmados.length }}</dd></div>
      <div><dt>{{ t('acciones.fallidos') }}</dt><dd>{{ resultado.fallidos.length }}</dd></div>
      <div><dt>{{ t('acciones.inciertos') }}</dt><dd>{{ resultado.inciertos.length }}</dd></div>
      <div><dt>{{ t('acciones.noEjecutados') }}</dt><dd>{{ resultado.noEjecutados.length }}</dd></div>
    </dl>
    <EstadoError v-for="fallo in resultado.fallidos.filter(({ error }) => error)"
      :key="String(fallo.identificador)" :error="fallo.error" />
  </section>
</template>
