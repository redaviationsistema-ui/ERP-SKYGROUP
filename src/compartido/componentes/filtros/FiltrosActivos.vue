<script setup>
import { useI18n } from 'vue-i18n'
import BotonBase from '../botones/BotonBase.vue'
import BotonIcono from '../botones/BotonIcono.vue'
import CeldaDatos from '../tablas/CeldaDatos.vue'

const propiedades = defineProps({
  modelo: { type: Object, required: true },
  configuraciones: { type: Object, default: () => ({}) },
  deshabilitado: Boolean,
})
const emitir = defineEmits(['aplicar'])
const { t } = useI18n()
const configuracion = (filtro) => propiedades.configuraciones[filtro.identificador] ?? {}
const etiqueta = (filtro) => configuracion(filtro).claveTitulo ? t(configuracion(filtro).claveTitulo) : filtro.campo
const valores = (valor) => Array.isArray(valor) ? valor : [valor]
const tipo = (filtro) => ({ rangoNumerico: 'numero', rangoFechas: 'fecha' })[filtro.tipo] ?? filtro.tipo

function valorVisible(filtro, valor) {
  const opcion = configuracion(filtro).opciones?.find((opcion) => opcion.valor === valor)
  if (opcion) return opcion.claveTitulo ? t(opcion.claveTitulo) : opcion.etiqueta
  if (valor === null) return t('filtros.nulo')
  if (valor === '') return t('filtros.vacio')
  return valor
}

function quitar(id) {
  if (propiedades.deshabilitado) return
  if (id === undefined) propiedades.modelo.limpiarFiltros()
  else propiedades.modelo.desactivarFiltro(id)
  emitir('aplicar')
}
</script>

<template>
  <section v-if="modelo.tieneFiltros.value" class="filtros-activos" :aria-label="t('filtros.titulo')">
    <span>{{ t('filtros.cantidad', { cantidad: modelo.cantidadFiltrosActivos.value }) }}</span>
    <ul>
      <li v-for="filtro in modelo.filtrosActivos.value" :key="filtro.identificador">
        <span>{{ etiqueta(filtro) }} · {{ t('filtros.operadores.' + filtro.operador) }}</span>
        <template v-if="!configuracion(filtro).sensible && filtro.valor !== undefined">
          <CeldaDatos v-for="(valor, indice) in valores(filtro.valor)" :key="indice" :registro="filtro"
            :columna="{ tipo: valor === null || valor === '' ? 'texto' : tipo(filtro), formato: { moneda: configuracion(filtro).moneda } }"
            :valor="valorVisible(filtro, valor)" />
        </template>
        <BotonIcono icono="cerrar" :etiqueta="t('filtros.quitar', { filtro: etiqueta(filtro) })" :deshabilitado="deshabilitado" @click="quitar(filtro.identificador)" />
      </li>
    </ul>
    <BotonBase :etiqueta="t('acciones.limpiarFiltros')" apariencia="texto" variante="secundario" :deshabilitado="deshabilitado" @click="quitar()" />
  </section>
</template>

<style scoped>
.filtros-activos, .filtros-activos ul, .filtros-activos li { display: flex; flex-wrap: wrap; align-items: center; gap: var(--erp-espacio-2); min-width: 0; }
.filtros-activos ul { list-style: none; margin: 0; padding: 0; }
.filtros-activos li { padding-inline-start: var(--erp-espacio-2); background: var(--erp-color-superficie-secundaria); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-md); overflow-wrap: anywhere; }
</style>
