<script setup>
import { puedeConsultarHistorialCotizacion } from '../../servicios/historial-comercial.servicio'
import { puedeConsultarCompromiso } from '../../servicios/contexto-compromiso-cotizacion'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import AccionesResponsabilidadCotizacion from '../../componentes/AccionesResponsabilidadCotizacion.vue'
import { puedeConsultarLlamadasCotizacion } from '../../servicios/llamadas.servicio'
import PaginaDetalle from '@/compartido/componentes/crud/PaginaDetalle.vue'
import ControlPermiso from '@/compartido/componentes/seguridad/ControlPermiso.vue'
import { useCotizacionesCrm } from '../../composables/useCotizacionesCrm'
import { PERMISOS_COTIZACIONES, requisitosCotizacion, rutasVinculosCotizacion } from '../../configuraciones/cotizaciones-crm.configuracion'

const ruta = useRoute()
const { t } = useI18n()
const id = computed(() => ruta.params.id)
const { consulta, cargar, puedeCargar, puedeVincular, errorDisponibilidad } = useCotizacionesCrm({ modo: 'detalle', id })
const campos = [
  'folio', 'origen.sistema', 'origen.identificador', 'origen.empresaId', 'origen.sucursalId',
  'nombreCliente', 'codigoClienteHistorico', 'clienteHistoricoId', 'correoCliente', 'contactoCliente',
  'telefonoCliente', 'faxCliente', 'referenciaCliente', 'exwCliente', 'creadaEn', 'enviadaEn',
  'estadoOriginal', 'estadoVentaOriginal', 'descripcionValidacion', 'moneda',
]
const grupos = {
  facturacion: ['empresa', 'calle', 'numero', 'ciudad', 'codigoPostal', 'pais'],
  envio: ['empresa', 'calle', 'numero', 'ciudad', 'codigoPostal', 'pais'],
  destinoFinal: ['empresa', 'calle', 'numero', 'ciudad', 'codigoPostal', 'pais'],
  informacionComercial: ['correo', 'condiciones', 'validaHasta', 'vendedorHistorico'],
}
const detallar = (campo, seccion = 'general') => ({
  id: campo, campo, seccion, claveEtiqueta: `crm.cotizaciones.campos.${campo.split('.').at(-1)}`,
})
const configuracion = {
  secciones: ['general', ...Object.keys(grupos)].map((clave, orden) => ({ id: clave, orden, claveTitulo: `crm.cotizaciones.secciones.${clave}` })),
  campos: [...campos.map((campo) => detallar(campo)), ...Object.entries(grupos).flatMap(([grupo, propiedades]) =>
    propiedades.map((propiedad) => detallar(`${grupo}.${propiedad}`, grupo)))],
}
</script>

<template>
  <PaginaDetalle clave-titulo="crm.cotizaciones.detalle" :referencia="id" :consulta="consulta" :configuracion="configuracion"
    :error-carga="errorDisponibilidad" :mostrar-recargar="puedeCargar" :permitir-reintentar-carga="puedeCargar"
    :regresar="{ name: 'crm-cotizaciones' }" @reintentar-carga="cargar">
    <template #acciones>
      <ControlPermiso v-if="consulta.registro.value" v-bind="requisitosCotizacion(PERMISOS_COTIZACIONES.partidas)">
        <RouterLink :to="{ name: 'crm-cotizacion-partidas', params: { id } }">{{ t('crm.cotizaciones.partidas') }}</RouterLink>
      </ControlPermiso>
      <RouterLink v-if="puedeVincular && consulta.registro.value" :to="{ name: 'crm-cotizacion-vincular', params: { id } }">
        {{ t('crm.cotizaciones.vincular') }}
      </RouterLink>
      <RouterLink v-if="consulta.registro.value && puedeConsultarHistorialCotizacion()" :to="{ name: 'crm-cotizacion-historial', params: { id } }">
        {{ t('crm.historial.cotizacion.titulo') }}
      </RouterLink>
      <AccionesResponsabilidadCotizacion v-if="consulta.registro.value" :registro="consulta.registro.value" />
    </template>
    <template #campo-moneda="{ valor }">{{ valor ?? t('crm.cotizaciones.monedaNoConfirmada') }}</template>
    <template #contenido-adicional="{ registro }">
      <section v-if="registro && puedeConsultarLlamadasCotizacion()">
        <h2>{{ t('crm.llamadas.cotizacion.relacionadas') }}</h2>
        <RouterLink :to="{ name: 'crm-cotizacion-llamadas', params: { id: registro.id } }">{{ t('crm.llamadas.cotizacion.consultar') }}</RouterLink>
      </section>
      <section v-for="tipo in ['seguimientos', 'tareas']" v-show="registro && puedeConsultarCompromiso(tipo)" :key="tipo">
        <RouterLink v-if="registro && puedeConsultarCompromiso(tipo)" :to="{ name: `crm-cotizacion-${tipo}`, params: { id: registro.id } }">
          {{ t(`crm.compromisosCotizacion.${tipo}`) }}
        </RouterLink>
      </section>
      <section v-if="registro && Object.hasOwn(registro, 'asignacion')">
        <h2>{{ t('crm.asignacionesCotizacion.responsable') }}</h2>
        <p>{{ registro.asignacion?.ejecutivo.nombre ?? '—' }} ·
          {{ t(registro.asignacion ? 'crm.asignacionesCotizacion.vigente' : 'crm.asignacionesCotizacion.sinAsignar') }}</p>
      </section>
      <section v-if="registro && Object.keys(registro.vinculos).length">
        <h2>{{ t('crm.cotizaciones.campos.vinculos') }}</h2>
        <ul>
          <li v-for="(destino, campo) in registro.vinculos" :key="campo">
            {{ t(`crm.cotizaciones.campos.${campo}`) }}
            <RouterLink :to="{ name: rutasVinculosCotizacion[campo], params: { id: destino } }">{{ destino }}</RouterLink>
          </li>
        </ul>
      </section>
    </template>
  </PaginaDetalle>
</template>
