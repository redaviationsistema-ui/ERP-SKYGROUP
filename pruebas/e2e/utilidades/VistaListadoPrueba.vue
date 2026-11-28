<script setup>
import { computed, onScopeDispose, ref } from 'vue'
import PaginaListado from '@/compartido/componentes/crud/PaginaListado.vue'
import BarraHerramientas from '@/compartido/componentes/crud/BarraHerramientas.vue'
import FiltrosBase from '@/compartido/componentes/filtros/FiltrosBase.vue'
import FiltrosActivos from '@/compartido/componentes/filtros/FiltrosActivos.vue'
import PaginacionBase from '@/compartido/componentes/paginacion/PaginacionBase.vue'
import SelectorIdioma from '@/compartido/componentes/navegacion/SelectorIdioma.vue'
import { crearServicioRecurso } from '@/servicios/recursos'
import { useConsultaRecurso } from '@/compartido/composables/useConsultaRecurso'
import { crearSolicitudSimulada } from '../../utilidades/solicitudSimulada'

const datos = [
  { clave: 0, ficha: { nombre: 'Zeta' }, cantidad: 0, activo: false, importe: '9007199254740993.23', fecha: '2026-11-28' },
  { clave: '0', ficha: { nombre: 'Alfa' }, cantidad: null, activo: true, importe: '0.00', fecha: '2026-01-01' },
]
const respuesta = (registros, pagina = 1) => ({
  cuerpo: { data: registros, meta: { current_page: pagina, last_page: 2, total: 30, from: pagina === 1 ? 1 : 26, to: pagina === 1 ? 2 : 27 } },
})
const simulacion = crearSolicitudSimulada({ respuestas: [respuesta(datos), respuesta(datos), { estado: 503 }, respuesta(datos), respuesta(datos, 2), respuesta(datos), respuesta(datos)] })
onScopeDispose(simulacion.restaurar)
const consulta = useConsultaRecurso(crearServicioRecurso({ recurso: 'registros' }), {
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

function actualizarSeleccion(ids) {
  seleccion.limpiarSeleccion()
  ids.forEach(seleccion.seleccionar)
}

function ordenar(campo) {
  ordenamiento.alternarOrdenamiento(campo)
  return consulta.cargar()
}
</script>

<template>
  <main>
    <PaginaListado clave-titulo="tabla.registros" :tabla="tabla"
      @actualizar-seleccion="actualizarSeleccion" @cambiar-ordenamiento="ordenar" @reintentar="consulta.recargar()">
      <template #acciones><SelectorIdioma /></template>
      <template #filtros>
        <BarraHerramientas v-model:filtros-abiertos="abiertos" :busqueda="consulta.busqueda" id-filtros="filtros-listado"
          :cantidad-filtros="consulta.filtros.cantidadFiltrosActivos.value" :cantidad-seleccionada="seleccion.cantidadSeleccionada.value"
          permitir-recargar @buscar="consulta.cargar()" @recargar="consulta.recargar()" />
        <FiltrosBase id="filtros-listado" v-model:abierto="abiertos" :modelo="consulta.filtros" :configuraciones="configuraciones" @aplicar="consulta.cargar()" />
        <FiltrosActivos :modelo="consulta.filtros" :configuraciones="configuraciones" @aplicar="consulta.cargar()" />
      </template>
      <template #celda-nombre="{ valor }"><strong>{{ valor }}</strong></template>
      <template #paginacion>
        <PaginacionBase v-if="coleccion.datos.value" :modelo="consulta.paginacion" :deshabilitado="coleccion.cargando.value" @cambiar="consulta.cargar()" />
        <output data-testid="consultas">{{ simulacion.solicitudes.length }}<template v-if="coleccion.cargando.value">…</template></output>
        <output data-testid="parametros">{{ ultimaConsulta }}</output>
      </template>
    </PaginaListado>
  </main>
</template>
