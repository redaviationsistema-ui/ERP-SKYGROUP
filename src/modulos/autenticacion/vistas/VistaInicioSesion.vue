<script setup>
import { ref } from 'vue'
import { computed } from 'vue'
import { isNavigationFailure, useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useSesion } from '@/compartido/composables/useSesion'
import EncabezadoAutenticacion from '@/modulos/autenticacion/componentes/EncabezadoAutenticacion.vue'
import FormularioInicioSesion from '@/modulos/autenticacion/componentes/FormularioInicioSesion.vue'
import PanelIdentidadAutenticacion from '@/modulos/autenticacion/componentes/PanelIdentidadAutenticacion.vue'
import AlertaBase from '@/compartido/componentes/notificaciones/AlertaBase.vue'
import { obtenerDestinoSeguro } from '@/rutas/guardias/destino-seguro'

const { t } = useI18n({ useScope: 'global' })
const router = useRouter()
const ruta = useRoute()
const sesion = useSesion()
const demostracionDisponible = import.meta.env.DEV === true
  && import.meta.env.PROD === false
  && import.meta.env.MODE === 'development'
  && import.meta.env.VITE_MODO_DEMOSTRACION === 'true'
const errorNavegacion = ref(false)
const cierreRemotoPendiente = computed(() => ruta.query.cierre === 'sin-confirmar')

async function navegarAlPanel() {
  if (!sesion.estaAutenticado.value) return
  errorNavegacion.value = false
  try {
    const destino = sesion.modoDemostracionActivo.value && sesion.contextoEmpresarial.value?.empresaId
      ? { name: 'panel' }
      : obtenerDestinoSeguro(router, ruta.query.destino)
    const fallo = await router.replace(destino)
    if (isNavigationFailure(fallo)) errorNavegacion.value = true
  } catch {
    errorNavegacion.value = true
  }
}
</script>

<template>
  <div class="vista-inicio-sesion" data-testid="vista-inicio-sesion">
    <PanelIdentidadAutenticacion />

    <section class="vista-inicio-sesion__acceso" aria-labelledby="titulo-inicio-sesion">
      <EncabezadoAutenticacion
        id="titulo-inicio-sesion"
        :titulo="t('autenticacion.iniciarSesion')"
        :descripcion="t('autenticacion.descripcionAcceso')"
      />
      <p v-if="demostracionDisponible" class="vista-inicio-sesion__demostracion" role="status">
        {{ t('autenticacion.modoDemostracion') }}
      </p>

      <AlertaBase
        v-if="cierreRemotoPendiente"
        variante="advertencia"
        :titulo="t('autenticacion.cierreRemotoPendienteTitulo')"
        :mensaje="t('autenticacion.cierreRemotoPendiente')"
      />

      <AlertaBase
        v-if="errorNavegacion"
        variante="advertencia"
        :titulo="t('autenticacion.sesionConfirmada')"
        :mensaje="t('autenticacion.errorNavegacion')"
      />

      <FormularioInicioSesion @autenticacion-confirmada="navegarAlPanel" />
    </section>
  </div>
</template>

<style scoped>
.vista-inicio-sesion { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(20rem, .95fr); gap: clamp(var(--erp-espacio-5), 5vw, var(--erp-espacio-10)); inline-size: min(100%, 76rem); min-inline-size: 0; margin-inline: auto; align-items: stretch; }
.vista-inicio-sesion__acceso { display: grid; align-content: center; gap: var(--erp-espacio-6); min-width: 0; padding: clamp(var(--erp-espacio-2), 3vw, var(--erp-espacio-8)); }
.vista-inicio-sesion__demostracion { justify-self: start; margin: 0; padding: var(--erp-espacio-1) var(--erp-espacio-2); border: 1px solid var(--erp-color-borde); border-radius: var(--erp-radio-md); color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-xs); }
@media (max-width: 760px) {
  .vista-inicio-sesion { display: block; inline-size: min(100%, 32rem); }
  .vista-inicio-sesion__acceso { padding: var(--erp-espacio-3); }
}
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { scroll-behavior: auto !important; animation-duration: 1ms !important; transition-duration: 1ms !important; } }
</style>
