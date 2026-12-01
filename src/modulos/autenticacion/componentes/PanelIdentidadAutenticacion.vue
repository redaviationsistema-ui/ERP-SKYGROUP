<script setup>
import { useI18n } from 'vue-i18n'
import FondoAeronautico from './FondoAeronautico.vue'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'

defineProps({ portada: Boolean })

const { t } = useI18n()
const beneficios = [
  { clave: 'beneficioModular', icono: 'modulos.panel' },
  { clave: 'beneficioContexto', icono: 'modulos.activos' },
  { clave: 'beneficioPreferencias', icono: 'modulos.configuracion' },
]
</script>

<template>
  <aside v-if="portada" class="panel-identidad acceso-contorno acceso-panel-cristal" aria-labelledby="titulo-presentacion-acceso">
    <FondoAeronautico panel />
    <div class="panel-identidad__marca-portada">
      <span class="acceso-icono-llave"><IconoBase nombre="autenticacion" :tamano="24" /></span>
      <p>{{ t('autenticacion.marca') }}</p>
    </div>
    <p class="panel-identidad__sobrelinea">{{ t('autenticacion.presentacion') }}</p>
    <h2 id="titulo-presentacion-acceso">{{ t('autenticacion.panelInstitucional') }}</h2>
    <p class="panel-identidad__descripcion">{{ t('autenticacion.descripcionInstitucional') }}</p>

    <ul class="panel-identidad__beneficios">
      <li v-for="{ clave, icono } in beneficios" :key="clave">
        <IconoBase :nombre="icono" :tamano="21" class="panel-identidad__icono" />
        <p>{{ t(`autenticacion.${clave}`) }}</p>
      </li>
    </ul>
  </aside>
  <aside v-else class="panel-identidad-clasico" :aria-label="t('autenticacion.panelInstitucional')">
    <div class="panel-identidad__marca">
      <span class="panel-identidad__simbolo"><IconoBase nombre="autenticacion" :tamano="26" /></span>
      <span>{{ t('autenticacion.marca') }}</span>
    </div>
    <div class="panel-identidad__contenido">
      <p class="panel-identidad__sobrelinea">{{ t('sistema.descripcion') }}</p>
      <h2>{{ t('autenticacion.panelInstitucional') }}</h2>
      <p class="panel-identidad__descripcion">{{ t('autenticacion.descripcionInstitucional') }}</p>
      <ul>
        <li v-for="{ clave } in beneficios" :key="clave">
          <IconoBase nombre="correcto" :tamano="18" />
          <span>{{ t(`autenticacion.${clave}`) }}</span>
        </li>
      </ul>
    </div>
    <p class="panel-identidad__pie">{{ t('sistema.nombre') }}</p>
  </aside>
</template>

