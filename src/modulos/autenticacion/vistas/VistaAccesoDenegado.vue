<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import { useModulos } from '@/compartido/composables/useModulos'
import ContenedorPagina from '@/layouts/componentes/ContenedorPagina.vue'
import EncabezadoPagina from '@/compartido/componentes/estructura/EncabezadoPagina.vue'
import EstadoBase from '@/compartido/componentes/estados/EstadoBase.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'

const { t } = useI18n({ useScope: 'global' })
const { modulosNavegables } = useModulos()
const destinoAutorizado = computed(() => modulosNavegables.value[0]?.id ?? 'inicio')
</script>

<template>
  <ContenedorPagina class="vista-acceso-denegado" ancho-maximo="760px" data-testid="vista-acceso-denegado">
    <EncabezadoPagina
      :titulo="t('autorizacion.accesoDenegado.titulo')"
      :descripcion="t('autorizacion.accesoDenegado.descripcion')"
      icono="estados.restringido"
    />
    <EstadoBase :etiqueta="t('autorizacion.accesoDenegado.estado')" variante="advertencia" icono="estados.restringido" />
    <RouterLink class="vista-acceso-denegado__enlace" :to="{ name: destinoAutorizado }">
      <BotonBase :etiqueta="t('autorizacion.accesoDenegado.regresar')" icono="acciones.regresar" />
    </RouterLink>
  </ContenedorPagina>
</template>

<style scoped>
.vista-acceso-denegado { display: grid; align-content: start; gap: var(--erp-espacio-4); }
.vista-acceso-denegado__enlace { justify-self: start; text-decoration: none; }
</style>
