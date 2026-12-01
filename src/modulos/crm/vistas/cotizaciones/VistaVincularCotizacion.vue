<script setup>
import { computed, onScopeDispose, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaDetalle from '@/compartido/componentes/crud/PaginaDetalle.vue'
import EntradaTexto from '@/compartido/componentes/formularios/EntradaTexto.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import { useCotizacionesCrm } from '../../composables/useCotizacionesCrm'
import { useEstadoCrm } from '../../composables/useEstadoCrm'
import { camposVinculosCotizacion } from '../../contratos/cotizaciones-crm.contratos'
import { servicioCotizacionesCrm } from '../../servicios/cotizaciones-crm.servicio'

const ruta = useRoute()
const router = useRouter()
const { t } = useI18n()
const { sesion } = useEstadoCrm()
const id = computed(() => ruta.params.id)
const { consulta, cargar, puedeCargar, puedeVincular, errorDisponibilidad } = useCotizacionesCrm({ modo: 'detalle', id })
const entrada = ref({})
const mensaje = ref('')
const guardando = ref(false)
let operacion
const cambios = computed(() => Object.fromEntries(Object.entries(entrada.value).flatMap(([campo, valor]) =>
  valor?.trim() && consulta.registro.value?.vinculos[campo] == null ? [[campo, valor.trim()]] : [],
)))
function cancelar() { operacion?.abort() }
watch([id, () => sesion.contextoEmpresarial.value], () => {
  cancelar()
  entrada.value = {}
  mensaje.value = ''
})
onScopeDispose(cancelar)

async function guardar() {
  if (!puedeVincular.value || !consulta.registro.value || guardando.value || !Object.keys(cambios.value).length) return
  const destino = id.value
  const controlador = new AbortController()
  operacion = controlador
  guardando.value = true
  mensaje.value = ''
  try {
    await servicioCotizacionesCrm.vincular(destino, cambios.value, { signal: controlador.signal })
    if (!controlador.signal.aborted) await router.push({ name: 'crm-cotizacion-detalle', params: { id: destino } })
  } catch (error) {
    if (!controlador.signal.aborted) mensaje.value = error.api?.claveMensaje ?? 'crm.validaciones.relacionNoDisponible'
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <PaginaDetalle clave-titulo="crm.cotizaciones.vincular" :referencia="id" :consulta="consulta" :error-carga="errorDisponibilidad"
    :configuracion="{ campos: [] }" :mostrar-recargar="puedeCargar" :permitir-reintentar-carga="puedeCargar"
    :regresar="{ name: 'crm-cotizacion-detalle', params: { id } }" @reintentar-carga="cargar">
    <template #contenido-adicional="{ registro }">
      <form v-if="registro && puedeVincular" class="vinculos-cotizacion" @submit.prevent="guardar">
        <p>{{ registro.folio }} · {{ t('crm.cotizaciones.identificadores') }}</p>
        <EntradaTexto v-for="campo in camposVinculosCotizacion" :key="campo" :model-value="registro.vinculos[campo] ?? entrada[campo]"
          :etiqueta="t(`crm.cotizaciones.campos.${campo}`)" :deshabilitado="guardando || registro.vinculos[campo] != null"
          @update:model-value="entrada[campo] = $event" />
        <BotonBase tipo="submit" :etiqueta="t('crm.cotizaciones.guardar')" :deshabilitado="guardando || !Object.keys(cambios).length" />
        <p v-if="mensaje" role="alert">{{ t(mensaje) }}</p>
      </form>
    </template>
  </PaginaDetalle>
</template>

<style scoped>
.vinculos-cotizacion { display: grid; gap: var(--erp-espacio-2); width: min(100%, 40rem); }
.vinculos-cotizacion button { justify-self: start; }
</style>
