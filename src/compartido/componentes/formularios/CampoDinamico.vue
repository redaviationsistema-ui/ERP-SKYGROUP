<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { TIPOS_CON_OPCIONES } from '@/compartido/contratos/formulario-dinamico.contratos'
import EntradaTexto from './EntradaTexto.vue'
import EntradaNumero from './EntradaNumero.vue'
import EntradaMoneda from './EntradaMoneda.vue'
import EntradaFecha from './EntradaFecha.vue'
import EntradaHora from './EntradaHora.vue'
import EntradaContrasena from './EntradaContrasena.vue'
import AreaTexto from './AreaTexto.vue'
import SelectorBase from './SelectorBase.vue'
import SelectorMultiple from './SelectorMultiple.vue'
import CasillaBase from './CasillaBase.vue'
import InterruptorBase from './InterruptorBase.vue'
import RadioBase from './RadioBase.vue'
import CampoBase from './CampoBase.vue'

const controles = {
  texto: EntradaTexto, numero: EntradaNumero, moneda: EntradaMoneda, fecha: EntradaFecha,
  hora: EntradaHora, contrasena: EntradaContrasena, areaTexto: AreaTexto, selector: SelectorBase,
  selectorMultiple: SelectorMultiple, casilla: CasillaBase, interruptor: InterruptorBase, radio: RadioBase,
}
const requiereDeshabilitar = [...TIPOS_CON_OPCIONES, 'fecha', 'casilla', 'interruptor']
const propiedades = defineProps({
  campo: { type: Object, required: true },
  id: { type: String, required: true },
  valor: { default: undefined },
  errores: { type: Array, default: undefined },
  deshabilitado: Boolean,
  soloLectura: Boolean,
  opciones: { type: Array, default: undefined },
})
const emitir = defineEmits(['actualizar', 'tocar'])
const { t } = useI18n()
const comunes = computed(() => ({
  id: propiedades.id,
  nombreCampo: propiedades.campo.ruta,
  etiqueta: propiedades.campo.claveEtiqueta ? t(propiedades.campo.claveEtiqueta) : '',
  ayuda: propiedades.campo.claveAyuda ? t(propiedades.campo.claveAyuda) : '',
  error: propiedades.errores,
  obligatorio: Boolean(propiedades.campo.obligatorio),
  deshabilitado: propiedades.deshabilitado,
  soloLectura: propiedades.soloLectura,
}))
const atributosControl = computed(() => ({
  ...propiedades.campo.propiedades,
  ...comunes.value,
  deshabilitado: propiedades.deshabilitado || (propiedades.soloLectura && requiereDeshabilitar.includes(propiedades.campo.tipo)),
  ...(propiedades.campo.clavePlaceholder ? { placeholder: t(propiedades.campo.clavePlaceholder) } : {}),
  ...(TIPOS_CON_OPCIONES.includes(propiedades.campo.tipo) ? { opciones: propiedades.opciones } : {}),
}))

function actualizar(valor) {
  if (propiedades.deshabilitado || propiedades.soloLectura) return
  emitir('actualizar', valor)
}
function tocar() {
  if (!propiedades.deshabilitado && !propiedades.soloLectura) emitir('tocar')
}
function salir(evento) {
  if (!evento.currentTarget.contains(evento.relatedTarget)) tocar()
}
</script>

<template>
  <div class="campo-dinamico" @focusout="salir">
    <component
      :is="controles[campo.tipo]"
      v-if="campo.tipo !== 'personalizado'"
      v-bind="atributosControl"
      :model-value="valor"
      @update:model-value="actualizar"
    >
      <template v-if="$slots.opcion" #opcion="opcion"><slot name="opcion" v-bind="opcion" /></template>
    </component>
    <CampoBase v-else v-bind="comunes" v-slot="accesibilidad">
      <slot
        v-bind="accesibilidad"
        :campo="campo"
        :valor="valor"
        :actualizar="actualizar"
        :tocar="tocar"
      />
    </CampoBase>
  </div>
</template>

<style scoped>
.campo-dinamico { min-width: 0; }
</style>
