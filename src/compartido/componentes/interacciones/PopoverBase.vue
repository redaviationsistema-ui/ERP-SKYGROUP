<script setup>
import { computed, ref, shallowRef, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Popover from 'primevue/popover'
import BotonIcono from '../botones/BotonIcono.vue'
import BarraAcciones from '../botones/BarraAcciones.vue'
import IconoBase from '../iconografia/IconoBase.vue'

const propiedades = defineProps({
  modelValue: Boolean,
  titulo: String,
  icono: String,
  deshabilitado: Boolean,
  cerrarAlExterior: { type: Boolean, default: true },
})
const emitir = defineEmits(['update:modelValue', 'abrir', 'cerrar'])
const { t } = useI18n()
const identificador = useId()
const contenedor = ref()
const popover = ref()
const abierto = ref(false)
const disparador = shallowRef()
const atributosDisparador = computed(() => ({
  'aria-haspopup': 'dialog',
  'aria-expanded': abierto.value,
  'aria-controls': abierto.value ? identificador : undefined,
  disabled: propiedades.deshabilitado,
}))

function alternar(evento) {
  if (propiedades.deshabilitado) return
  disparador.value = evento.currentTarget
  popover.value.toggle(evento)
}

function cerrar() {
  disparador.value?.focus()
  popover.value?.hide()
}

function cambiarVisibilidad(valor) {
  abierto.value = valor
  if (valor !== propiedades.modelValue) emitir('update:modelValue', valor)
  emitir(valor ? 'abrir' : 'cerrar')
}

watch([() => propiedades.modelValue, () => propiedades.deshabilitado, popover], ([visible, deshabilitado, instancia]) => {
  if (!instancia) return
  if (!visible || deshabilitado) {
    if (document.getElementById(identificador)?.contains(document.activeElement)) disparador.value?.focus()
    instancia.hide()
    return
  }
  if (abierto.value) return
  disparador.value = contenedor.value?.querySelector('[aria-haspopup="dialog"], button, [tabindex]')
  if (disparador.value) instancia.show({ currentTarget: disparador.value }, disparador.value)
}, { flush: 'post' })
</script>

<template>
  <span ref="contenedor" class="popover-base__disparador">
    <slot name="disparador" :alternar="alternar" :atributos="atributosDisparador" :abierto="abierto">
      <BotonIcono
        v-bind="atributosDisparador"
        :deshabilitado="deshabilitado"
        :icono="icono || 'informacion'"
        :etiqueta="titulo || t('acciones.verDetalle')"
        @click="alternar"
      />
    </slot>
  </span>
  <Popover
    ref="popover"
    :dismissable="cerrarAlExterior"
    :pt="{
      root: {
        id: identificador,
        class: 'popover-base',
        'aria-labelledby': titulo ? identificador + '-titulo' : undefined,
        'aria-label': titulo ? undefined : t('acciones.verDetalle'),
      },
      content: { class: 'popover-base__contenido' },
    }"
    @show="cambiarVisibilidad(true)"
    @hide="cambiarVisibilidad(false)"
  >
    <h2 v-if="titulo" :id="identificador + '-titulo'" tabindex="-1" autofocus class="popover-base__titulo">
      <IconoBase v-if="icono" :nombre="icono" :tamano="16" />
      {{ titulo }}
    </h2>
    <div :tabindex="titulo ? undefined : -1" :autofocus="!titulo">
      <slot :cerrar="cerrar" />
    </div>
    <BarraAcciones v-if="$slots.acciones">
      <slot name="acciones" :cerrar="cerrar" />
    </BarraAcciones>
  </Popover>
</template>

<style>
.popover-base { max-width: calc(100vw - 2 * var(--erp-espacio-3)); }
.popover-base__disparador { display: inline-flex; max-width: 100%; }
.popover-base__contenido {
  display: grid;
  max-width: min(28rem, calc(100vw - 2 * var(--erp-espacio-3)));
  max-height: 65dvh;
  overflow: auto;
  overflow-wrap: anywhere;
  gap: var(--erp-separacion-elementos);
  padding: var(--erp-padding-contenedor);
}
.popover-base__titulo { display: flex; align-items: center; gap: var(--erp-espacio-2); margin: 0; font-size: var(--erp-texto-md); }
</style>
