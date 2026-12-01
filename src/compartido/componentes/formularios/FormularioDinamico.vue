<script setup>
import { computed, ref, unref, useId, useSlots } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  MODOS_FORMULARIO_DINAMICO,
  TIPOS_CON_OPCIONES,
  prepararConfiguracionFormulario,
} from '@/compartido/contratos/formulario-dinamico.contratos'
import { obtenerValorCampo } from '@/compartido/contratos/formularios.contratos'
import CampoDinamico from './CampoDinamico.vue'
import SeccionFormulario from './SeccionFormulario.vue'
import AccionesFormulario from './AccionesFormulario.vue'
import ResumenErroresFormulario from './ResumenErroresFormulario.vue'
import IndicadorCambios from './IndicadorCambios.vue'

const propiedades = defineProps({
  configuracion: { type: Object, required: true },
  formulario: { type: Object, required: true },
  modo: { type: String, default: 'crear', validator: (modo) => MODOS_FORMULARIO_DINAMICO.includes(modo) },
  cargando: Boolean,
  guardando: Boolean,
  guardadoConfirmado: Boolean,
  deshabilitado: Boolean,
  comoContenido: Boolean,
  errores: { type: Object, default: () => ({}) },
  acciones: { type: Object, default: () => ({}) },
})
const emitir = defineEmits(['guardar', 'cancelar', 'restablecer'])
const { t } = useI18n()
const espacios = useSlots()
const prefijo = `formulario-${useId()}`
const raiz = ref(null)
const grupos = computed(() => prepararConfiguracionFormulario(propiedades.configuracion))
const contexto = computed(() => ({ valores: unref(propiedades.formulario.valores), modo: propiedades.modo }))
const consulta = computed(() => propiedades.modo === 'consultar')
const modificado = computed(() => Boolean(unref(propiedades.formulario.modificado)))
const validando = computed(() => Boolean(unref(propiedades.formulario.validando)))
const guardandoActual = computed(() => propiedades.guardando || Boolean(unref(propiedades.formulario.enviando)))
const controlesBloqueados = computed(() => propiedades.deshabilitado || propiedades.cargando || guardandoActual.value)
const ocupado = computed(() => propiedades.cargando || guardandoActual.value || validando.value)

function resolver(valor) {
  return typeof valor === 'function' ? valor(contexto.value) : valor
}

function resolverCampo(campo) {
  const opciones = TIPOS_CON_OPCIONES.includes(campo.tipo) ? resolver(campo.opciones) : undefined
  if (opciones !== undefined && !Array.isArray(opciones)) {
    throw new TypeError(`Las opciones del campo "${campo.id}" deben ser un arreglo.`)
  }
  const soloLectura = consulta.value || Boolean(resolver(campo.soloLectura))
  return {
    ...campo,
    idControl: `${prefijo}-${campo.id}`,
    opciones,
    soloLectura,
    deshabilitado: controlesBloqueados.value || Boolean(resolver(campo.deshabilitado)),
  }
}

const gruposVisibles = computed(() => grupos.value.map((grupo) => ({
  ...grupo,
  campos: grupo.campos.filter((campo) => campo.visible === undefined || Boolean(resolver(campo.visible))).map(resolverCampo),
})))
const camposVisibles = computed(() => new Map(gruposVisibles.value.flatMap((grupo) => grupo.campos)
  .map((campo) => [campo.ruta, campo])))
const camposConfigurados = computed(() => new Map(grupos.value.flatMap((grupo) => grupo.campos)
  .map((campo) => [campo.ruta, campo])))

const erroresCombinados = computed(() => {
  const mensajesPorRuta = new Map()
  for (const mapa of [unref(propiedades.formulario.errores), propiedades.errores]) {
    for (const [ruta, valor] of Object.entries(mapa ?? {})) {
      const mensajes = (Array.isArray(valor) ? valor : [valor])
        .filter((mensaje) => typeof mensaje === 'string' && mensaje.trim())
      if (mensajes.length) mensajesPorRuta.set(ruta, [...new Set([...(mensajesPorRuta.get(ruta) ?? []), ...mensajes])])
    }
  }
  return mensajesPorRuta
})

function puedeEnfocar(campo) {
  return campo && !campo.deshabilitado && !campo.soloLectura
    && (campo.tipo !== 'personalizado' || espacios[`campo-${campo.id}`])
    && (campo.tipo !== 'radio' || campo.opciones?.some((opcion) => !obtenerValorCampo(opcion, campo.propiedades.campoDeshabilitado ?? 'deshabilitado')))
}

const resumen = computed(() => [...erroresCombinados.value].map(([ruta, mensajes]) => {
  const configurado = camposConfigurados.value.get(ruta)
  return {
    ruta,
    mensajes,
    etiqueta: configurado?.claveEtiqueta ? t(configurado.claveEtiqueta) : ruta,
    enfocable: Boolean(puedeEnfocar(camposVisibles.value.get(ruta))),
  }
}))

