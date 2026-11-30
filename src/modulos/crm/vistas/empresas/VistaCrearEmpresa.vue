<script setup>
import { useRouter } from 'vue-router'
import PaginaCreacion from '@/compartido/componentes/crud/PaginaCreacion.vue'
import { useProteccionFormulario } from '@/compartido/composables/useProteccionFormulario'
import { EmpresaFormularioCreacionSchema } from '../../contratos/empresas.contratos'
import { useEmpresas } from '../../composables/useEmpresas'
import { empresasFormulario } from '../../configuraciones/empresas-formulario.configuracion'
import { registrarDevolver, useEstadoEmpresas } from './comun'

const router = useRouter()
const empresa = useEmpresas({ modo: 'formulario', esquema: EmpresaFormularioCreacionSchema, valoresIniciales: {
  razonSocial: '', nombreComercial: '', identificacionFiscal: '', sectorEmpresarial: '', estado: '',
  correoElectronico: '', telefono: '', sitioWeb: '', pais: '', responsableComercial: '', observaciones: '',
  direccion: { linea1: '', region: '', localidad: '', codigoPostal: '' },
} })
const proteccion = useProteccionFormulario(empresa.formulario)
const { demostracion } = useEstadoEmpresas()
const devolver = registrarDevolver(router)
async function guardar() {
  const respuesta = await empresa.guardar()
  if (respuesta?.datos) await router.push({ name: 'crm-empresa-detalle', params: { id: respuesta.datos.id } })
}
</script>

<template>
  <PaginaCreacion clave-titulo="crm.empresas.crear.titulo" :configuracion="empresasFormulario" :formulario="empresa.formulario" :proteccion="proteccion" @guardar="guardar" @salir="devolver" @restablecer="empresa.restablecer">
    <template v-if="demostracion" #encabezado><p class="crm-demostracion" role="status">{{ $t('crm.empresas.demostracion') }}</p></template>
  </PaginaCreacion>
</template>

<style scoped>
.crm-demostracion { width: fit-content; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
</style>
