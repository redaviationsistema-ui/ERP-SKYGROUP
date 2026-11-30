<script setup>
import { computed } from 'vue'
import { useAutorizacion } from '@/compartido/composables/useAutorizacion'

const propiedades = defineProps({
  permiso: { type: String, default: '' },
  permisos: { type: Array, default: () => [] },
  roles: { type: Array, default: () => [] },
  modo: { type: String, default: 'todos', validator: (valor) => ['todos', 'cualquiera'].includes(valor) },
  alcanceEmpresarial: { type: String, default: undefined, validator: (valor) => valor === undefined || ['global', 'empresa', 'sucursal'].includes(valor) },
  requiereContextoEmpresarial: Boolean,
  empresaId: { type: [String, Number], default: undefined },
  sucursalId: { type: [String, Number], default: undefined },
  mostrarDenegado: Boolean,
})

const autorizacion = useAutorizacion()
const requisitos = computed(() => {
  const requiereEvaluacion = propiedades.permiso || propiedades.permisos.length || propiedades.roles.length
    || propiedades.alcanceEmpresarial || propiedades.requiereContextoEmpresarial
    || propiedades.empresaId !== undefined || propiedades.sucursalId !== undefined
  if (!requiereEvaluacion) return null
  return {
    ...(propiedades.permiso ? { permiso: propiedades.permiso } : {}),
    ...(propiedades.permisos.length ? { permisos: propiedades.permisos } : {}),
    ...(propiedades.roles.length ? { roles: propiedades.roles } : {}),
    modo: propiedades.modo,
    ...(propiedades.alcanceEmpresarial ? { alcanceEmpresarial: propiedades.alcanceEmpresarial } : {}),
    ...(propiedades.requiereContextoEmpresarial ? { requiereContextoEmpresarial: true } : {}),
    ...(propiedades.empresaId !== undefined ? { empresaId: propiedades.empresaId } : {}),
    ...(propiedades.sucursalId !== undefined ? { sucursalId: propiedades.sucursalId } : {}),
  }
})
const estado = computed(() => autorizacion.evaluar(requisitos.value))
</script>

<template>
  <slot v-if="estado.autorizado" :autorizacion="estado" :autorizado="true" />
  <slot v-else-if="mostrarDenegado && $slots.denegado" name="denegado" :autorizacion="estado" :autorizado="false" />
  <slot v-else-if="mostrarDenegado" name="alternativo" :autorizacion="estado" :autorizado="false" />
</template>
