<script setup>
import { computed, nextTick, ref, useId, watch } from 'vue'
import { useRouter, useRoute, isNavigationFailure, NavigationFailureType } from 'vue-router'
import { useI18n } from 'vue-i18n'
import ModalBase from '../interacciones/ModalBase.vue'
import EntradaTexto from '../formularios/EntradaTexto.vue'
import IconoBase from '../iconografia/IconoBase.vue'
import EstadoVacio from '../estados/EstadoVacio.vue'
import { useBusquedaModulos } from '../../composables/useBusquedaModulos'

const abierta = defineModel({ type: Boolean, default: false })
const emitir = defineEmits(['navegar'])
const { t } = useI18n()
const router = useRouter()
const ruta = useRoute()
const consulta = ref('')
const posicion = ref(0)
const navegando = ref(false)
const resultados = useBusquedaModulos(consulta)
const lista = useId()
const seleccionado = computed(() => resultados.value[posicion.value])
let cambioRuta = false

watch(resultados, () => { posicion.value = 0 })
watch(abierta, (visible) => {
  if (!visible) return
  consulta.value = ''
  posicion.value = 0
})

function mover(paso) {
  const cantidad = resultados.value.length
  if (!cantidad || navegando.value) return
  posicion.value = (posicion.value + paso + cantidad) % cantidad
  document.getElementById(lista + '-' + seleccionado.value.id)?.scrollIntoView({ block: 'nearest' })
}

async function seleccionar(modulo = seleccionado.value) {
  if (!modulo || navegando.value || !abierta.value) return
  navegando.value = true
  const origen = ruta.fullPath
  try {
    const fallo = await router.push({ name: modulo.id })
    if (!fallo || isNavigationFailure(fallo, NavigationFailureType.duplicated)) {
      cambioRuta = origen !== ruta.fullPath
      abierta.value = false
    }
  } finally {
    navegando.value = false
  }
}

async function alCerrar() {
  if (!cambioRuta) return
  cambioRuta = false
  await nextTick()
  emitir('navegar')
}
</script>

<template>
  <ModalBase v-model="abierta" :titulo="t('navegacion.buscarModulo')" tamano="normal" enfocar-contenido :bloquear-cierre="navegando" @cerrar="alCerrar">
    <EntradaTexto
      v-model="consulta"
      :etiqueta="t('acciones.buscar')"
      icono="buscar"
      autofocus
      role="combobox"
      autocomplete="off"
      aria-autocomplete="list"
      :aria-expanded="resultados.length > 0"
      :aria-controls="lista"
      :aria-activedescendant="seleccionado ? lista + '-' + seleccionado.id : undefined"
      @keydown.down.prevent="mover(1)"
      @keydown.up.prevent="mover(-1)"
      @keydown.enter.prevent="!$event.isComposing && seleccionar()"
    />
    <EstadoVacio v-if="!resultados.length" role="status" :titulo="t('mensajes.sinResultados')" />
    <ul v-show="resultados.length" :id="lista" role="listbox" :aria-label="t('navegacion.buscarModulo')" class="paleta-resultados">
      <li
        v-for="(modulo, indice) in resultados"
        :id="lista + '-' + modulo.id"
        :key="modulo.id"
        role="option"
        :aria-selected="indice === posicion"
        @mousedown.prevent
        @click="seleccionar(modulo)"
      >
        <IconoBase :nombre="modulo.icono" :tamano="18" />
        <span>{{ modulo.titulo }} <small>{{ modulo.tituloGrupo }}</small></span>
      </li>
    </ul>
  </ModalBase>
</template>

<style scoped>
.paleta-resultados { padding: 0; margin: var(--erp-separacion-elementos) 0 0; list-style: none; max-height: 44dvh; overflow: auto; }
.paleta-resultados li { display: flex; align-items: center; gap: var(--erp-separacion-elementos); padding: var(--erp-espacio-2); min-height: var(--erp-altura-elemento-menu); border-radius: var(--erp-radio-md); cursor: pointer; }
.paleta-resultados li:hover, .paleta-resultados [aria-selected="true"] { background: var(--erp-color-superficie-secundaria); outline: 1px solid var(--erp-color-borde-activo); outline-offset: -1px; }
.paleta-resultados small { display: block; color: var(--erp-color-texto-secundario); }
@media (pointer: coarse) { .paleta-resultados li { min-height: max(44px, var(--erp-altura-elemento-menu)); } }
</style>
