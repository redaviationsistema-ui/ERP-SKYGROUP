<script setup>
import { computed, nextTick, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import Dialog from 'primevue/dialog'
import Drawer from 'primevue/drawer'
import BarraAcciones from '../botones/BarraAcciones.vue'
import BotonIcono from '../botones/BotonIcono.vue'
import IconoBase from '../iconografia/IconoBase.vue'
import { useDialogo } from '../../composables/useDialogo'
import { MOTIVOS_CIERRE, POSICIONES_PANEL, TAMANOS_INTERACCIONES, propiedadesSuperficie } from '../../contratos/interacciones.contratos'

defineOptions({ inheritAttrs: false })

const propiedades = defineProps({
  ...propiedadesSuperficie,
  panel: Boolean,
  posicion: { type: String, default: 'derecha' },
  maximizable: Boolean,
  enfocarContenido: Boolean,
  interceptarCierre: Boolean,
})
const emitir = defineEmits(['update:modelValue', 'abrir', 'cerrar', 'solicitarCierre'])
const { t } = useI18n()
const identificador = useId()
const { superficie, abrir, cerrar, solicitarCierre, alPulsarTecla } = useDialogo(propiedades, emitir)
const tamanosModal = ['420px', '640px', '900px', '1200px', '100%']
const tamanosPanel = ['360px', '480px', '640px', '900px', '100%']
const dimension = computed(() => (propiedades.panel ? tamanosPanel : tamanosModal)[TAMANOS_INTERACCIONES.indexOf(propiedades.tamano)])
const vertical = computed(() => ['arriba', 'abajo'].includes(propiedades.posicion))
const opciones = computed(() => propiedades.panel
  ? { position: POSICIONES_PANEL[propiedades.posicion], showCloseIcon: false, dismissable: false, blockScroll: propiedades.modal }
  : { draggable: false, closable: false, maximizable: propiedades.maximizable && !propiedades.cargando, dismissableMask: false })
let inicioExterior = false
let contenidoSuperficie

function alAbrir() {
  abrir()
  void enfocarSuperficie()
}

async function enfocarSuperficie() {
  await nextTick()
  const elemento = contenidoSuperficie?.closest('.superficie-interaccion')
  superficie.value = elemento
  if (!propiedades.modelValue || !elemento || elemento.contains(document.activeElement)) return
  const inicial = elemento.querySelector('[autofocus]:not(:disabled)')
  const destino = inicial ?? elemento
  destino.focus()
}

function registrarSuperficie(elemento) {
  contenidoSuperficie = elemento
  superficie.value = elemento?.closest('.superficie-interaccion')
}

function iniciarCierreExterior(evento) {
  inicioExterior = evento.target === evento.currentTarget
  if (inicioExterior && propiedades.modal) evento.preventDefault()
}

function cerrarExterior(evento) {
  if (inicioExterior && evento.target === evento.currentTarget && propiedades.cerrarAlExterior && propiedades.modal) {
    solicitarCierre(MOTIVOS_CIERRE.exterior)
  }
}
</script>

<template>
  <component
    :is="panel ? Drawer : Dialog"
    v-bind="opciones"
    :visible="modelValue"
    :modal="modal"
    :close-on-escape="false"
    :pt="{
      root: {
        ...$attrs,
        class: [$attrs.class, 'superficie-interaccion', {
          'superficie-interaccion--panel': panel,
          'superficie-interaccion--panel-no-modal': panel && !modal,
          'superficie-interaccion--vertical': panel && vertical,
          'superficie-interaccion--completa': tamano === 'completo',
        }],
        style: [$attrs.style, { '--dimension-interaccion': dimension }],
        'aria-labelledby': $attrs['aria-labelledby'] ?? (!$attrs['aria-label'] && (titulo || $slots.encabezado) ? identificador : null),
        'aria-label': $attrs['aria-label'] || (titulo || $slots.encabezado ? undefined : t('tabla.acciones')),
        'aria-describedby': descripcion ? identificador + '-descripcion' : $attrs['aria-describedby'],
        tabindex: -1,
        onKeydown: alPulsarTecla,
        'aria-busy': cargando || undefined,
      },
      mask: {
        onPointerdown: iniciarCierreExterior,
        onClick: cerrarExterior,
      },
      header: { class: 'superficie-interaccion__encabezado' },
      content: { class: 'superficie-interaccion__contenido' },
      footer: { class: 'superficie-interaccion__pie' },
    }"
    @show="alAbrir"
    @after-show="panel && enfocarSuperficie()"
    @hide="!panel && cerrar()"
    @after-hide="panel && cerrar()"
  >
    <template #header>
      <div class="superficie-interaccion__titulos">
        <div :id="identificador" class="superficie-interaccion__titulo">
          <IconoBase v-if="icono" :nombre="icono" :tamano="18" />
          <slot name="encabezado"><h2 v-if="titulo">{{ titulo }}</h2></slot>
        </div>
        <p v-if="descripcion" :id="identificador + '-descripcion'">{{ descripcion }}</p>
      </div>
      <BotonIcono
        v-if="cerrable"
        icono="cerrar"
        :etiqueta="t('acciones.cerrar')"
        :autofocus="!enfocarContenido && !$slots.acciones && !bloquearCierre && !cargando"
        :deshabilitado="bloquearCierre || cargando"
        @click="solicitarCierre()"
      />
    </template>

    <div :ref="registrarSuperficie">
      <p v-if="cargando" class="superficie-interaccion__estado" role="status">{{ t('estados.cargando') }}</p>
      <slot />
    </div>

    <template v-if="$slots.acciones || $slots.pie" #footer>
      <slot name="pie" />
      <BarraAcciones v-if="$slots.acciones" class="superficie-interaccion__acciones">
        <slot name="acciones" />
      </BarraAcciones>
    </template>
  </component>
