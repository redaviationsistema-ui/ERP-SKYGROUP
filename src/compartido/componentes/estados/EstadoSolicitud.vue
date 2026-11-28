<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import CargandoBase from './CargandoBase.vue'
import EsqueletoBase from './EsqueletoBase.vue'
import EstadoVacio from './EstadoVacio.vue'
import EstadoError from './EstadoError.vue'

const propiedades = defineProps({
  estado: { type: String, default: 'inactivo' },
  datos: { default: undefined },
  error: Object,
  varianteCarga: { type: String, default: 'indicador', validator: (valor) => ['indicador', 'esqueleto'].includes(valor) },
  mostrarVacio: { type: Boolean, default: true },
  permitirReintentar: Boolean,
  conservarDatos: Boolean,
})
const emitir = defineEmits(['reintentar'])
const { t } = useI18n()

const cargando = computed(() => propiedades.estado === 'cargando')
const exitoso = computed(() => propiedades.estado === 'exitoso')
const hayDatos = computed(() => propiedades.datos != null)
const vacio = computed(() => {
  if (!propiedades.mostrarVacio) return false
  const coleccion = Array.isArray(propiedades.datos) ? propiedades.datos : propiedades.datos?.data
  return !hayDatos.value || (Array.isArray(coleccion) && coleccion.length === 0)
})
const mostrarContenido = computed(() => (exitoso.value && !vacio.value)
  || (cargando.value && propiedades.conservarDatos && hayDatos.value && !vacio.value))

function reintentar() {
  if (propiedades.estado === 'error' && propiedades.permitirReintentar) emitir('reintentar')
}
</script>

<template>
  <div class="estado-solicitud">
    <div v-if="mostrarContenido" :aria-busy="cargando">
      <slot :datos="datos" :estado="estado" :cargando="cargando" />
    </div>
    <template v-if="cargando">
      <slot name="cargando" :datos="datos">
        <template v-if="varianteCarga === 'esqueleto' && !mostrarContenido">
          <span role="status" class="sr-only">{{ t('estados.cargando') }}</span>
          <EsqueletoBase />
        </template>
        <CargandoBase v-else />
      </slot>
    </template>
    <template v-else-if="estado === 'inactivo'">
      <slot name="inactivo" />
    </template>
    <template v-else-if="exitoso && vacio">
      <slot name="vacio" :datos="datos"><EstadoVacio /></slot>
    </template>
    <template v-else-if="estado === 'error'">
      <slot name="error" :error="error" :reintentar="reintentar">
        <EstadoError :error="error" :permitir-reintentar="permitirReintentar" @reintentar="reintentar" />
      </slot>
    </template>
    <template v-else-if="estado === 'cancelado'">
      <slot name="cancelado" :datos="datos" />
    </template>
  </div>
</template>

<style scoped>
.estado-solicitud { display: grid; min-width: 0; gap: var(--erp-separacion-elementos); }
</style>
