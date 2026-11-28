<script setup>
import { useI18n } from 'vue-i18n'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import BotonIcono from '@/compartido/componentes/botones/BotonIcono.vue'
import PopoverBase from '@/compartido/componentes/interacciones/PopoverBase.vue'
import SelectorIdioma from '@/compartido/componentes/navegacion/SelectorIdioma.vue'
import { usePreferencias } from '@/compartido/composables/usePreferencias'
import SelectorDensidad from './SelectorDensidad.vue'
import SelectorTema from './SelectorTema.vue'

const abierto = defineModel({ type: Boolean, default: false })
const { t } = useI18n()
const { restablecerPreferencias } = usePreferencias()
</script>

<template>
  <PopoverBase v-model="abierto" :titulo="t('preferencias.titulo')">
    <template #disparador="{ atributos, alternar }">
      <BotonIcono v-bind="atributos" icono="configuracion" :etiqueta="t('preferencias.titulo')" @click="alternar" />
    </template>
    <template #default="{ cerrar }">
      <div class="panel-preferencias">
        <SelectorIdioma />
        <fieldset class="panel-preferencias__apariencia">
          <legend>{{ t('preferencias.apariencia') }}</legend>
          <SelectorTema />
          <SelectorDensidad />
        </fieldset>
        <div class="panel-preferencias__acciones">
          <BotonBase
            :etiqueta="t('diagnostico.restaurarPreferencias')"
            icono="actualizar"
            variante="secundario"
            apariencia="texto"
            @click="restablecerPreferencias"
          />
          <BotonIcono
            :etiqueta="t('acciones.cerrar')"
            icono="cerrar"
            apariencia="contorno"
            @click="cerrar"
          />
        </div>
      </div>
    </template>
  </PopoverBase>
</template>

<style scoped>
.panel-preferencias {
  display: grid;
  gap: var(--erp-separacion-elementos);
  width: min(17rem, calc(100vw - 2 * var(--erp-espacio-3) - 2 * var(--erp-padding-contenedor)));
}
.panel-preferencias__apariencia {
  display: grid;
  gap: var(--erp-separacion-elementos);
  min-width: 0;
  margin: 0;
  padding: var(--erp-espacio-2) 0 0;
  border: 0;
  border-block-start: var(--erp-borde-grosor) solid var(--erp-color-borde);
}
.panel-preferencias__apariencia legend { padding-inline-end: var(--erp-espacio-2); color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
.panel-preferencias__acciones { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: var(--erp-espacio-1); }
</style>
