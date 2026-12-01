<script setup>
import { computed, useSlots } from 'vue'
import { ondulacion as vOndulacion } from '@/compartido/directivas/ondulacion'
import Button from 'primevue/button'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import {
  APARIENCIAS_COMPONENTES,
  SEVERIDADES_PRIMEVUE,
  TAMANOS_COMPONENTES,
  TAMANOS_PRIMEVUE,
  VARIANTES_COMPONENTES,
} from '@/compartido/contratos/componentes.contratos'

defineOptions({ inheritAttrs: false })

const propiedades = defineProps({
  confirmado: Boolean,
  etiqueta: { type: String, default: '' },
  icono: { type: String, default: '' },
  posicionIcono: {
    type: String,
    default: 'izquierda',
    validator: (valor) => ['izquierda', 'derecha', 'arriba', 'abajo'].includes(valor),
  },
  variante: { type: String, default: 'primario', validator: (valor) => VARIANTES_COMPONENTES.includes(valor) },
  apariencia: { type: String, default: 'solido', validator: (valor) => APARIENCIAS_COMPONENTES.includes(valor) },
  tamano: { type: String, default: 'normal', validator: (valor) => TAMANOS_COMPONENTES.includes(valor) },
  cargando: { type: Boolean, default: false },
  deshabilitado: { type: Boolean, default: false },
  anchoCompleto: { type: Boolean, default: false },
  tipo: { type: String, default: 'button', validator: (valor) => ['button', 'submit', 'reset'].includes(valor) },
})

const emitir = defineEmits(['click'])
const espacios = useSlots()
const severidadPrimeVue = computed(() => SEVERIDADES_PRIMEVUE[propiedades.variante])
const tamanoPrimeVue = computed(() => TAMANOS_PRIMEVUE[propiedades.tamano])
const atributosVisuales = computed(() => ({
  outlined: propiedades.apariencia === 'contorno',
  text: propiedades.apariencia === 'texto',
}))

function emitirClick(evento) {
  if (propiedades.cargando || propiedades.deshabilitado) return
  emitir('click', evento)
}
</script>

<template>
  <Button
    v-ondulacion
    v-bind="$attrs"
    :type="tipo"
    :aria-busy="cargando || undefined"
    :data-confirmado="confirmado || undefined"
    :severity="severidadPrimeVue"
    :size="tamanoPrimeVue"
    :outlined="atributosVisuales.outlined"
    :text="atributosVisuales.text"
    :loading="cargando"
    :disabled="deshabilitado || cargando"
    :class="['boton-base', { 'boton-base--reflejo': apariencia !== 'texto' && variante === 'primario', 'boton-base--direccional': ['siguiente', 'acciones.siguiente'].includes(icono), 'boton-base--ancho-completo': anchoCompleto, [`boton-base--icono-${posicionIcono}`]: icono && posicionIcono }]"
    @click="emitirClick"
  >
    <IconoBase v-if="icono || confirmado" :nombre="confirmado ? 'estados.correcto' : icono" :tamano="18" class="boton-base__icono" />
    <span v-if="espacios.default || etiqueta" class="boton-base__etiqueta">
      <slot>{{ etiqueta }}</slot>
    </span>
  </Button>
</template>

<style scoped>
.boton-base { min-height: var(--erp-altura-boton); max-width: 100%; font-family: var(--erp-fuente-principal); }
.boton-base--ancho-completo { width: 100%; }
.boton-base__icono { flex: 0 0 auto; }
.boton-base__etiqueta { min-width: 0; overflow-wrap: anywhere; }
.boton-base--icono-derecha .boton-base__etiqueta { order: -1; }
.boton-base--icono-arriba, .boton-base--icono-abajo { flex-direction: column; }
.boton-base--icono-abajo .boton-base__etiqueta { order: -1; }
:deep(.p-button:focus-visible) { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
@media (pointer: coarse) { .boton-base { min-height: max(var(--erp-altura-boton), 44px); } }
@media (max-width: 480px) { .boton-base--ancho-completo { justify-content: center; } }
</style>
