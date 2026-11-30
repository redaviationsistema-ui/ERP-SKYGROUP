<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import EncabezadoAutenticacion from '@/modulos/autenticacion/componentes/EncabezadoAutenticacion.vue'
import PanelIdentidadAutenticacion from '@/modulos/autenticacion/componentes/PanelIdentidadAutenticacion.vue'
import FormularioRestablecimiento from '@/modulos/autenticacion/componentes/FormularioRestablecimiento.vue'
import AlertaBase from '@/compartido/componentes/notificaciones/AlertaBase.vue'
import { leerParametroEnlace, PARAMETROS_ENLACE_RECUPERACION } from '@/modulos/autenticacion/configuraciones/enlace-recuperacion.configuracion'

const { t } = useI18n({ useScope: 'global' })
const ruta = useRoute()
const router = useRouter()
const token = ref(leerParametroEnlace(ruta.query, PARAMETROS_ENLACE_RECUPERACION.token))
const correo = ref(leerParametroEnlace(ruta.query, PARAMETROS_ENLACE_RECUPERACION.correo))
const confirmado = ref(false)
const enlaceIncompleto = computed(() => !token.value)

async function retirarParametrosSensibles() {
  if (Object.keys(ruta.query).length === 0) return
  try {
    await router.replace({ name: 'autenticacion-restablecer-contrasena', query: {} })
  } catch {
    if (typeof window !== 'undefined') window.history.replaceState(window.history.state, '', window.location.pathname)
  }
}

function confirmarRestablecimiento() {
  token.value = ''
  correo.value = ''
  confirmado.value = true
}

onMounted(retirarParametrosSensibles)
onBeforeUnmount(() => {
  token.value = ''
  correo.value = ''
})
</script>

<template>
  <div class="vista-restablecer-contrasena" data-testid="vista-restablecer-contrasena">
    <PanelIdentidadAutenticacion />
    <section class="vista-restablecer-contrasena__contenido" aria-labelledby="titulo-restablecimiento">
      <EncabezadoAutenticacion
        id="titulo-restablecimiento"
        :titulo="t('autenticacion.restablecerContrasena')"
        :descripcion="t('autenticacion.descripcionRestablecimiento')"
      />

      <AlertaBase
        v-if="enlaceIncompleto && !confirmado"
        variante="advertencia"
        :titulo="t('autenticacion.enlaceIncompletoTitulo')"
        :mensaje="t('autenticacion.enlaceIncompleto')"
        role="alert"
      />
      <AlertaBase
        v-else-if="confirmado"
        variante="informacion"
        :titulo="t('autenticacion.restablecimientoConfirmadoTitulo')"
        :mensaje="t('autenticacion.restablecimientoConfirmado')"
        role="status"
      />
      <FormularioRestablecimiento
        v-else
        :token="token"
        :correo-inicial="correo"
        @restablecimiento-confirmado="confirmarRestablecimiento"
      />

      <RouterLink
        v-if="enlaceIncompleto && !confirmado"
        class="vista-restablecer-contrasena__recuperar"
        :to="{ name: 'autenticacion-recuperar-contrasena' }"
      >
        {{ t('autenticacion.solicitarNuevoEnlace') }}
      </RouterLink>
      <RouterLink class="vista-restablecer-contrasena__regreso" :to="{ name: 'autenticacion-iniciar-sesion' }">
        {{ t('autenticacion.regresarInicioSesion') }}
      </RouterLink>
    </section>
  </div>
</template>

<style scoped>
.vista-restablecer-contrasena { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(20rem, .95fr); gap: clamp(var(--erp-espacio-5), 5vw, var(--erp-espacio-10)); inline-size: min(100%, 76rem); min-inline-size: 0; margin-inline: auto; align-items: stretch; }
.vista-restablecer-contrasena__contenido { display: grid; align-content: center; gap: var(--erp-espacio-6); min-width: 0; padding: clamp(var(--erp-espacio-2), 3vw, var(--erp-espacio-8)); }
.vista-restablecer-contrasena__regreso, .vista-restablecer-contrasena__recuperar { justify-self: start; color: var(--erp-color-primario); font-size: var(--erp-texto-sm); text-underline-offset: .2em; }
.vista-restablecer-contrasena__regreso:focus-visible, .vista-restablecer-contrasena__recuperar:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 3px; border-radius: var(--erp-radio-sm); }
@media (max-width: 760px) { .vista-restablecer-contrasena { display: block; inline-size: min(100%, 32rem); } .vista-restablecer-contrasena__contenido { padding: var(--erp-espacio-3); } }
</style>