function enfocar(ruta) {
  const campo = camposVisibles.value.get(ruta)
  if (!puedeEnfocar(campo) || !raiz.value) return
  const elemento = raiz.value.ownerDocument.getElementById(campo.idControl)
  if (!elemento || !raiz.value.contains(elemento)) return
  const objetivos = [elemento, ...elemento.querySelectorAll('input, button, select, textarea, [tabindex]')]
  const control = objetivos.find((objetivo) => objetivo.tabIndex >= 0 && objetivo.getClientRects().length
    && !objetivo.closest(':disabled, [aria-disabled="true"], [hidden], [inert]'))
  control?.focus()
}

function guardar(evento) {
  // En modo contenido, el diálogo o formulario anfitrión recibe el submit.
  if (propiedades.comoContenido || evento.target !== raiz.value) return
  evento.preventDefault()
  const accion = propiedades.acciones.guardar
  if (!consulta.value && !ocupado.value && !propiedades.deshabilitado && accion && !accion.deshabilitado
    && (!accion.requiereCambios || modificado.value)) emitir('guardar')
}
</script>

<template>
  <component
    :is="comoContenido ? 'div' : 'form'"
    ref="raiz"
    class="formulario-dinamico"
    :novalidate="comoContenido ? undefined : true"
    :aria-busy="ocupado || undefined"
    @submit="guardar"
  >
    <slot v-if="cargando" name="cargando">
      <p class="formulario-dinamico__carga" role="status">{{ t('estados.cargando') }}</p>
    </slot>
    <template v-else>
      <slot name="resumen" :entradas="resumen" :enfocar="enfocar">
        <ResumenErroresFormulario :entradas="resumen" @enfocar="enfocar" />
      </slot>
      <template v-for="grupo in gruposVisibles" :key="grupo.id">
        <SeccionFormulario
          v-if="grupo.campos.length || $slots[`seccion-${grupo.id}`]"
          :clave-titulo="grupo.claveTitulo"
          :clave-descripcion="grupo.claveDescripcion"
          :icono="grupo.icono"
          :columnas="grupo.columnas"
        >
          <CampoDinamico
            v-for="campo in grupo.campos"
            :id="campo.idControl"
            :key="campo.id"
            :campo="campo"
            :valor="formulario.obtenerValor(campo.ruta)"
            :errores="erroresCombinados.get(campo.ruta)"
            :deshabilitado="campo.deshabilitado"
            :solo-lectura="campo.soloLectura"
            :opciones="campo.opciones"
            :style="{ '--columnas-campo': campo.columnas }"
            @actualizar="formulario.establecerValor(campo.ruta, $event)"
            @tocar="formulario.tocarCampo(campo.ruta)"
          >
            <template v-if="campo.tipo === 'personalizado'" #default="ranura">
              <slot :name="`campo-${campo.id}`" v-bind="ranura" />
            </template>
            <template v-if="$slots[`opcion-${campo.id}`]" #opcion="ranura">
              <slot :name="`opcion-${campo.id}`" v-bind="ranura" />
            </template>
          </CampoDinamico>
          <slot :name="`seccion-${grupo.id}`" :modo="modo" :valores="contexto.valores" />
        </SeccionFormulario>
      </template>
      <slot name="indicador" :modificado="modificado" :guardando="guardandoActual" :guardado-confirmado="guardadoConfirmado">
        <IndicadorCambios v-if="!consulta" :modificado="modificado" :guardando="guardandoActual" :guardado-confirmado="guardadoConfirmado" />
      </slot>
    </template>
    <slot
      v-if="!comoContenido"
      name="acciones"
      :ocupado="ocupado"
      :modificado="modificado"
      :modo="modo"
    >
      <AccionesFormulario
        :acciones="acciones"
        :modo="modo"
        :guardando="guardandoActual"
        :guardado-confirmado="guardadoConfirmado"
        :validando="validando"
        :deshabilitado="cargando || deshabilitado"
        :modificado="modificado"
        @cancelar="emitir('cancelar')"
        @restablecer="emitir('restablecer')"
      >
        <template v-if="$slots.accionesAdicionales" #adicionales="ranura">
          <slot name="accionesAdicionales" v-bind="ranura" />
        </template>
      </AccionesFormulario>
    </slot>
  </component>
</template>

<style scoped>
.formulario-dinamico { display: grid; gap: var(--erp-separacion-elementos); min-width: 0; }
.formulario-dinamico__carga { margin: 0; }
.formulario-dinamico :deep(.campo-dinamico) { grid-column: span min(var(--columnas-campo), var(--columnas-activas)); }
</style>
