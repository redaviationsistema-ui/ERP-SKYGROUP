<script setup>
import PaginaFormularioRecurso, { eventosPaginaFormulario, propiedadesPaginaFormulario } from './PaginaFormularioRecurso.vue'

defineProps({
  ...propiedadesPaginaFormulario,
  formulario: { type: Object, required: true },
  cargando: Boolean,
  incertidumbre: Boolean,
  errorCarga: Object,
  errorGuardado: Object,
})
const emitir = defineEmits(eventosPaginaFormulario)
</script>

<template>
  <PaginaFormularioRecurso
    v-bind="$props" class="pagina-creacion" modo="crear"
    :bloquear-guardado="guardadoConfirmado"
    clave-incertidumbre="formulario.creacionIncierta"
    @guardar="emitir('guardar')" @salir="emitir('salir', $event)"
    @restablecer="emitir('restablecer')" @reintentar-carga="emitir('reintentarCarga')"
  >
    <template v-for="(_, nombre) in $slots" #[nombre]="alcance">
      <slot :name="nombre" v-bind="alcance || {}" />
    </template>
  </PaginaFormularioRecurso>
</template>
