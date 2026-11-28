<script setup>
import { computed, onScopeDispose, ref, watch } from 'vue'
import { AxiosError } from 'axios'
import PaginaListado from '@/compartido/componentes/crud/PaginaListado.vue'
import BarraHerramientas from '@/compartido/componentes/crud/BarraHerramientas.vue'
import FiltrosBase from '@/compartido/componentes/filtros/FiltrosBase.vue'
import FiltrosActivos from '@/compartido/componentes/filtros/FiltrosActivos.vue'
import PaginacionBase from '@/compartido/componentes/paginacion/PaginacionBase.vue'
import SelectorIdioma from '@/compartido/componentes/navegacion/SelectorIdioma.vue'
import AccionesRegistro from '@/compartido/componentes/crud/AccionesRegistro.vue'
import AccionesMasivas from '@/compartido/componentes/crud/AccionesMasivas.vue'
import ConfirmacionAccion from '@/compartido/componentes/crud/ConfirmacionAccion.vue'
import ResultadoAccionMasiva from '@/compartido/componentes/crud/ResultadoAccionMasiva.vue'
import EstadoError from '@/compartido/componentes/estados/EstadoError.vue'
import { crearServicioRecurso } from '@/servicios/recursos'
import { useConsultaRecurso } from '@/compartido/composables/useConsultaRecurso'
import { useAccionesRecurso } from '@/compartido/composables/useAccionesRecurso'
import { useAccionesMasivas } from '@/compartido/composables/useAccionesMasivas'
import { useMutacionesRecurso } from '@/compartido/composables/useMutacionesRecurso'
import { clienteApi } from '@/servicios/api/cliente'
import { crearSolicitudSimulada } from '../../utilidades/solicitudSimulada'
import { criteriosListadoPrueba } from './criteriosListadoPrueba'

