<script setup>
import { rutasRecursosHistorial } from '../../configuraciones/historial-comercial.configuracion'
import { esIdentificadorRecurso } from '@/compartido/contratos/recursos.contratos'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'

const propiedades = defineProps({ evento: { type: Object, required: true } })
const { t } = useI18n({ useScope: 'global' })
const router = useRouter()
const formatos = useFormatosRegionales()
const legadas = new Set(['empresas', 'clientes', 'contactos', 'prospectos', 'oportunidades'])
const enlace = (relacion) => (propiedades.evento.cotizacion || legadas.has(relacion.tipo))
  && rutasRecursosHistorial[relacion.tipo] && esIdentificadorRecurso(relacion.id)
function abrirDetalle() { void router.push({ name: 'crm-historial-evento', params: { id: propiedades.evento.id } }) }
</script>

<template>
  <article class="evento-comercial" :class="{ 'evento-comercial--programado': evento.programado }">
    <time :datetime="evento.fechaHora">{{ formatos.formatearFechaHora(evento.fechaHora) }}</time>
    <div class="evento-comercial__contenido">
      <h3><RouterLink :to="{ name: 'crm-historial-evento', params: { id: evento.id } }">{{ evento.cotizacion ? `${t(`crm.historial.tipos.${evento.tipo}`)} · ${evento.titulo}` : evento.titulo }}</RouterLink></h3>
      <p v-if="evento.descripcion">{{ evento.descripcion }}</p>
      <p v-if="evento.programado" class="evento-comercial__programado">{{ t('crm.historial.programado') }}</p>
      <p v-if="evento.autor">{{ t('crm.historial.campos.autor') }}: {{ evento.autor.nombre }}</p>
      <p v-if="evento.motivo">{{ t('crm.historial.campos.motivo') }}: {{ evento.motivo }}</p>
      <p v-if="evento.responsable">{{ t('crm.historial.campos.responsable') }}: {{ evento.responsable.nombre }}</p>
      <ul v-if="evento.relaciones.length" class="evento-comercial__relaciones" :aria-label="t('crm.historial.relaciones')">
        <li v-for="relacion in evento.relaciones" :key="`${relacion.tipo}:${relacion.id}`">
          <RouterLink v-if="enlace(relacion)" :to="{ name: rutasRecursosHistorial[relacion.tipo], params: { id: relacion.id } }">{{ relacion.nombre ?? relacion.id }}</RouterLink>
          <span v-else>{{ relacion.nombre ?? relacion.id }}</span>
        </li>
      </ul>
    </div>
    <BotonBase variante="secundario" apariencia="texto" :etiqueta="t('crm.historial.verDetalle')" @click="abrirDetalle" />
  </article>
</template>

<style scoped>
.evento-comercial { display: grid; grid-template-columns: minmax(9rem, auto) minmax(0, 1fr) auto; gap: var(--erp-espacio-3); align-items: start; padding: var(--erp-padding-contenedor); border: 1px solid var(--erp-color-borde); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie); }
.evento-comercial time, .evento-comercial__contenido > p { color: var(--erp-color-texto-secundario); }
.evento-comercial h3, .evento-comercial p { margin: 0; }
.evento-comercial__contenido { display: grid; gap: var(--erp-espacio-2); min-width: 0; }
.evento-comercial__contenido h3 { font-size: var(--erp-texto-base); }
.evento-comercial__contenido a { color: var(--erp-color-primario); }
.evento-comercial__relaciones { display: flex; flex-wrap: wrap; gap: var(--erp-espacio-2); margin: 0; padding: 0; list-style: none; }
.evento-comercial__relaciones li { padding: var(--erp-espacio-1) var(--erp-espacio-2); border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
.evento-comercial__programado { color: var(--erp-color-advertencia) !important; }
@media (max-width: 42rem) { .evento-comercial { grid-template-columns: 1fr; } }
</style>
