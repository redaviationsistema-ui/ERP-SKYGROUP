<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import BotonIcono from '../botones/BotonIcono.vue'
import { TAMANOS_PAGINA } from '../../contratos/consultas.contratos'

const propiedades = defineProps({
  modelo: { type: Object, required: true },
  tamanos: Array,
  deshabilitado: Boolean,
})
const emitir = defineEmits(['cambiar'])
const { t, n } = useI18n()
const tamanosAdmitidos = computed(() => propiedades.modelo.tamanosPermitidos ?? TAMANOS_PAGINA)
const tamanosElegibles = computed(() => (propiedades.tamanos ?? tamanosAdmitidos.value).filter((valor) => tamanosAdmitidos.value.includes(valor)))
const tamanosVisibles = computed(() => [...new Set([...tamanosElegibles.value, propiedades.modelo.porPagina.value])].sort((a, b) => a - b))
const resumen = computed(() => {
  const { total, desde, hasta } = propiedades.modelo
  if (total.value === undefined) return desde.value != null && hasta.value != null
    ? t('paginacion.rango', { desde: n(desde.value), hasta: n(hasta.value) }) : ''
  if (desde.value == null || hasta.value == null) return t('paginacion.total', { total: n(total.value) })
  return t('tabla.resultados', { desde: n(desde.value), hasta: n(hasta.value), total: n(total.value) })
})

function navegar(operacion) {
  if (!propiedades.deshabilitado && operacion() !== false) emitir('cambiar')
}

function cambiarTamano(valor) {
  if (tamanosElegibles.value.includes(valor) && valor !== propiedades.modelo.porPagina.value) navegar(() => propiedades.modelo.cambiarPorPagina(valor))
}
</script>

<template>
  <nav v-if="modelo.tipo.value !== 'sin-paginacion'" class="paginacion-base" :aria-label="t('paginacion.titulo')">
    <span v-if="resumen" role="status">{{ resumen }}</span>
    <div class="paginacion-base__controles">
      <BotonIcono v-if="modelo.ultimaPagina.value !== undefined" icono="regresar" :etiqueta="t('tabla.primeraPagina')"
        :deshabilitado="deshabilitado || !modelo.tieneAnterior.value" @click="navegar(modelo.primeraPagina)" />
      <BotonIcono icono="regresar" :etiqueta="t('tabla.paginaAnterior')" :deshabilitado="deshabilitado || !modelo.tieneAnterior.value" @click="navegar(modelo.anterior)" />
      <span v-if="modelo.paginaActual.value !== undefined">{{ t('paginacion.pagina', { pagina: n(modelo.paginaActual.value) }) }}</span>
      <BotonIcono icono="siguiente" :etiqueta="t('tabla.paginaSiguiente')" :deshabilitado="deshabilitado || !modelo.tieneSiguiente.value" @click="navegar(modelo.siguiente)" />
      <BotonIcono v-if="modelo.ultimaPagina.value !== undefined" icono="siguiente" :etiqueta="t('tabla.ultimaPagina')"
        :deshabilitado="deshabilitado || !modelo.tieneSiguiente.value" @click="navegar(modelo.ultimaPaginaDisponible)" />
    </div>
    <label>
      {{ t('tabla.registrosPorPagina') }}
      <select :value="modelo.porPagina.value" :disabled="deshabilitado" @change="cambiarTamano(Number($event.target.value))">
        <option v-for="tamano in tamanosVisibles" :key="tamano" :value="tamano" :disabled="!tamanosElegibles.includes(tamano)">{{ n(tamano) }}</option>
      </select>
    </label>
  </nav>
</template>

<style scoped>
.paginacion-base, .paginacion-base__controles, .paginacion-base label { display: flex; flex-wrap: wrap; align-items: center; gap: var(--erp-espacio-2); min-width: 0; }
.paginacion-base { justify-content: space-between; font-size: var(--erp-texto-sm); }
.paginacion-base select { min-height: var(--erp-altura-campo); padding-inline: var(--erp-espacio-2); background: var(--erp-color-superficie); color: var(--erp-color-texto); border: var(--erp-borde-grosor) solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); }
@media (pointer: coarse) { .paginacion-base select { min-height: max(44px, var(--erp-altura-campo)); } }
</style>
