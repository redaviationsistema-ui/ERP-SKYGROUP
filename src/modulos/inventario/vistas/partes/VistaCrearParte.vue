<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaCreacion from '@/compartido/componentes/crud/PaginaCreacion.vue'
import { useNotificaciones } from '@/compartido/composables/useNotificaciones'
import { useProteccionFormulario } from '@/compartido/composables/useProteccionFormulario'
import { useFormularioParte } from '../../composables/useFormularioParte'

const router = useRouter()
const { t } = useI18n()
const { notificarExito } = useNotificaciones()
const { recurso, configuracion, puedeGuardar, errorNoDisponible } = useFormularioParte()
const proteccion = useProteccionFormulario(recurso.formulario)
const errorCarga = computed(() => puedeGuardar.value ? undefined : errorNoDisponible)

async function guardar() {
  if (!puedeGuardar.value) return
  const respuesta = await recurso.guardar()
  if (!respuesta?.datos) return
  notificarExito({ mensaje: t('inventario.partes.guardada') })
  await router.push({ name: 'inventario-parte-detalle', params: { id: respuesta.datos.id } })
}
</script>

<template>
  <PaginaCreacion clave-titulo="inventario.partes.crear" :configuracion="configuracion" :formulario="recurso.formulario"
    :proteccion="proteccion" :error-carga="errorCarga" :error-guardado="recurso.errorGuardado.value"
    :acciones="{ guardar: { deshabilitado: !puedeGuardar } }" @guardar="guardar"
    @salir="router.push({ name: 'inventario-partes' })" @restablecer="recurso.restablecer">
    <template v-if="puedeGuardar" #encabezado><span role="status">{{ t('inventario.partes.demostracion') }}</span></template>
  </PaginaCreacion>
</template>
