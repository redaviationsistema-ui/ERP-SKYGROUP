<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PaginaEdicion from '@/compartido/componentes/crud/PaginaEdicion.vue'
import { useProteccionFormulario } from '@/compartido/composables/useProteccionFormulario'
import { useLineasNegocio } from '../../composables/useLineasNegocio'
import { useEstadoCrm } from '../../composables/useEstadoCrm'
import { LineaNegocioFormularioActualizacionSchema } from '../../contratos/lineas-negocio.contratos'
import { lineasNegocioFormulario } from '../../configuraciones/lineas-negocio.configuracion'
import { servicioLineasNegocio } from '../../servicios'

const ruta = useRoute()
const router = useRouter()
const { demostracion } = useEstadoCrm()
const disponible = computed(() => demostracion.value || servicioLineasNegocio.disponible)
const linea = useLineasNegocio({
  modo: 'formulario',
  esquema: LineaNegocioFormularioActualizacionSchema,
  metodoEdicion: 'patch',
  valoresIniciales: { codigo: '', nombre: '', descripcion: '', grupo: '', orden: 0 },
  adaptarRegistro: (registro) => ({
    codigo: registro.codigo,
    nombre: registro.nombre,
    descripcion: registro.descripcion ?? '',
    grupo: registro.grupo,
    orden: registro.orden,
  }),
  construirPayload: ({ datos }) => ({
    codigo: datos.codigo,
    nombre: datos.nombre,
    descripcion: datos.descripcion === '' ? null : datos.descripcion,
    grupo: datos.grupo,
    orden: datos.orden,
  }),
})
const proteccion = useProteccionFormulario(linea.formulario, { identificarBorrador: (destino) => destino.params.id })
const errorCarga = computed(() => !disponible.value
  ? { tipo: 'disponibilidad', claveMensaje: 'crm.lineasNegocio.noDisponible' }
  : linea.errorConsulta.value)

onMounted(() => { if (disponible.value) void linea.iniciarEdicion(ruta.params.id).catch(() => {}) })
async function guardar() {
  const respuesta = await linea.guardar()
  if (respuesta?.datos) await router.push({ name: 'crm-linea-negocio-detalle', params: { id: ruta.params.id } })
}
function salir() { void router.push({ name: 'crm-linea-negocio-detalle', params: { id: ruta.params.id } }) }
</script>

<template>
  <PaginaEdicion
    clave-titulo="crm.lineasNegocio.editar.titulo"
    :configuracion="lineasNegocioFormulario"
    :recurso="linea"
    :proteccion="proteccion"
    :referencia="ruta.params.id"
    :error-carga="errorCarga"
    :acciones="{ guardar: { deshabilitado: !disponible } }"
    permitir-reintentar-carga
    @guardar="guardar"
    @salir="salir"
    @restablecer="linea.restablecer"
    @reintentar-carga="linea.iniciarEdicion(ruta.params.id)"
  >
    <template v-if="demostracion" #encabezado><p class="linea-negocio__demo" role="status">{{ $t('crm.empresas.demostracion') }}</p></template>
  </PaginaEdicion>
</template>

<style scoped>
.linea-negocio__demo { width: fit-content; padding: var(--erp-espacio-1) var(--erp-espacio-2); border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
</style>
