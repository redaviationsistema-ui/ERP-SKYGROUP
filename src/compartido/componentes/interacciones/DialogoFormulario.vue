<script setup>
import { computed, nextTick, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ModalBase from './ModalBase.vue'
import ConfirmacionBase from './ConfirmacionBase.vue'
import CampoBase from '../formularios/CampoBase.vue'
import BotonBase from '../botones/BotonBase.vue'
import { MOTIVOS_CIERRE, TAMANOS_INTERACCIONES } from '../../contratos/interacciones.contratos'

const propiedades = defineProps({
  modelValue: Boolean,
  titulo: String,
  descripcion: String,
  modo: { type: String, default: 'crear', validator: (valor) => ['crear', 'editar', 'consultar'].includes(valor) },
  tamano: { type: String, default: 'normal', validator: (valor) => TAMANOS_INTERACCIONES.includes(valor) },
  guardando: Boolean,
  modificado: Boolean,
  bloquearEnvio: Boolean,
  omitirValidacionNativa: Boolean,
  confirmarDescarte: { type: Boolean, default: true },
  etiquetaGuardar: String,
  etiquetaCancelar: String,
  errores: { type: Object, default: () => ({}) },
})
const emitir = defineEmits(['update:modelValue', 'guardar', 'cancelar', 'solicitarCierre', 'descartar'])
const { t } = useI18n()
const formulario = useId()
const emitiendo = ref(false)
const motivoPendiente = ref(null)
const solicitarDescarte = computed({
  get: () => Boolean(motivoPendiente.value),
  set: (valor) => { if (!valor) motivoPendiente.value = null },
})
const consulta = computed(() => propiedades.modo === 'consultar')
const ocupado = computed(() => propiedades.guardando || emitiendo.value)
const envioBloqueado = computed(() => ocupado.value || propiedades.bloquearEnvio || consulta.value || solicitarDescarte.value)
const erroresCampos = computed(() => propiedades.errores.erroresCampos ?? propiedades.errores.errors ?? propiedades.errores)
const mensajes = computed(() => Object.values(erroresCampos.value).flat()
  .filter((mensaje) => typeof mensaje === 'string' && mensaje.trim()))

watch(() => propiedades.modelValue, (abierto) => {
  if (!abierto) motivoPendiente.value = null
})

function cerrar(motivo) {
  emitir('cancelar', motivo)
  emitir('update:modelValue', false)
}

function solicitarCierre(motivo = MOTIVOS_CIERRE.cancelar) {
  if (!propiedades.modelValue || ocupado.value || solicitarDescarte.value) return
  emitir('solicitarCierre', motivo)
  if (!consulta.value && propiedades.modificado && propiedades.confirmarDescarte) {
    motivoPendiente.value = motivo
    return
  }
  cerrar(motivo)
}

function descartar() {
  if (!motivoPendiente.value || ocupado.value) return
  const motivo = motivoPendiente.value
  motivoPendiente.value = null
  emitir('descartar', motivo)
  cerrar(motivo)
}

async function guardar(evento) {
  if (!propiedades.modelValue || envioBloqueado.value) return
  emitiendo.value = true
  try {
    emitir('guardar', evento)
  } finally {
    await nextTick()
    emitiendo.value = false
  }
}
</script>

<template>
  <ModalBase
    :model-value="modelValue"
    :titulo="titulo || t('acciones.' + modo)"
    :descripcion="descripcion"
    :tamano="tamano"
    :cargando="guardando"
    :bloquear-cierre="ocupado || solicitarDescarte"
    cerrar-al-exterior
    interceptar-cierre
    @solicitar-cierre="solicitarCierre"
  >
    <template v-if="$slots.encabezado" #encabezado><slot name="encabezado" /></template>
    <form :id="formulario" :novalidate="omitirValidacionNativa" :aria-busy="guardando || undefined" @submit.prevent="guardar">
      <slot name="errores" :errores="errores" :mensajes="mensajes">
        <CampoBase v-if="mensajes.length" :error="mensajes" />
      </slot>
      <fieldset class="dialogo-formulario__campos" :disabled="guardando || consulta">
        <slot :modo="modo" :solo-lectura="consulta" :guardando="guardando" :errores="erroresCampos" />
      </fieldset>
    </form>
    <template v-if="$slots.pie" #pie><slot name="pie" /></template>
    <template #acciones>
      <slot name="acciones" :formulario="formulario" :cancelar="solicitarCierre" :guardando="guardando" :bloquear-envio="envioBloqueado" :modo="modo">
        <BotonBase
          :etiqueta="etiquetaCancelar || t(consulta ? 'acciones.cerrar' : 'acciones.cancelar')"
          variante="secundario"
          apariencia="contorno"
          :autofocus="consulta"
          :deshabilitado="ocupado || solicitarDescarte"
          @click="solicitarCierre()"
        />
        <BotonBase
          v-if="!consulta"
          :etiqueta="etiquetaGuardar || t(modo === 'editar' ? 'acciones.guardarCambios' : 'acciones.guardar')"
          icono="guardar"
          tipo="submit"
          :form="formulario"
          :cargando="guardando"
          :deshabilitado="envioBloqueado"
        />
      </slot>
    </template>
    <ConfirmacionBase
      v-model="solicitarDescarte"
      :titulo="t('interacciones.descartarCambios')"
      :mensaje="t('mensajes.cambiosSinGuardar')"
      :etiqueta-confirmar="t('interacciones.descartar')"
      variante="advertencia"
      @confirmar="descartar"
    />
  </ModalBase>
</template>

<style scoped>
.dialogo-formulario__campos { min-width: 0; border: 0; margin: 0; padding: 0; }
</style>
