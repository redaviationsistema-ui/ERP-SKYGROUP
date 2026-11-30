<script setup>
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PaginaEdicion from '@/compartido/componentes/crud/PaginaEdicion.vue'
import { useProteccionFormulario } from '@/compartido/composables/useProteccionFormulario'
import { EmpresaFormularioActualizacionSchema } from '../../contratos/empresas.contratos'
import { useEmpresas } from '../../composables/useEmpresas'
import { empresasFormulario } from '../../configuraciones/empresas-formulario.configuracion'
import { registrarDevolver, useEstadoEmpresas } from './comun'

const ruta = useRoute()
const router = useRouter()
const camposEditables = ['razonSocial', 'nombreComercial', 'identificacionFiscal', 'pais', 'direccion', 'telefono', 'correoElectronico', 'sitioWeb', 'sectorEmpresarial', 'estado', 'responsableComercial', 'observaciones']
const adaptarRegistro = (registro) => ({
  ...Object.fromEntries(camposEditables.filter((campo) => campo !== 'direccion').map((campo) => [campo, registro[campo] ?? ''])),
  direccion: Object.fromEntries(['linea1', 'linea2', 'localidad', 'region', 'codigoPostal', 'pais'].map((campo) => [campo, registro.direccion?.[campo] ?? ''])),
})
const construirPayload = ({ datos }) => Object.fromEntries(camposEditables.filter((campo) => Object.hasOwn(datos, campo)).map((campo) => [campo, datos[campo]]))
const empresa = useEmpresas({ modo: 'formulario', esquema: EmpresaFormularioActualizacionSchema, adaptarRegistro, construirPayload })
const proteccion = useProteccionFormulario(empresa.formulario, { identificarBorrador: (destino) => destino.params.id })
const { demostracion } = useEstadoEmpresas()
const devolver = registrarDevolver(router)
onMounted(() => { void empresa.iniciarEdicion(ruta.params.id).catch(() => {}) })
async function guardar() {
  const respuesta = await empresa.guardar()
  if (respuesta?.datos) await router.push({ name: 'crm-empresa-detalle', params: { id: ruta.params.id } })
}
</script>

<template>
  <PaginaEdicion clave-titulo="crm.empresas.editar.titulo" :configuracion="empresasFormulario" :recurso="empresa" :proteccion="proteccion" :referencia="ruta.params.id" :error-carga="empresa.errorConsulta.value" permitir-reintentar-carga @guardar="guardar" @salir="devolver" @restablecer="empresa.restablecer" @reintentar-carga="empresa.iniciarEdicion(ruta.params.id)">
    <template v-if="demostracion" #encabezado><p class="crm-demostracion" role="status">{{ $t('crm.empresas.demostracion') }}</p></template>
  </PaginaEdicion>
</template>

<style scoped>
.crm-demostracion { width: fit-content; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
</style>
