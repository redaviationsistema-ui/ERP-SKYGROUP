<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import NavegacionCategorias from '@/compartido/componentes/navegacion/NavegacionCategorias.vue'
import { useAutorizacion } from '@/compartido/composables/useAutorizacion'
import { ACCESOS_CRM, GRUPOS_CRM, SECCIONES_CRM } from '../configuraciones/crm.configuracion'
import { useEstadoCrm } from '../composables/useEstadoCrm'

const router = useRouter()
const { t } = useI18n()
const { puede } = useAutorizacion()
const { demostracion } = useEstadoCrm()
const enlaces = computed(() => [
  ...SECCIONES_CRM.map((seccion) => ({ ...seccion, claveTitulo: `${seccion.clave}.titulo` })),
  ...ACCESOS_CRM,
].flatMap((seccion) => {
  if (!router.hasRoute(seccion.nombreRuta) || (seccion.soloDemostracion && !demostracion.value)) return []
  const destino = router.resolve({ name: seccion.nombreRuta })
  return puede(destino.meta.requisitosAutorizacion) ? [{ ...seccion, ruta: destino.path }] : []
}))
const grupos = computed(() => GRUPOS_CRM.map((grupo) => ({
  id: grupo,
  titulo: t(`crm.grupos.${grupo}`),
  secciones: enlaces.value.filter((seccion) => seccion.grupo === grupo).sort((a, b) => a.orden - b.orden)
    .map((seccion) => ({ ...seccion, titulo: t(seccion.claveTitulo) })),
})).filter(({ secciones }) => secciones.length))
</script>

<template>
  <NavegacionCategorias class="navegacion-secciones-crm" :etiqueta="t('crm.navegacion')" :grupos="grupos" />
</template>