</template>

<style>
.superficie-interaccion {
  box-sizing: border-box;
  width: min(var(--dimension-interaccion), calc(100vw - 2 * var(--erp-espacio-3)));
  max-height: calc(100dvh - 2 * var(--erp-espacio-3));
  background: var(--erp-color-superficie);
  color: var(--erp-color-texto);
  border: var(--erp-borde-grosor) solid var(--erp-color-borde);
  box-shadow: var(--erp-sombra-lg);
}
.superficie-interaccion[data-p~="maximized"] { width: 100vw; height: 100dvh; max-height: 100dvh; }
.superficie-interaccion--completa { height: calc(100dvh - 2 * var(--erp-espacio-3)); }
.superficie-interaccion--panel { width: min(var(--dimension-interaccion), 100vw); max-height: 100dvh; height: 100dvh; }
.superficie-interaccion--panel-no-modal > [data-p-hidden-focusable] { display: none; }
.superficie-interaccion--vertical { width: 100vw; height: min(var(--dimension-interaccion), 100dvh); }
.superficie-interaccion__encabezado,
.superficie-interaccion__pie {
  flex: 0 0 auto;
  gap: var(--erp-separacion-elementos);
  padding: var(--erp-padding-contenedor);
}
.superficie-interaccion__encabezado { border-bottom: var(--erp-borde-grosor) solid var(--erp-color-borde); }
.superficie-interaccion__pie { display: grid; border-top: var(--erp-borde-grosor) solid var(--erp-color-borde); }
.superficie-interaccion__contenido {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  padding: var(--erp-padding-formulario);
}
.superficie-interaccion__titulos { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.superficie-interaccion__titulo { display: flex; align-items: center; gap: var(--erp-separacion-elementos); }
.superficie-interaccion__titulo h2 { margin: 0; font-size: var(--erp-texto-md); font-weight: 600; }
.superficie-interaccion__titulos p,
.superficie-interaccion__estado { margin: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
@media (max-width: 560px) {
  .superficie-interaccion--panel { width: 100vw; }
}
</style>
