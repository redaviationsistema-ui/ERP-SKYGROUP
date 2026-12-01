<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AccionesResponsabilidadCotizacion from '../../componentes/AccionesResponsabilidadCotizacion.vue'
import { useDirectorioEjecutivosCotizacion } from '../../composables/useAsignacionesCotizacion'
import { puedeAsignacionCotizacion } from '../../servicios/asignaciones-cotizacion.servicio'
import { columnasResponsabilidad } from '../../configuraciones/asignaciones-cotizacion.configuracion'
import PaginaListado from '@/compartido/componentes/crud/PaginaListado.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import EntradaTexto from '@/compartido/componentes/formularios/EntradaTexto.vue'
import FiltrosBase from '@/compartido/componentes/filtros/FiltrosBase.vue'
import PaginacionBase from '@/compartido/componentes/paginacion/PaginacionBase.vue'
import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import { useCotizacionesCrm } from '../../composables/useCotizacionesCrm'
import { useCatalogoLineasSolicitud } from '../../composables/useCatalogoLineasSolicitud'
import { columnasCotizaciones, filtrosCotizaciones, PERMISOS_COTIZACIONES, requisitosCotizacion } from '../../configuraciones/cotizaciones-crm.configuracion'

const props = defineProps({ coleccion: { type: String, default: 'general' } })
const { t } = useI18n()
const { consulta, cargar, puedeCargar, errorDisponibilidad } = useCotizacionesCrm({ coleccion: props.coleccion })
const catalogo = useCatalogoLineasSolicitud({ incluirInactivas: true })
const directorio = props.coleccion === 'asignaciones' ? useDirectorioEjecutivosCotizacion({ incluirInactivos: true }) : null
const titulo = props.coleccion === 'general' ? 'crm.secciones.cotizaciones.titulo'
  : `crm.asignacionesCotizacion.${props.coleccion}`
const verResponsable = computed(() => props.coleccion !== 'general' || puedeAsignacionCotizacion('consultar'))
const abierto = ref(false)
const buscaPartidas = computed(() => props.coleccion === 'general' && autorizarEnSesionActual(requisitosCotizacion(PERMISOS_COTIZACIONES.partidas)))
const configuraciones = computed(() => ({
  ...Object.fromEntries(filtrosCotizaciones.map(({ campo }) => [campo, { claveTitulo: `crm.cotizaciones.campos.${campo}` }])),
  lineaNegocioId: { claveTitulo: 'crm.cotizaciones.campos.lineaNegocioId', opciones: catalogo.lineas.value.map(({ id, nombre }) => ({ valor: id, etiqueta: nombre })) },
  responsableId: { claveTitulo: 'crm.asignacionesCotizacion.responsable', opciones: directorio?.ejecutivos.value.map(({ id, nombre }) => ({ valor: id, etiqueta: nombre })) ?? [] },
  estadoAsignacion: { claveTitulo: 'crm.asignacionesCotizacion.estado', opciones: ['vigente', 'sinAsignar'].map((valor) => ({ valor, claveTitulo: `crm.asignacionesCotizacion.${valor}` })) },
  vinculacion: { claveTitulo: 'crm.cotizaciones.campos.vinculos', opciones: ['vinculada', 'disponible'].map((valor) => ({ valor, claveTitulo: `crm.cotizaciones.${valor}` })) },
}))
const tabla = computed(() => ({
  columnas: verResponsable.value ? [...columnasCotizaciones, ...columnasResponsabilidad] : columnasCotizaciones,
  registros: consulta.coleccion.registros.value,
  error: errorDisponibilidad.value ?? consulta.coleccion.error.value,
  estado: errorDisponibilidad.value ? 'error' : consulta.coleccion.estado.value,
  cargando: consulta.coleccion.cargando.value,
  ordenar: true, ordenamiento: consulta.ordenamiento.ordenamiento.value,
  permitirReintentar: puedeCargar.value,
}))
</script>

<template>
  <PaginaListado :clave-titulo="titulo" :tabla="tabla"
    @cambiar-ordenamiento="consulta.cambiarOrdenamiento($event); cargar()" @reintentar="cargar">
    <template #acciones>
      <BotonBase :etiqueta="t('filtros.titulo')" :aria-expanded="abierto" :deshabilitado="!puedeCargar"
        variante="secundario" icono="filtrar" @click="abierto = !abierto" />
    </template>
    <template #filtros>
      <EntradaTexto :etiqueta="t(buscaPartidas ? 'crm.cotizaciones.buscarConPartidas' : 'crm.cotizaciones.buscar')"
        tipo="busqueda" :deshabilitado="!puedeCargar" :model-value="consulta.busqueda.termino.value"
        @update:model-value="consulta.busqueda.establecerTermino($event ?? '')" />
      <FiltrosBase v-model:abierto="abierto" :modelo="consulta.filtros" :configuraciones="configuraciones"
        :deshabilitado="!puedeCargar" @aplicar="cargar" />
    </template>
    <template #celda-folio="{ registro }">
      <RouterLink v-if="autorizarEnSesionActual(requisitosCotizacion(PERMISOS_COTIZACIONES.consultar))" :to="{ name: 'crm-cotizacion-detalle', params: { id: registro.id } }">{{ registro.folio || registro.id }}</RouterLink>
      <span v-else>{{ registro.folio || registro.id }}</span>
      <AccionesResponsabilidadCotizacion v-if="!verResponsable" :registro="registro" />
    </template>
    <template #celda-vinculos="{ registro }">
      {{ t(Object.keys(registro.vinculos).length ? 'crm.cotizaciones.vinculada' : 'crm.cotizaciones.disponible') }}
    </template>
    <template #celda-responsable="{ registro }">{{ registro.asignacion?.ejecutivo.nombre ?? '—' }}</template>
    <template #celda-estadoAsignacion="{ registro }">
      <span>{{ t(registro.asignacion ? 'crm.asignacionesCotizacion.vigente' : 'crm.asignacionesCotizacion.sinAsignar') }}</span>
      <AccionesResponsabilidadCotizacion :registro="registro" />
    </template>
    <template #paginacion>
      <PaginacionBase v-if="puedeCargar" :modelo="consulta.paginacion" :deshabilitado="tabla.cargando" @cambiar="cargar" />
    </template>
  </PaginaListado>
</template>
