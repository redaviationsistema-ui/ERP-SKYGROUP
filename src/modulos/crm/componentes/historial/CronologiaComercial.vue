<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import EventoComercial from './EventoComercial.vue'

const propiedades = defineProps({ eventos: { type: Array, default: () => [] } })
const { t } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const grupos = computed(() => {
  const zona = formatos.zonaHorariaActiva.value || 'UTC'
  const porFecha = new Map()
  for (const evento of propiedades.eventos) {
    const clave = new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(evento.fechaHora))
    if (!porFecha.has(clave)) porFecha.set(clave, [])
    porFecha.get(clave).push(evento)
  }
  return [...porFecha.entries()].sort(([fechaA], [fechaB]) => fechaB.localeCompare(fechaA)).map(([fecha, eventos]) => ({
    fecha,
    etiqueta: formatos.formatearFechaLarga(`${fecha}T12:00:00`),
    eventos: eventos.sort((a, b) => Date.parse(b.fechaHora) - Date.parse(a.fechaHora) || b.id.localeCompare(a.id)),
  }))
})
</script>

<template>
  <div class="cronologia-comercial" :aria-label="t('crm.historial.cronologia')">
    <section v-for="grupo in grupos" :key="grupo.fecha" class="cronologia-comercial__grupo" :aria-labelledby="`historial-${grupo.fecha}`">
      <h2 :id="`historial-${grupo.fecha}`">{{ grupo.etiqueta }}</h2>
      <EventoComercial v-for="evento in grupo.eventos" :key="evento.id" :evento="evento" />
    </section>
  </div>
</template>

<style scoped>
.cronologia-comercial, .cronologia-comercial__grupo { display: grid; gap: var(--erp-espacio-3); }
.cronologia-comercial__grupo h2 { margin: 0; font-size: var(--erp-texto-lg); }
</style>