const datos = [
  { clave: 0, ficha: { nombre: 'Zeta' }, cantidad: 0, activo: false, importe: '9007199254740993.23', fecha: '2026-11-28' },
  { clave: '0', ficha: { nombre: 'Alfa' }, cantidad: null, activo: true, importe: '0.00', fecha: '2026-01-01' },
]
const respuesta = (registros, pagina = 1) => ({
  cuerpo: { data: registros, meta: { current_page: pagina, last_page: 2, total: 30, from: pagina === 1 ? 1 : 26, to: pagina === 1 ? 2 : 27 } },
})
const simulacion = crearSolicitudSimulada({ respuestas: [respuesta(datos), respuesta(datos), { estado: 503 }, respuesta(datos), respuesta(datos, 2), respuesta(datos), respuesta(datos)] })
onScopeDispose(simulacion.restaurar)
const eliminaciones = ref([])
const adaptadorListado = clienteApi.defaults.adapter
clienteApi.defaults.adapter = async (config) => {
  if (config.method?.toLowerCase() === 'delete') {
    const id = decodeURIComponent(config.url.split('/').at(-1))
    eliminaciones.value = [...eliminaciones.value, id]
    const fallo = new URL(window.location.href).searchParams.get('eliminar')
    if (fallo === 'conflicto') {
      const respuestaError = { data: {}, status: 409, statusText: 'Conflict', headers: {}, config, request: {} }
      throw new AxiosError('Conflict', 'ERR_BAD_RESPONSE', config, {}, respuestaError)
    }
    if (fallo === 'prohibido') {
      const respuestaError = { data: {}, status: 403, statusText: 'Forbidden', headers: {}, config, request: {} }
      throw new AxiosError('Forbidden', 'ERR_BAD_RESPONSE', config, {}, respuestaError)
    }
    return { data: null, status: 204, statusText: 'No Content', headers: {}, config, request: {} }
  }
  return adaptadorListado(config)
}
const servicio = crearServicioRecurso({ recurso: 'registros' })
const consulta = useConsultaRecurso(servicio, {
  busqueda: { debounce: true },
  filtros: [
    { identificador: 'cantidad', campo: 'cantidad', tipo: 'numero' },
    { identificador: 'activo', campo: 'activo', tipo: 'booleano' },
    { identificador: 'rango', campo: 'rango', tipo: 'rangoNumerico' },
  ],
  serializarParametros: ({ paginacion, filtros, busqueda, ordenamiento }) => ({
    page: paginacion.pagina, per_page: paginacion.porPagina, search: busqueda || undefined,
    sort: ordenamiento.map(({ campo, direccion }) => (direccion === 'desc' ? '-' : '') + campo).join(',') || undefined,
    filter: filtros.length ? Object.fromEntries(filtros.map(({ campo, valor }) => [campo, valor])) : undefined,
  }),
  camposPermitidos: ['ficha.nombre'], propiedadIdentificador: 'clave',
})
const { coleccion, seleccion, ordenamiento } = consulta
const mutaciones = useMutacionesRecurso(servicio)
const accionesIndividuales = useAccionesRecurso(servicio, {
  recargar: () => consulta.recargar(),
  actualizarSeleccion: seleccion.limpiarSeleccion,
})
const confirmacionMasiva = ref(false)
const idsMasivos = ref([])
const accionesMasivas = useAccionesMasivas({
  individualesExplicitas: true,
  ejecutarIndividual: async (id) => {
    const respuesta = await mutaciones.eliminar(id)
    if (!respuesta) return mutaciones.incertidumbre.value
      ? { incierto: true } : undefined
    return mutaciones.incertidumbre.value ? { incierto: true } : { confirmado: true }
  },
  recargar: () => consulta.recargar(),
})
const abiertos = ref(false)
const configuraciones = {
  cantidad: { claveTitulo: 'tabla.cantidad' }, activo: { claveTitulo: 'tabla.estado' }, rango: { claveTitulo: 'tabla.total' },
}
const ultimaConsulta = computed(() => {
  // El estado reactivo marca cuándo leer el registro de llamadas del adaptador.
  if (coleccion.estado.value === 'inactivo') return ''
  return JSON.stringify(simulacion.solicitudes.at(-1)?.parametros ?? {})
})
const columnas = [
  { identificador: 'nombre', campo: 'ficha.nombre', claveTitulo: 'tabla.nombre', ordenable: true, anchoMinimo: '13rem' },
  { identificador: 'cantidad', campo: 'cantidad', claveTitulo: 'tabla.cantidad', tipo: 'numero' },
  { identificador: 'activo', campo: 'activo', claveTitulo: 'tabla.estado', tipo: 'booleano' },
  { identificador: 'importe', campo: 'importe', claveTitulo: 'tabla.importe', tipo: 'moneda', formato: { moneda: 'USD' }, anchoMinimo: '15rem' },
  { identificador: 'fecha', campo: 'fecha', claveTitulo: 'tabla.fecha', tipo: 'fecha', anchoMinimo: '10rem' },
]
const tabla = computed(() => ({
  registros: coleccion.registros.value, estado: coleccion.estado.value, error: coleccion.error.value,
  seleccionados: seleccion.seleccionados.value, ordenamiento: ordenamiento.ordenamiento.value,
  propiedadIdentificador: 'clave', modoSeleccion: 'multiple', permitirReintentar: true, columnas,
}))

if (criteriosListadoPrueba.busqueda) {
  consulta.busqueda.establecerTermino(criteriosListadoPrueba.busqueda)
  consulta.busqueda.aplicarBusqueda()
}
if (criteriosListadoPrueba.filtros.length) {
  consulta.filtros.establecerFiltros(criteriosListadoPrueba.filtros)
}
if (criteriosListadoPrueba.ordenamiento.length) {
  consulta.ordenamiento.establecerOrdenamiento(criteriosListadoPrueba.ordenamiento)
}
if (criteriosListadoPrueba.pagina > 1) {
  consulta.paginacion.establecerPagina(criteriosListadoPrueba.pagina)
}

watch(() => JSON.stringify([
  consulta.busqueda.terminoAplicado.value,
  consulta.filtros.obtenerFiltrosActivos(),
  consulta.ordenamiento.ordenamiento.value,
  consulta.paginacion.navegacion.value,
]), () => {
  criteriosListadoPrueba.busqueda = consulta.busqueda.terminoAplicado.value
  criteriosListadoPrueba.filtros = consulta.filtros.obtenerFiltrosActivos()
  criteriosListadoPrueba.ordenamiento = [...consulta.ordenamiento.ordenamiento.value]
  const navegacion = consulta.paginacion.navegacion.value
  criteriosListadoPrueba.pagina = navegacion.pagina
  criteriosListadoPrueba.porPagina = navegacion.porPagina
  criteriosListadoPrueba.modo = navegacion.modo
}, { flush: 'sync' })

function actualizarSeleccion(ids) {
  seleccion.limpiarSeleccion()
  ids.forEach(seleccion.seleccionar)
}

function ordenar(campo) {
  ordenamiento.alternarOrdenamiento(campo)
  return consulta.cargar()
}

