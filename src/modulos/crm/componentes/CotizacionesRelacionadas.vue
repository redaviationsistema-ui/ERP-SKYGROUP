<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import PaginacionBase from '@/compartido/componentes/paginacion/PaginacionBase.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import { useCotizacionesCrm } from '../composables/useCotizacionesCrm'

const propiedades = defineProps({ campo: { type: String, required: true }, id: { type: [String, Number], required: true } })
const { t } = useI18n()
const relacion = computed(() => ({ campo: propiedades.campo, id: propiedades.id }))
const { consulta, cargar, autorizado, puedeCargar, errorDisponibilidad } = useCotizacionesCrm({ relacion })
const registros = consulta.coleccion.registros
const cargando = consulta.coleccion.cargando
const error = computed(() => errorDisponibilidad.value ?? consulta.coleccion.error.value)
</script>

<template>
  <section v-if="autorizado" :aria-label="t('crm.cotizaciones.relacionadas')">
    <h2>{{ t('crm.cotizaciones.relacionadas') }}</h2>
    <p v-if="cargando" role="status">{{ t('crm.cotizaciones.cargando') }}</p>
    <template v-else-if="error">
      <p role="status">{{ t(error.claveMensaje ?? 'crm.cotizaciones.noDisponible') }}</p>
      <BotonBase v-if="puedeCargar" :etiqueta="t('acciones.reintentar')" variante="secundario" @click="cargar" />
    </template>
    <p v-else-if="!registros.length">{{ t('crm.cotizaciones.sinRelacionadas') }}</p>
    <ul v-else>
      <li v-for="registro in registros" :key="registro.id">
        <RouterLink :to="{ name: 'crm-cotizacion-detalle', params: { id: registro.id } }">{{ registro.folio ?? registro.id }}</RouterLink>
      </li>
    </ul>
    <PaginacionBase v-if="consulta.paginacion.total.value > registros.length" :modelo="consulta.paginacion" :deshabilitado="cargando" @cambiar="cargar" />
  </section>
</template>
