<script setup>
import { useI18n } from 'vue-i18n'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'

defineProps({
  corporativo: Boolean,
  id: { type: String, default: '' },
  titulo: { type: String, required: true },
  descripcion: { type: String, default: '' },
  icono: { type: String, default: 'autenticacion' },
})

const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <header class="encabezado-autenticacion" :class="{ 'encabezado-autenticacion--corporativo': corporativo }">
    <span :class="corporativo ? 'acceso-icono-llave' : 'encabezado-autenticacion__icono'"><IconoBase :nombre="icono" :tamano="22" /></span>
    <div class="encabezado-autenticacion__texto">
      <p class="encabezado-autenticacion__marca">{{ t('autenticacion.marca') }}</p>
      <h1 :id="id || undefined">{{ titulo }}</h1>
      <p v-if="descripcion" class="encabezado-autenticacion__descripcion">{{ descripcion }}</p>
    </div>
    <slot />
  </header>
</template>

<style scoped>
.encabezado-autenticacion { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: start; gap: var(--erp-espacio-3); }
.encabezado-autenticacion__icono { display: grid; place-items: center; inline-size: 2.75rem; block-size: 2.75rem; border-radius: var(--erp-radio-lg); color: var(--erp-color-primario); background: color-mix(in srgb, var(--erp-color-primario) 12%, var(--erp-color-superficie)); }
.encabezado-autenticacion__texto { min-width: 0; }
.encabezado-autenticacion__marca { margin: 0 0 var(--erp-espacio-1); color: var(--erp-color-primario); font-size: var(--erp-texto-xs); font-weight: 700; letter-spacing: .06em; text-transform: uppercase; }
h1 { margin: 0; color: var(--erp-color-texto); font-size: clamp(var(--erp-texto-xl), 3vw, var(--erp-texto-2xl)); line-height: 1.2; }
.encabezado-autenticacion__descripcion { margin: var(--erp-espacio-2) 0 0; color: var(--erp-color-texto-secundario); }
.encabezado-autenticacion--corporativo { grid-template-columns: minmax(0, 1fr); gap: 1.15rem; }
.encabezado-autenticacion--corporativo .encabezado-autenticacion__marca {
  margin: 0 0 .7rem;
  color: var(--acceso-acento);
  letter-spacing: .16em;
  font-size: .75rem;
}
.encabezado-autenticacion--corporativo h1 {
  color: var(--acceso-texto);
  font-size: clamp(1.875rem, 3vw, 2.375rem);
  letter-spacing: -.035em;
}
.encabezado-autenticacion--corporativo .encabezado-autenticacion__descripcion {
  color: var(--acceso-secundario);
  font-size: clamp(.9375rem, 1.2vw, 1.0625rem);
}
</style>
