<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AlertaBase from '../notificaciones/AlertaBase.vue'
import BotonBase from '../botones/BotonBase.vue'
import { obtenerClaveMensajeErrorApi } from '@/servicios/api/errores'

const propiedades = defineProps({
  error: Object,
  titulo: String,
  mensaje: String,
  icono: String,
  permitirReintentar: Boolean,
  permitirCancelar: Boolean,
  cargando: Boolean,
})
const emitir = defineEmits(['reintentar', 'cancelar'])
const { t } = useI18n()
const clave = computed(() => obtenerClaveMensajeErrorApi(propiedades.error))
</script>

<template>
  <AlertaBase
    v-if="clave"
    variante="peligro"
    :titulo="titulo"
    :mensaje="mensaje || t(clave)"
    :icono="icono"
  >
    <template v-if="permitirReintentar || permitirCancelar" #acciones>
      <BotonBase
        v-if="permitirReintentar"
        icono="actualizar"
        :etiqueta="t('acciones.reintentar')"
        :cargando="cargando"
        @click="emitir('reintentar')"
      />
      <BotonBase
        v-if="permitirCancelar"
        variante="secundario"
        apariencia="contorno"
        :etiqueta="t('acciones.cancelar')"
        @click="emitir('cancelar')"
      />
    </template>
  </AlertaBase>
</template>
