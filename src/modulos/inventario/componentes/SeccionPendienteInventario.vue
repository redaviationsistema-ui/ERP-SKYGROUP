<script setup>
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import EncabezadoPagina from '@/compartido/componentes/estructura/EncabezadoPagina.vue'
import EstadoBase from '@/compartido/componentes/estados/EstadoBase.vue'
import EstadoSolicitud from '@/compartido/componentes/estados/EstadoSolicitud.vue'
import EstadoVacio from '@/compartido/componentes/estados/EstadoVacio.vue'
import TarjetaBase from '@/compartido/componentes/tarjetas/TarjetaBase.vue'
import { useDisponibilidadInventario } from '../composables/useRecursoInventario'

const propiedades = defineProps({ recurso: { type: String, required: true } })
const { t } = useI18n()
const disponibilidad = useDisponibilidadInventario(() => propiedades.recurso)
</script>

<template>
  <div class="seccion-pendiente-inventario" :data-testid="`inventario-seccion-${recurso}`" :data-estado-servicio="disponibilidad">
    <EncabezadoPagina :titulo="t(`inventario.secciones.${recurso}`)" icono="modulos.inventario">
      <template #acciones>
        <EstadoBase :etiqueta="t('modulos.estadosImplementacion.pendiente')" variante="advertencia" icono="estados.pendiente" />
      </template>
    </EncabezadoPagina>
    <TarjetaBase>
      <EstadoSolicitud estado="inactivo">
        <template #inactivo>
          <EstadoVacio :titulo="t('inventario.pendiente')"
            :descripcion="disponibilidad === 'configurado' ? undefined : t('inventario.servicioNoDisponible')" icono="estados.pendiente" />
        </template>
      </EstadoSolicitud>
      <template #pie>
        <RouterLink :to="{ name: 'inventario' }">{{ t('inventario.volver') }}</RouterLink>
      </template>
    </TarjetaBase>
  </div>
</template>

<style scoped>
.seccion-pendiente-inventario { display: grid; min-width: 0; gap: var(--erp-separacion-elementos); }
</style>
