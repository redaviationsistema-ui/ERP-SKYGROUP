<script setup>
import { useAutorizacion } from '@/compartido/composables/useAutorizacion'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { REPORTES_CRM } from '../configuraciones/reportes-crm.configuracion'
import ContenedorPagina from '@/layouts/componentes/ContenedorPagina.vue'
import EncabezadoPagina from '@/compartido/componentes/estructura/EncabezadoPagina.vue'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import NavegacionContextual from '@/layouts/componentes/navegacion/NavegacionContextual.vue'
import NavegacionSeccionesCrm from '../componentes/NavegacionSeccionesCrm.vue'

const { t } = useI18n({ useScope: 'global' })
const { puede } = useAutorizacion()
const reportes = computed(() => REPORTES_CRM.filter(({ requisitos }) => !requisitos || puede(requisitos)).map((reporte) => ({ ...reporte, titulo: t(`${reporte.clave}.titulo`), descripcion: t(`${reporte.clave}.descripcion`) })))
</script>

<template>
  <ContenedorPagina class="vista-reportes-crm">
    <NavegacionContextual><template #navegacionSecundaria><NavegacionSeccionesCrm /></template></NavegacionContextual>
    <EncabezadoPagina aeronautico :titulo="t('crm.reportes.titulo')" :descripcion="t('crm.reportes.descripcion')" icono="modulos.reportes" />
    <p class="vista-reportes-crm__nota" role="status">{{ t('crm.reportes.disponibilidad') }}</p>
    <ul class="vista-reportes-crm__lista">
      <li v-for="reporte in reportes" :key="reporte.id">
        <RouterLink class="vista-reportes-crm__enlace" :to="{ name: reporte.ruta }">
          <IconoBase :nombre="reporte.icono" :tamano="19" />
          <span><strong>{{ reporte.titulo }}</strong><small>{{ reporte.descripcion }}</small></span>
        </RouterLink>
      </li>
    </ul>
  </ContenedorPagina>
</template>

<style scoped>
.vista-reportes-crm { display: grid; gap: var(--erp-separacion-elementos); padding-block-end: var(--erp-espacio-6); }
.vista-reportes-crm__nota { margin: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
.vista-reportes-crm__lista { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr)); gap: var(--erp-espacio-2); margin: 0; padding: 0; list-style: none; }
.vista-reportes-crm__enlace { display: flex; min-height: 4.5rem; align-items: flex-start; gap: var(--erp-espacio-2); padding: var(--erp-padding-contenedor); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-tarjeta); color: var(--erp-color-texto); background: var(--erp-color-superficie); text-decoration: none; }
.vista-reportes-crm__enlace:hover { border-color: var(--erp-color-primario); }
.vista-reportes-crm__enlace:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
.vista-reportes-crm__enlace > :first-child { flex: 0 0 auto; color: var(--erp-color-primario); }
.vista-reportes-crm__enlace span { display: grid; gap: var(--erp-espacio-1); }
.vista-reportes-crm__enlace small { color: var(--erp-color-texto-secundario); }
</style>
