<script setup>
import { computed, nextTick, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ModalBase from './ModalBase.vue'
import BotonBase from '../botones/BotonBase.vue'
import { MOTIVOS_CIERRE } from '../../contratos/interacciones.contratos'
import { VARIANTES_COMPONENTES } from '../../contratos/componentes.contratos'

const propiedades = defineProps({
  modelValue: Boolean,
  titulo: String,
  mensaje: String,
  descripcion: String,
  variante: { type: String, default: 'primario', validator: (valor) => VARIANTES_COMPONENTES.includes(valor) },
  icono: String,
  etiquetaConfirmar: String,
  etiquetaCancelar: String,
  cargando: Boolean,
  deshabilitarConfirmacion: Boolean,
  bloquearCierre: Boolean,
})
const emitir = defineEmits(['update:modelValue', 'confirmar', 'cancelar', 'solicitarCierre'])
const { t } = useI18n()
const emitiendo = ref(false)
const iconoVariante = computed(() => {
  if (propiedades.icono) return propiedades.icono
  return { peligro: 'advertencia', advertencia: 'advertencia', informacion: 'informacion' }[propiedades.variante]
})

function cancelar(motivo) {
  if (propiedades.cargando || propiedades.bloquearCierre || emitiendo.value) return
  emitir('solicitarCierre', motivo)
  emitir('cancelar', motivo)
  emitir('update:modelValue', false)
}

async function confirmar() {
  if (!propiedades.modelValue || propiedades.cargando || propiedades.deshabilitarConfirmacion || emitiendo.value) return
  emitiendo.value = true
  try {
    emitir('confirmar')
  } finally {
    await nextTick()
    emitiendo.value = false
  }
}
</script>

<template>
  <ModalBase
    :model-value="modelValue"
    :titulo="titulo || t('acciones.confirmar')"
    :descripcion="descripcion"
    :icono="iconoVariante"
    :cargando="cargando"
    :bloquear-cierre="bloquearCierre || emitiendo"
    tamano="pequeno"
    interceptar-cierre
    @solicitar-cierre="cancelar"
  >
    <p v-if="mensaje" class="confirmacion-base__mensaje">{{ mensaje }}</p>
    <slot />
    <template #acciones>
      <BotonBase
        :etiqueta="etiquetaCancelar || t('acciones.cancelar')"
        variante="secundario"
        apariencia="contorno"
        :deshabilitado="cargando || bloquearCierre || emitiendo"
        autofocus
        @click="cancelar(MOTIVOS_CIERRE.cancelar)"
      />
      <BotonBase
        :etiqueta="etiquetaConfirmar || t('acciones.confirmar')"
        :variante="variante"
        :icono="variante === 'peligro' ? 'advertencia' : 'confirmar'"
        :cargando="cargando"
        :deshabilitado="deshabilitarConfirmacion || emitiendo"
        @click="confirmar"
      />
    </template>
  </ModalBase>
</template>

<style scoped>
.confirmacion-base__mensaje { margin: 0; overflow-wrap: anywhere; }
</style>
