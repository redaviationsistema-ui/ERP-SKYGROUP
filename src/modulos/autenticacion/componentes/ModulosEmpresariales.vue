<script setup>
import { useI18n } from 'vue-i18n'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'

const { t } = useI18n()
const modulos = [
  { clave: 'inventario', icono: 'inventario' },
  { clave: 'gestionComercial', icono: 'crm' },
  { clave: 'finanzas', icono: 'finanzas' },
  { clave: 'recursosHumanos', icono: 'recursosHumanos' },
]
</script>

<template>
  <ul class="modulos-acceso acceso-contorno" :aria-label="t('autenticacion.modulosEmpresariales')">
    <li v-for="{ clave, icono } in modulos" :key="clave">
      <IconoBase :nombre="`modulos.${icono}`" :tamano="19" />
      <span>{{ t(clave === 'gestionComercial' ? 'autenticacion.gestionComercial' : `modulos.${clave}`) }}</span>
    </li>
  </ul>
</template>

<style scoped>
.modulos-acceso {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  align-items: center;
  min-block-size: 4.25rem;
  margin: 0;
  padding: .8rem;
  list-style: none;
  border-radius: 1.25rem;
}
li {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .55rem;
  min-block-size: 2rem;
  padding-inline: .65rem;
  color: var(--acceso-texto);
  font-size: .875rem;
  font-weight: 600;
}
li + li { border-inline-start: 1px solid var(--acceso-borde); }
@media (max-width: 38rem) {
  .modulos-acceso { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: .35rem; }
  li { justify-content: flex-start; }
  li:nth-child(odd) { border-inline-start: 0; }
}
</style>
