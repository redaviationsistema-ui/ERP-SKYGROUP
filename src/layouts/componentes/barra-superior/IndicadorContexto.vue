<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import PopoverBase from '@/compartido/componentes/interacciones/PopoverBase.vue'
import { useContextoEmpresarial } from '@/compartido/composables/useContextoEmpresarial'
import { obtenerDestinoSeguro } from '@/rutas/guardias/destino-seguro'

const { t } = useI18n()
const ruta = useRoute()
const router = useRouter()
const contexto = useContextoEmpresarial()
const identificadorEmpresa = computed(() => contexto.contextoConfirmado.value?.empresaId)
const empresaMostrada = computed(() => contexto.empresaActiva.value?.nombre
  || contexto.empresaActiva.value?.razonSocial
  || contexto.empresaActiva.value?.codigo
  || identificadorEmpresa.value)
const sucursalMostrada = computed(() => contexto.sucursalActiva.value?.nombre
  || contexto.sucursalActiva.value?.codigo
  || contexto.contextoConfirmado.value?.sucursalId)
const estado = computed(() => contexto.estaCambiando.value
  ? t('contexto.cambiando')
  : contexto.existeContextoConfirmado.value
    ? t('contexto.confirmado')
    : t('contexto.sinConfirmar'))

async function cambiarContexto(cerrar) {
  cerrar()
  const destino = obtenerDestinoSeguro(router, ruta.name).name
  await router.push({ name: 'autenticacion-seleccionar-empresa', query: { destino } })
}
</script>

<template>
  <div class="indicador-contexto" data-testid="indicador-contexto">
    <PopoverBase :titulo="t('contexto.resumen')" icono="modulos.activos">
      <template #disparador="{ alternar, atributos }">
        <BotonBase
          v-bind="atributos"
          class="indicador-contexto__disparador"
          variante="secundario"
          apariencia="texto"
          icono="modulos.activos"
          :etiqueta="empresaMostrada ? String(empresaMostrada) : estado"
          @click="alternar"
        />
      </template>
      <template #default="{ cerrar }">
        <dl class="indicador-contexto__datos">
          <div><dt>{{ t('contexto.empresa') }}</dt><dd>{{ empresaMostrada ?? t('contexto.sinSeleccion') }}</dd></div>
          <div v-if="contexto.contextoConfirmado.value?.sucursalId != null"><dt>{{ t('contexto.sucursal') }}</dt><dd>{{ sucursalMostrada }}</dd></div>
          <div><dt>{{ t('contexto.estado') }}</dt><dd role="status">{{ estado }}</dd></div>
        </dl>
        <BotonBase
          :etiqueta="t('contexto.cambiarEmpresa')"
          icono="actualizar"
          variante="secundario"
          @click="cambiarContexto(cerrar)"
        />
      </template>
    </PopoverBase>
  </div>
</template>

<style scoped>
.indicador-contexto { min-width: 0; }
.indicador-contexto__disparador { max-width: min(16rem, 24vw); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.indicador-contexto__datos { display: grid; gap: var(--erp-espacio-2); margin: 0; }
.indicador-contexto__datos div { display: grid; grid-template-columns: minmax(5rem, .6fr) minmax(0, 1fr); gap: var(--erp-espacio-2); }
.indicador-contexto__datos dt { color: var(--erp-color-texto-secundario); }
.indicador-contexto__datos dd { margin: 0; overflow-wrap: anywhere; }
@media (max-width: 767px) { .indicador-contexto__disparador { max-width: 38vw; } }
</style>
