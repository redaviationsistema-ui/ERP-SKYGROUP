<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import PaginaCreacion from '@/compartido/componentes/crud/PaginaCreacion.vue'
import { useProteccionFormulario } from '@/compartido/composables/useProteccionFormulario'
import { useLineasNegocio } from '../../composables/useLineasNegocio'
import { useEstadoCrm } from '../../composables/useEstadoCrm'
import { LineaNegocioFormularioCreacionSchema } from '../../contratos/lineas-negocio.contratos'
import { lineasNegocioFormulario } from '../../configuraciones/lineas-negocio.configuracion'
import { servicioLineasNegocio } from '../../servicios'

const router = useRouter()
const { demostracion } = useEstadoCrm()
const disponible = computed(() => demostracion.value || servicioLineasNegocio.disponible)
const linea = useLineasNegocio({
  modo: 'formulario',
  esquema: LineaNegocioFormularioCreacionSchema,
  valoresIniciales: { codigo: '', nombre: '', descripcion: '', grupo: '', orden: 120, activo: true },
})
const proteccion = useProteccionFormulario(linea.formulario)
const errorCarga = computed(() => !disponible.value
  ? { tipo: 'disponibilidad', claveMensaje: 'crm.lineasNegocio.noDisponible' }
  : undefined)

async function guardar() {
  const respuesta = await linea.guardar()
  if (respuesta?.datos) await router.push({ name: 'crm-linea-negocio-detalle', params: { id: respuesta.datos.id } })
}
function salir() { void router.push({ name: 'crm-lineas-negocio' }) }
</script>

<template>
  <PaginaCreacion
    clave-titulo="crm.lineasNegocio.crear.titulo"
    :configuracion="lineasNegocioFormulario"
    :formulario="linea.formulario"
    :proteccion="proteccion"
    :error-carga="errorCarga"
    :error-guardado="linea.errorGuardado.value"
    :acciones="{ guardar: { deshabilitado: !disponible } }"
    @guardar="guardar"
    @salir="salir"
    @restablecer="linea.restablecer"
  >
    <template v-if="demostracion" #encabezado><p class="linea-negocio__demo" role="status">{{ $t('crm.empresas.demostracion') }}</p></template>
  </PaginaCreacion>
</template>

<style scoped>
.linea-negocio__demo { width: fit-content; padding: var(--erp-espacio-1) var(--erp-espacio-2); border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
</style>
