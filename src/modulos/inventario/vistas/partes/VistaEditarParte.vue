<script setup>
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaEdicion from '@/compartido/componentes/crud/PaginaEdicion.vue'
import { useNotificaciones } from '@/compartido/composables/useNotificaciones'
import { useProteccionFormulario } from '@/compartido/composables/useProteccionFormulario'
import { useSesion } from '@/compartido/composables/useSesion'
import { esIdentificadorRecurso } from '@/compartido/contratos/recursos.contratos'
import { useFormularioParte } from '../../composables/useFormularioParte'

const ruta = useRoute()
const router = useRouter()
const { t } = useI18n()
const { contextoEmpresarial } = useSesion()
const { notificarExito } = useNotificaciones()
const { recurso, configuracion, puedeGuardar, errorNoDisponible } = useFormularioParte()
const proteccion = useProteccionFormulario(recurso.formulario, { identificarBorrador: (destino) => destino.params.id })
const idValido = computed(() => esIdentificadorRecurso(ruta.params.id))
const errorCarga = computed(() => {
  if (!puedeGuardar.value) return errorNoDisponible
  return idValido.value ? recurso.errorConsulta.value : { tipo: 'noEncontrado', claveMensaje: 'errores.api.recursoNoEncontrado' }
})
const destino = computed(() => ({ name: 'inventario-parte-detalle', params: { id: ruta.params.id } }))

function cargar() {
  if (puedeGuardar.value && idValido.value && ruta.name === 'inventario-parte-editar') void recurso.iniciarEdicion(ruta.params.id)
}
watch([() => ruta.params.id, contextoEmpresarial, puedeGuardar], cargar, { immediate: true })

async function guardar() {
  if (!puedeGuardar.value || recurso.modo.value !== 'editar' || recurso.identificador.value !== ruta.params.id) return
  const respuesta = await recurso.guardar()
  if (!respuesta?.datos) return
  notificarExito({ mensaje: t('inventario.partes.guardada') })
  await router.push({ name: 'inventario-parte-detalle', params: { id: respuesta.datos.id } })
}
</script>

<template>
  <PaginaEdicion clave-titulo="inventario.partes.editar" :configuracion="configuracion" :recurso="recurso" :proteccion="proteccion"
    :referencia="ruta.params.id" :error-carga="errorCarga" :acciones="{ guardar: { deshabilitado: !puedeGuardar } }"
    :permitir-reintentar-carga="puedeGuardar && idValido" @guardar="guardar" @salir="router.push(destino)"
    @restablecer="cargar" @reintentar-carga="cargar">
    <template v-if="puedeGuardar" #encabezado><span role="status">{{ t('inventario.partes.demostracion') }}</span></template>
  </PaginaEdicion>
</template>
