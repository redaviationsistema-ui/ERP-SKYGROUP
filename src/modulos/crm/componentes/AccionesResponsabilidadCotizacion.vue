<script setup>
import { useI18n } from 'vue-i18n'
import { useEstadoCrm } from '../composables/useEstadoCrm'
import { puedeAsignacionCotizacion } from '../servicios/asignaciones-cotizacion.servicio'

defineProps({ registro: { type: Object, required: true } })
const { t } = useI18n()
const { demostracion } = useEstadoCrm()
</script>

<template>
  <div class="acciones-responsabilidad">
    <RouterLink v-if="demostracion && Object.hasOwn(registro, 'asignacion') && puedeAsignacionCotizacion('consultar')
      && puedeAsignacionCotizacion('ejecutivos') && puedeAsignacionCotizacion(registro.asignacion ? 'reasignar' : 'asignar')"
      :to="{ name: registro.asignacion ? 'crm-cotizacion-reasignar' : 'crm-cotizacion-asignar', params: { id: registro.id } }">
      {{ t(registro.asignacion ? 'crm.asignacionesCotizacion.reasignar' : 'crm.asignacionesCotizacion.asignar') }}
    </RouterLink>
    <RouterLink v-if="puedeAsignacionCotizacion('historial')"
      :to="{ name: 'crm-cotizacion-historial-asignaciones', params: { id: registro.id } }">
      {{ t('crm.asignacionesCotizacion.historial') }}
    </RouterLink>
  </div>
</template>

<style scoped>
.acciones-responsabilidad { display: flex; flex-wrap: wrap; align-items: center; gap: var(--erp-espacio-2); }
</style>
