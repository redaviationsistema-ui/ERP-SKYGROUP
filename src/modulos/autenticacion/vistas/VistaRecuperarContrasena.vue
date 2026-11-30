<script setup>
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import EncabezadoAutenticacion from '@/modulos/autenticacion/componentes/EncabezadoAutenticacion.vue'
import PanelIdentidadAutenticacion from '@/modulos/autenticacion/componentes/PanelIdentidadAutenticacion.vue'
import FormularioRecuperacion from '@/modulos/autenticacion/componentes/FormularioRecuperacion.vue'

const { t } = useI18n({ useScope: 'global' })
const aceptada = ref(false)
</script>

<template>
  <div class="vista-recuperar-contrasena" data-testid="vista-recuperar-contrasena">
    <PanelIdentidadAutenticacion />
    <section class="vista-recuperar-contrasena__contenido" aria-labelledby="titulo-recuperacion">
      <EncabezadoAutenticacion
        id="titulo-recuperacion"
        :titulo="t('autenticacion.recuperarContrasena')"
        :descripcion="t('autenticacion.descripcionRecuperacion')"
      />
      <FormularioRecuperacion v-model:aceptada="aceptada" />
      <RouterLink class="vista-recuperar-contrasena__regreso" :to="{ name: 'autenticacion-iniciar-sesion' }">
        {{ t('autenticacion.regresarInicioSesion') }}
      </RouterLink>
    </section>
  </div>
</template>

<style scoped>
.vista-recuperar-contrasena { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(20rem, .95fr); gap: clamp(var(--erp-espacio-5), 5vw, var(--erp-espacio-10)); inline-size: min(100%, 76rem); min-inline-size: 0; margin-inline: auto; align-items: stretch; }
.vista-recuperar-contrasena__contenido { display: grid; align-content: center; gap: var(--erp-espacio-6); min-width: 0; padding: clamp(var(--erp-espacio-2), 3vw, var(--erp-espacio-8)); }
.vista-recuperar-contrasena__regreso { justify-self: start; color: var(--erp-color-primario); font-size: var(--erp-texto-sm); text-underline-offset: .2em; }
.vista-recuperar-contrasena__regreso:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 3px; border-radius: var(--erp-radio-sm); }
@media (max-width: 760px) { .vista-recuperar-contrasena { display: block; inline-size: min(100%, 32rem); } .vista-recuperar-contrasena__contenido { padding: var(--erp-espacio-3); } }
</style>
