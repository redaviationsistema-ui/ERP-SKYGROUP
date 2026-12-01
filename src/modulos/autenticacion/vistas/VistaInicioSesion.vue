<script setup>
import { computed, ref } from 'vue'
import { isNavigationFailure, useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useSesion } from '@/compartido/composables/useSesion'
import EncabezadoAutenticacion from '@/modulos/autenticacion/componentes/EncabezadoAutenticacion.vue'
import FormularioInicioSesion from '@/modulos/autenticacion/componentes/FormularioInicioSesion.vue'
import PanelIdentidadAutenticacion from '@/modulos/autenticacion/componentes/PanelIdentidadAutenticacion.vue'
import ModulosEmpresariales from '@/modulos/autenticacion/componentes/ModulosEmpresariales.vue'
import AlertaBase from '@/compartido/componentes/notificaciones/AlertaBase.vue'
import { obtenerDestinoSeguro } from '@/rutas/guardias/destino-seguro'
import { modoDemostracionDisponible } from '@/aplicacion/configuracion/demostracion'

const { t } = useI18n({ useScope: 'global' })
const router = useRouter()
const ruta = useRoute()
const sesion = useSesion()
const demostracionDisponible = modoDemostracionDisponible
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
    <div class="vista-inicio-sesion__columnas">
      <section class="vista-inicio-sesion__acceso acceso-contorno acceso-panel-cristal" aria-labelledby="titulo-inicio-sesion">
        <EncabezadoAutenticacion
          id="titulo-inicio-sesion"
          corporativo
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
      <PanelIdentidadAutenticacion portada />
    </div>
    <ModulosEmpresariales />
  </div>
</template>

<style scoped>
.vista-inicio-sesion {
  display: grid;
  gap: clamp(1.2rem, 3vw, 2.5rem);
  inline-size: min(100%, 88rem);
  min-inline-size: 0;
  margin-inline: auto;
}
.vista-inicio-sesion__columnas {
  display: grid;
  grid-template-columns: minmax(0, 58fr) minmax(0, 42fr);
  align-items: center;
  gap: clamp(2rem, 3vw, 3rem);
}
.vista-inicio-sesion__acceso {
  display: grid;
  gap: 1.2rem;
  min-inline-size: 0;
  inline-size: 100%;
  grid-area: 1 / 2;
  padding: clamp(1.8rem, 3.2vw, 2.75rem);
}
.vista-inicio-sesion__demostracion {
  justify-self: start;
  margin: 0;
  padding: .5rem .75rem;
  border: 1px solid var(--acceso-borde);
  border-radius: var(--acceso-radio-boton);
  color: var(--acceso-texto);
  font-size: .8125rem;
  font-weight: 600;
}
@media (prefers-reduced-motion: no-preference) {
  .vista-inicio-sesion { animation: acceso-aparicion var(--acceso-transicion) both; }
}
@keyframes acceso-aparicion { from { opacity: .65; } to { opacity: 1; } }
@media (min-width: 52.01rem) and (max-height: 56.25rem) {
  .vista-inicio-sesion { gap: 1.5rem; }
  .vista-inicio-sesion__acceso { padding-block: clamp(1.4rem, 3.5vh, 2.5rem); }
}
@media (max-width: 52rem) {
  .vista-inicio-sesion { inline-size: min(100%, 39rem); }
  .vista-inicio-sesion__columnas { grid-template-columns: minmax(0, 1fr); gap: 1.25rem; }
  .vista-inicio-sesion__acceso { grid-area: 1 / 1; padding: clamp(1.25rem, 5vw, 2rem); }
}
</style>