function abrirCreacion() {
  window.location.hash = '#/registros/nuevo?despues=detalle'
}

function seleccionarAccionIndividual(alcance) {
  if (alcance.accionId === 'eliminar') {
    accionesIndividuales.solicitar({
      id: 'eliminar',
      tipo: 'individual',
      confirmar: true,
    }, alcance.registro, alcance.identificador)
  }
}

function solicitarEliminacionMasiva(ids) {
  idsMasivos.value = [...ids]
  confirmacionMasiva.value = true
}

async function confirmarEliminacionMasiva() {
  confirmacionMasiva.value = false
  await accionesMasivas.ejecutar(idsMasivos.value, { id: 'eliminar', tipo: 'masiva' })
  seleccion.limpiarSeleccion()
}
</script>

<template>
  <div>
    <PaginaListado clave-titulo="tabla.registros" :tabla="tabla"
      @actualizar-seleccion="actualizarSeleccion" @cambiar-ordenamiento="ordenar" @reintentar="consulta.recargar()">
      <template #acciones>
        <button type="button" @click="abrirCreacion">Crear registro</button>
        <SelectorIdioma />
      </template>
      <template #filtros>
        <BarraHerramientas v-model:filtros-abiertos="abiertos" :busqueda="consulta.busqueda" id-filtros="filtros-listado"
          :cantidad-filtros="consulta.filtros.cantidadFiltrosActivos.value" :cantidad-seleccionada="seleccion.cantidadSeleccionada.value"
          permitir-recargar @buscar="consulta.cargar()" @recargar="consulta.recargar()" />
        <FiltrosBase id="filtros-listado" v-model:abierto="abiertos" :modelo="consulta.filtros" :configuraciones="configuraciones" @aplicar="consulta.cargar()" />
        <FiltrosActivos :modelo="consulta.filtros" :configuraciones="configuraciones" @aplicar="consulta.cargar()" />
      </template>
      <template #celda-nombre="{ valor }"><strong>{{ valor }}</strong></template>
      <template #acciones-registro="{ registro, identificador }">
        <AccionesRegistro :registro="registro" :identificador="identificador" presentar="menu"
          :acciones="[{ id: 'eliminar', claveEtiqueta: 'acciones.eliminar', icono: 'eliminar', tipo: 'individual', confirmar: true }]"
          @seleccionar="seleccionarAccionIndividual" />
      </template>
      <template #paginacion>
        <PaginacionBase v-if="coleccion.datos.value" :modelo="consulta.paginacion" :deshabilitado="coleccion.cargando.value" @cambiar="consulta.cargar()" />
        <output data-testid="consultas">{{ simulacion.solicitudes.length }}<template v-if="coleccion.cargando.value">…</template></output>
        <output data-testid="parametros">{{ ultimaConsulta }}</output>
        <output data-testid="eliminaciones">{{ eliminaciones.join(',') }}</output>
      </template>
      <template #default>
        <AccionesMasivas :seleccionados="seleccion.seleccionados.value" eliminar-seleccionados
          :ejecutando="accionesMasivas.ejecutando.value" @eliminar="solicitarEliminacionMasiva"
          @limpiar="seleccion.limpiarSeleccion" />
        <ResultadoAccionMasiva :resultado="accionesMasivas.resultado.value"
          :ejecutando="accionesMasivas.ejecutando.value" :detenido="accionesMasivas.detenido.value"
          :procesando="accionesMasivas.procesando.value" />
        <ConfirmacionAccion
          :model-value="accionesIndividuales.confirmacionAbierta.value"
          :accion="accionesIndividuales.accionSolicitada.value"
          :identificador="accionesIndividuales.identificador.value"
          :ejecutando="accionesIndividuales.ejecutando.value"
          @confirmar="accionesIndividuales.confirmar"
          @cancelar="accionesIndividuales.cancelar"
          @update:model-value="(valor) => !valor && accionesIndividuales.cancelar()" />
        <ConfirmacionAccion
          :model-value="confirmacionMasiva"
          :identificadores="idsMasivos"
          :ejecutando="accionesMasivas.ejecutando.value"
          @confirmar="confirmarEliminacionMasiva"
          @cancelar="confirmacionMasiva = false"
          @update:model-value="(valor) => { confirmacionMasiva = valor }" />
        <EstadoError v-if="accionesIndividuales.error.value"
          :error="accionesIndividuales.error.value" />
      </template>
    </PaginaListado>
  </div>
</template>
