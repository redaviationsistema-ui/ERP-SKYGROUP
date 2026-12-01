<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaListado from '@/compartido/componentes/crud/PaginaListado.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import BusquedaBase from '@/compartido/componentes/filtros/BusquedaBase.vue'
import FiltrosBase from '@/compartido/componentes/filtros/FiltrosBase.vue'
import PaginacionBase from '@/compartido/componentes/paginacion/PaginacionBase.vue'
import { useAutorizacion } from '@/compartido/composables/useAutorizacion'
import { useSesion } from '@/compartido/composables/useSesion'
import { useRecursoInventario } from '../composables/useRecursoInventario'
import { useReferenciasPartes } from '../composables/useFormularioParte'
import { CAMPOS_ORDEN_PARTES, COLUMNAS_PARTES, REQUISITOS_PARTES, filtrosPartes } from '../configuraciones/partes-inventario.configuracion'

const router = useRouter()
const { t } = useI18n()
const { puede } = useAutorizacion()
const { contextoEmpresarial } = useSesion()
const referencias = useReferenciasPartes()
const { disponibilidad, coleccion: consulta } = useRecursoInventario('partes', {
  filtros: filtrosPartes, camposPermitidos: CAMPOS_ORDEN_PARTES, porPagina: 10, busqueda: { debounce: true },
})
const disponible = computed(() => ['configurado', 'demostracion'].includes(disponibilidad.value))
const filtrosAbiertos = ref(false)
const configuracionesFiltros = computed(() => Object.fromEntries(filtrosPartes.map(({ campo }) => [
  campo, {
    claveTitulo: `inventario.partes.campos.${campo}`,
    opciones: referencias[campo]?.opciones.value,
    deshabilitado: referencias[campo] ? !referencias[campo].disponible.value : false,
  },
])))
const tabla = computed(() => ({
  registros: consulta.coleccion.registros.value,
  columnas: COLUMNAS_PARTES,
  ordenamiento: consulta.ordenamiento.ordenamiento.value,
  cargando: consulta.coleccion.cargando.value,
  estado: disponible.value ? consulta.coleccion.estado.value : 'error',
  error: disponible.value ? consulta.coleccion.error.value
    : { tipo: 'disponibilidad', claveMensaje: 'inventario.servicioNoDisponible' },
  permitirReintentar: disponible.value,
}))

function cargar() { if (disponible.value) void consulta.cargar() }
function detalle(id) { void router.push({ name: 'inventario-parte-detalle', params: { id } }) }
watch([disponible, contextoEmpresarial], cargar, { immediate: true })
</script>

<template>
  <PaginaListado data-testid="inventario-seccion-partes" :data-estado-servicio="disponibilidad"
    clave-titulo="inventario.secciones.partes" :descripcion="t('inventario.partes.descripcion')" icono="modulos.inventario"
    :tabla="tabla" @reintentar="cargar" @cambiar-ordenamiento="consulta.cambiarOrdenamiento($event); cargar()">
    <template #acciones>
      <span v-if="disponibilidad === 'demostracion'" role="status">{{ t('inventario.partes.demostracion') }}</span>
      <BotonBase v-if="puede(REQUISITOS_PARTES.crear)" :etiqueta="t('inventario.partes.crear')" icono="agregar"
        :deshabilitado="disponibilidad !== 'demostracion'" @click="router.push({ name: 'inventario-parte-crear' })" />
      <BotonBase :etiqueta="t('filtros.titulo')" icono="filtrar" variante="secundario" apariencia="contorno"
        :deshabilitado="!disponible" :aria-expanded="filtrosAbiertos" @click="filtrosAbiertos = !filtrosAbiertos" />
    </template>
    <template #filtros>
      <BusquedaBase :modelo="consulta.busqueda" :deshabilitado="!disponible" @aplicar="cargar" />
      <FiltrosBase v-model:abierto="filtrosAbiertos" :modelo="consulta.filtros" :configuraciones="configuracionesFiltros"
        :deshabilitado="!disponible" @aplicar="cargar" />
    </template>
    <template #celda-activo="{ registro }">
      {{ t(registro.activo == null ? 'estados.noDisponible' : registro.activo ? 'inventario.partes.activo' : 'inventario.partes.inactivo') }}
    </template>
    <template #acciones-registro="{ identificador }">
      <BotonBase :etiqueta="t('inventario.partes.detalle')" variante="secundario" apariencia="texto" @click="detalle(identificador)" />
    </template>
    <template #paginacion>
      <PaginacionBase v-if="disponible" :modelo="consulta.paginacion" :deshabilitado="consulta.coleccion.cargando.value" @cambiar="cargar" />
    </template>
  </PaginaListado>
</template>
