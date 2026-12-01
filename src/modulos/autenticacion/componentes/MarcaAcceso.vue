<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const logotipo = ref(import.meta.env.VITE_ACCESO_LOGOTIPO)
</script>

<template>
  <img v-if="logotipo" class="marca-acceso" :src="logotipo" :alt="t('autenticacion.empresa')" @error="logotipo = ''" />
  <strong v-else class="marca-acceso">{{ t('autenticacion.empresa') }}</strong>
</template>

<style scoped>
.marca-acceso {
  display: block;
  inline-size: fit-content;
  max-block-size: 2.5rem;
  object-fit: contain;
  font-size: clamp(.875rem, 1.35vw, 1.25rem);
  font-weight: 750;
  letter-spacing: -.035em;
}
img.marca-acceso { max-inline-size: min(100%, 10rem); }
strong.marca-acceso { white-space: nowrap; }
@media (max-width: 23rem) {
  img.marca-acceso { max-inline-size: 7rem; }
  strong.marca-acceso { font-size: .8125rem; }
}
</style>