<style scoped>
.panel-identidad {
  isolation: isolate;
  min-width: 0;
  padding: clamp(1.35rem, 3.35vw, 3.5rem);
  color: var(--acceso-blanco);
  background-color: var(--acceso-azul);
}
.panel-identidad__marca-portada {
  display: flex;
  align-items: center;
  gap: .85rem;
  font-size: clamp(1.05rem, 1.55vw, 1.375rem);
  font-weight: 650;
}
.panel-identidad__marca-portada p { margin: 0; }
.panel-identidad__sobrelinea {
  margin: clamp(1.15rem, 3.3vw, 2.9rem) 0 1rem;
  color: var(--acceso-plata);
  font-size: clamp(.75rem, 1.15vw, .875rem);
  font-weight: 650;
  letter-spacing: .065em;
}
.panel-identidad__sobrelinea::after {
  content: '';
  display: block;
  inline-size: 2.5rem;
  block-size: 1px;
  margin-top: 1rem;
  background: var(--acceso-metal);
}
.panel-identidad h2 {
  max-inline-size: 18ch;
  margin: 0;
  font-size: clamp(2.3rem, 4vw, 3.75rem);
  font-weight: 750;
  line-height: 1.05;
  letter-spacing: -.045em;
  text-wrap: balance;
}
.panel-identidad .panel-identidad__descripcion {
  max-inline-size: 49ch;
  margin: 1rem 0 0;
  color: var(--acceso-plata);
  font-size: clamp(.94rem, 1.3vw, 1.125rem);
  line-height: 1.6;
}
.panel-identidad__beneficios {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(.5rem, 1vw, 1rem);
  margin: clamp(1.25rem, 3vw, 2.7rem) 0 0;
  padding: 0;
  list-style: none;
}
.panel-identidad li {
  min-inline-size: 0;
  padding: clamp(.75rem, 1.5vw, 1.35rem);
  border: 1px solid color-mix(in srgb, var(--acceso-dorado) 70%, transparent);
  border-radius: var(--acceso-radio-item);
  background: color-mix(in srgb, var(--acceso-acero) 68%, transparent);
  transition: background-color var(--acceso-transicion), border-color var(--acceso-transicion), transform var(--acceso-transicion);
}
@media (hover: hover) {
  .panel-identidad li:hover {
    transform: translateY(-2px);
    border-color: var(--acceso-dorado-claro);
    background-color: var(--acceso-acero);
  }
}
.panel-identidad__icono { color: var(--acceso-azul-claro); }
.panel-identidad li p { margin: .65rem 0 0; font-size: clamp(.875rem, 1.04vw, 1rem); line-height: 1.45; }
@media (min-width: 52.01rem) and (max-height: 56.25rem) {
  .panel-identidad { padding-block: clamp(1.4rem, 3.5vh, 2.5rem); }
  .panel-identidad__sobrelinea { margin-top: 1.55rem; }
  .panel-identidad__beneficios { margin-top: 1.5rem; }
}
@media (max-width: 38rem) {
  .panel-identidad h2 { font-size: clamp(1.9rem, 8vw, 2.75rem); }
  .panel-identidad__beneficios { grid-template-columns: 1fr; }
  .panel-identidad li { display: flex; align-items: center; gap: .7rem; }
  .panel-identidad li p { margin: 0; }
}

.panel-identidad-clasico { display: flex; min-width: 0; flex-direction: column; justify-content: space-between; gap: var(--erp-espacio-8); min-height: 32rem; padding: clamp(var(--erp-espacio-6), 5vw, var(--erp-espacio-10)); border-radius: var(--erp-radio-xl); color: var(--erp-color-texto-sobre-navegacion); background: var(--erp-color-navegacion); }
.panel-identidad__marca { display: flex; align-items: center; gap: var(--erp-espacio-3); font-size: var(--erp-texto-lg); font-weight: 700; }
.panel-identidad__simbolo { display: grid; place-items: center; inline-size: 3rem; block-size: 3rem; border: 1px solid color-mix(in srgb, currentColor 28%, transparent); border-radius: var(--erp-radio-lg); }
.panel-identidad__contenido { max-width: 34rem; }
.panel-identidad-clasico .panel-identidad__sobrelinea { margin: 0 0 var(--erp-espacio-3); opacity: .78; font-size: var(--erp-texto-sm); }
.panel-identidad-clasico h2 { margin: 0; font-size: clamp(var(--erp-texto-2xl), 4vw, 2.75rem); line-height: 1.12; }
.panel-identidad-clasico .panel-identidad__descripcion { max-width: 38rem; margin: var(--erp-espacio-4) 0 0; opacity: .86; font-size: var(--erp-texto-base); line-height: 1.65; }
.panel-identidad-clasico ul { display: grid; gap: var(--erp-espacio-3); margin: var(--erp-espacio-6) 0 0; padding: 0; list-style: none; }
.panel-identidad-clasico li { display: flex; align-items: flex-start; gap: var(--erp-espacio-2); line-height: 1.5; }
.panel-identidad-clasico li :deep(svg) { flex: 0 0 auto; margin-top: .15em; }
.panel-identidad__pie { margin: 0; opacity: .7; font-size: var(--erp-texto-xs); }
@media (max-width: 760px) { .panel-identidad-clasico { display: none; } }
</style>
