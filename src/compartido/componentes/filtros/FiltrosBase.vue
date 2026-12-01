<script setup>
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import BotonBase from '../botones/BotonBase.vue'
import BarraAcciones from '../botones/BarraAcciones.vue'
import FiltroDinamico from './FiltroDinamico.vue'
import { validarValorFiltro, validarOperadorFiltro } from '../../contratos/filtros.contratos'
import { copiarValorConsulta } from '../../contratos/consultas.contratos'

const propiedades = defineProps({
  modelo: { type: Object, required: true },
  configuraciones: { type: Object, default: () => ({}) },
  deshabilitado: Boolean,
})
const abierto = defineModel('abierto', { type: Boolean, default: false })
const emitir = defineEmits(['aplicar'])
const { t } = useI18n()
const borrador = ref([])
const invalidos = ref(new Set())

watch(() => propiedades.modelo.filtros.value, (filtros) => {
  borrador.value = copiarValorConsulta(filtros)
  invalidos.value = new Set()
}, { immediate: true, flush: 'sync' })

function actualizar(indice, cambio) {
  borrador.value[indice] = { ...borrador.value[indice], ...cambio }
  invalidos.value.delete(borrador.value[indice].identificador)
}

function aplicarCambio(operacion) {
  const antes = JSON.stringify(propiedades.modelo.obtenerFiltrosActivos())
  operacion()
  if (antes !== JSON.stringify(propiedades.modelo.obtenerFiltrosActivos())) emitir('aplicar')
}

function aplicar() {
  const errores = new Set()
  for (const filtro of borrador.value) {
    try {
      validarOperadorFiltro(filtro, filtro.operador)
      if (filtro.activo) validarValorFiltro(filtro, filtro.valor)
    } catch {
      errores.add(filtro.identificador)
    }
  }
  invalidos.value = errores
  if (errores.size) return
  aplicarCambio(() => propiedades.modelo.establecerFiltros(borrador.value))
}
</script>

<template>
  <form v-show="abierto" class="filtros-base" :aria-label="t('filtros.titulo')" @submit.prevent="!deshabilitado && aplicar()">
    <div class="filtros-base__campos">
      <FiltroDinamico v-for="(filtro, indice) in borrador" :key="filtro.identificador" :filtro="filtro"
        :configuracion="configuraciones[filtro.identificador]"
        :deshabilitado="deshabilitado || configuraciones[filtro.identificador]?.deshabilitado"
        :error="invalidos.has(filtro.identificador) ? t('filtros.valorInvalido') : undefined"
        @cambiar="actualizar(indice, $event)" />
    </div>
    <BarraAcciones alineacion="inicio">
      <BotonBase tipo="submit" :etiqueta="t('acciones.filtrar')" :deshabilitado="deshabilitado" />
      <BotonBase :etiqueta="t('acciones.limpiarFiltros')" variante="secundario" apariencia="texto" :deshabilitado="deshabilitado"
        @click="aplicarCambio(modelo.limpiarFiltros)" />
      <BotonBase :etiqueta="t('acciones.restablecer')" variante="secundario" apariencia="texto" :deshabilitado="deshabilitado"
        @click="aplicarCambio(modelo.restablecerFiltros)" />
      <span role="status">{{ t('filtros.cantidad', { cantidad: modelo.cantidadFiltrosActivos.value }) }}</span>
    </BarraAcciones>
  </form>
</template>

<style scoped>
.filtros-base { display: grid; gap: var(--erp-separacion-elementos); padding: var(--erp-padding-contenedor); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-md); }
.filtros-base__campos { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: var(--erp-separacion-elementos); }
</style>
