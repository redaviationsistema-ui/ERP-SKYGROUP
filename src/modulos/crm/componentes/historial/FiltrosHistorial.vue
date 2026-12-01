<script setup>
import { computed, reactive, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { etiquetaRecursoHistorial, recursosHistorial, tiposEventoHistorial } from '../../configuraciones/historial-comercial.configuracion'
import { EntidadesHistorialComercial } from '../../contratos/historial-comercial.contratos'
import { useDirectorioEjecutivosCotizacion } from '../../composables/useAsignacionesCotizacion'
import { puedeConsultarHistorialCotizacion } from '../../servicios/historial-comercial.servicio'
import { useRelacionesComerciales } from '../../composables/useRelacionesComerciales'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'

const propiedades = defineProps({ valores: { type: Object, required: true }, entidadFija: Boolean, porFolio: Boolean })
const emitir = defineEmits(['filtrar', 'restablecer'])
const { t } = useI18n({ useScope: 'global' })
const relaciones = useRelacionesComerciales({ incluirEmpresas: false, incluirClientes: false, incluirProspectos: false, incluirContactos: false, incluirOportunidades: false, incluirLlamadas: false, incluirSeguimientos: false, incluirActividades: false, incluirResponsables: true })
const directorio = useDirectorioEjecutivosCotizacion({ incluirInactivos: true })
const responsables = computed(() => [...new Map([
  ...relaciones.opcionesResponsables.value,
  ...directorio.ejecutivos.value.map(({ id, nombre }) => ({ valor: String(id), etiqueta: nombre })),
].map((persona) => [persona.valor, persona])).values()])
const entidades = computed(() => EntidadesHistorialComercial.filter((tipo) => tipo !== 'cotizaciones' || puedeConsultarHistorialCotizacion()))
const formulario = reactive({ desde: '', hasta: '', tipo: '', recurso: '', entidadTipo: '', entidadId: '', responsableId: '', search: '' })
watch(() => propiedades.valores, (valores) => Object.assign(formulario, { desde: valores.desde ?? '', hasta: valores.hasta ?? '', tipo: valores.tipo ?? '', recurso: valores.recurso ?? '', entidadTipo: valores.entidadTipo ?? '', entidadId: valores.entidadId ?? '', responsableId: valores.responsableId ?? '', search: (propiedades.porFolio ? valores.folio : valores.search) ?? '' }), { immediate: true, deep: true })
function aplicar() {
  const filtros = Object.fromEntries(Object.entries(formulario).map(([campo, valor]) => [campo, valor || undefined]))
  if (propiedades.porFolio) {
    filtros.folio = filtros.search
    delete filtros.search
  }
  emitir('filtrar', filtros)
}
function limpiar() { Object.assign(formulario, { desde: '', hasta: '', tipo: '', recurso: '', entidadTipo: '', entidadId: '', responsableId: '', search: '' }); emitir('restablecer') }
</script>

<template>
  <form class="filtros-historial" role="search" @submit.prevent="aplicar">
    <label>{{ t(porFolio ? 'crm.historial.cotizacion.buscar' : 'crm.historial.buscar') }}<input v-model="formulario.search" type="search" maxlength="160" /></label>
    <label>{{ t('crm.historial.campos.desde') }}<input v-model="formulario.desde" type="date" /></label>
    <label>{{ t('crm.historial.campos.hasta') }}<input v-model="formulario.hasta" type="date" /></label>
    <label>{{ t('crm.historial.campos.tipo') }}<select v-model="formulario.tipo"><option value="">{{ t('crm.historial.todos') }}</option><option v-for="tipo in tiposEventoHistorial" :key="tipo" :value="tipo">{{ t(`crm.historial.tipos.${tipo}`) }}</option></select></label>
    <label>{{ t('crm.historial.campos.recurso') }}<select v-model="formulario.recurso"><option value="">{{ t('crm.historial.todos') }}</option><option v-for="recurso in recursosHistorial" :key="recurso" :value="recurso">{{ t(etiquetaRecursoHistorial(recurso)) }}</option></select></label>
    <label v-if="!entidadFija">{{ t('crm.historial.campos.entidadTipo') }}<select v-model="formulario.entidadTipo" :required="Boolean(formulario.entidadId)"><option value="">{{ t('crm.historial.todos') }}</option><option v-for="tipo in entidades" :key="tipo" :value="tipo">{{ t(etiquetaRecursoHistorial(tipo)) }}</option></select></label>
    <label v-if="!entidadFija">{{ t('crm.historial.campos.entidadId') }}<input v-model="formulario.entidadId" maxlength="160" :required="Boolean(formulario.entidadTipo)" /></label>
    <label>{{ t('crm.historial.campos.responsableId') }}<select v-model="formulario.responsableId" :disabled="!responsables.length"><option value="">{{ t('crm.historial.todos') }}</option><option v-for="responsable in responsables" :key="responsable.valor" :value="responsable.valor">{{ responsable.etiqueta }}</option></select></label>
    <div class="filtros-historial__acciones"><BotonBase tipo="submit" :etiqueta="t('crm.historial.aplicar')" /><BotonBase variante="secundario" :etiqueta="t('crm.historial.limpiar')" @click="limpiar" /></div>
  </form>
</template>

<style scoped>
.filtros-historial { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: var(--erp-espacio-3); padding: var(--erp-padding-contenedor); border: 1px solid var(--erp-color-borde); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie); }
.filtros-historial label { display: grid; gap: var(--erp-espacio-1); }
.filtros-historial input, .filtros-historial select { min-height: var(--erp-altura-campo); padding: var(--erp-espacio-2); color: var(--erp-color-texto); background: var(--erp-color-superficie); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-sm); }
.filtros-historial__acciones { display: flex; align-items: end; gap: var(--erp-espacio-2); flex-wrap: wrap; }
</style>
