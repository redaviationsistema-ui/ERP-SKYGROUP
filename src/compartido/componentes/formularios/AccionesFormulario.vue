<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import BarraAcciones from '../botones/BarraAcciones.vue'
import BotonBase from '../botones/BotonBase.vue'

const propiedades = defineProps({
  acciones: { type: Object, default: () => ({}) },
  modo: { type: String, default: 'crear' },
  guardadoConfirmado: Boolean,
  guardando: Boolean,
  validando: Boolean,
  deshabilitado: Boolean,
  modificado: Boolean,
})
defineEmits(['cancelar', 'restablecer'])
const { t } = useI18n()
const consulta = computed(() => propiedades.modo === 'consultar')
const ocupado = computed(() => propiedades.guardando || propiedades.validando)
const bloqueado = computed(() => propiedades.deshabilitado || ocupado.value)
const cancelar = computed(() => propiedades.acciones.cancelar)
const restablecer = computed(() => !consulta.value && propiedades.acciones.restablecer)
const guardar = computed(() => !consulta.value && propiedades.acciones.guardar)
</script>

<template>
  <BarraAcciones v-if="cancelar || restablecer || guardar || $slots.adicionales">
    <template v-if="cancelar || restablecer" #secundarias>
      <BotonBase
        v-if="cancelar"
        :etiqueta="t(cancelar.claveEtiqueta || (consulta ? 'acciones.cerrar' : 'acciones.cancelar'))"
        variante="secundario"
        apariencia="contorno"
        :deshabilitado="bloqueado || cancelar.deshabilitado"
        @click="$emit('cancelar')"
      />
      <BotonBase
        v-if="restablecer"
        :etiqueta="t(restablecer.claveEtiqueta || 'acciones.restablecer')"
        variante="secundario"
        apariencia="texto"
        :deshabilitado="bloqueado || !modificado || restablecer.deshabilitado"
        @click="$emit('restablecer')"
      />
    </template>
    <template v-if="guardar || $slots.adicionales" #primarias>
      <slot name="adicionales" :ocupado="ocupado" :modificado="modificado" :modo="modo" />
      <BotonBase
        v-if="guardar"
        tipo="submit"
        :confirmado="guardadoConfirmado && !modificado && !ocupado"
        :etiqueta="t(guardar.claveEtiqueta || (modo === 'editar' ? 'acciones.guardarCambios' : 'acciones.guardar'))"
        :deshabilitado="bloqueado || guardar.deshabilitado || (guardar.requiereCambios && !modificado)"
        :cargando="ocupado"
      />
    </template>
  </BarraAcciones>
</template>
