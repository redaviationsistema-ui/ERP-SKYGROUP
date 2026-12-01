<script setup>
import { useCatalogoLineasSolicitud } from '../../composables/useCatalogoLineasSolicitud'
import { computed, defineAsyncComponent, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaDetalle from '@/compartido/componentes/crud/PaginaDetalle.vue'
import { useClientes } from '../../composables/useClientes'
import { useContactos } from '../../composables/useContactos'
import { useProspectos } from '../../composables/useProspectos'
import { useOportunidades } from '../../composables/useOportunidades'
import { useEstadoCrm } from '../../composables/useEstadoCrm'
import { clientesDetalle } from '../../configuraciones/clientes-detalle.configuracion'
import { contactosDetalle } from '../../configuraciones/contactos-detalle.configuracion'
import { prospectosDetalle } from '../../configuraciones/prospectos-detalle.configuracion'
import { oportunidadesDetalle } from '../../configuraciones/oportunidades-detalle.configuracion'
import { servicioClientes, servicioContactos, servicioProspectos, servicioOportunidades } from '../../servicios'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import ControlPermiso from '@/compartido/componentes/seguridad/ControlPermiso.vue'
import { autorizacionEscrituraDemostracionCrm } from '../../composables/useEstadoCrm'
import { presentarPresupuesto } from '../../utilidades/presentarPresupuesto'

const CotizacionesRelacionadas = defineAsyncComponent(() => import('../../componentes/CotizacionesRelacionadas.vue'))
const propiedades = defineProps({ recurso: { type: String, required: true } })
const ruta = useRoute()
const router = useRouter()
const { t } = useI18n()
const formatos = useFormatosRegionales()
const { demostracion } = useEstadoCrm()
const esCliente = propiedades.recurso === 'clientes'
const esProspecto = propiedades.recurso === 'prospectos'
const esOportunidad = propiedades.recurso === 'oportunidades'
const catalogo = useCatalogoLineasSolicitud({ incluirInactivas: true, habilitado: esProspecto || esOportunidad })
const singularRecurso = esOportunidad ? 'oportunidad' : propiedades.recurso.slice(0, -1)
const consulta = esCliente ? useClientes({ modo: 'registro' }) : esProspecto ? useProspectos({ modo: 'registro' }) : esOportunidad ? useOportunidades({ modo: 'registro' }) : useContactos({ modo: 'registro' })
const configuracion = esCliente ? clientesDetalle : esProspecto ? prospectosDetalle : esOportunidad ? oportunidadesDetalle : contactosDetalle
const servicio = esCliente ? servicioClientes : esProspecto ? servicioProspectos : esOportunidad ? servicioOportunidades : servicioContactos
const disponible = computed(() => demostracion.value || servicio.disponible)
const errorCarga = computed(() => !disponible.value ? { tipo: 'disponibilidad', claveMensaje: `crm.${propiedades.recurso}.noDisponible` } : consulta.error.value)
const claveTitulo = `crm.${propiedades.recurso}.detalle.titulo`
const registroActual = computed(() => consulta.registro?.value ?? null)
function crearTareaContextual() {
  const registro = registroActual.value
  if (!registro?.id) return
  const query = {}
  const tipo = propiedades.recurso
  query[tipo === 'clientes' ? 'cliente' : tipo === 'prospectos' ? 'prospecto' : tipo === 'oportunidades' ? 'oportunidad' : 'contacto'] = String(registro.id)
  if (registro.empresa || registro.empresaComercial) query.empresa = String(idReferencia(registro.empresa ?? registro.empresaComercial))
  if (registro.cliente) query.cliente = String(idReferencia(registro.cliente))
  if (registro.prospecto) query.prospecto = String(idReferencia(registro.prospecto))
  if (tipo === 'contactos' && registro.empresa) query.contacto = String(registro.id)
  void router.push({ name: 'crm-tarea-crear', query })
}
function abrirHistorialContextual() {
  const registro = registroActual.value
  if (registro?.id) void router.push({ name: 'crm-historial-entidad', params: { tipo: propiedades.recurso, id: String(registro.id) } })
}
function consultar() { if (disponible.value) void consulta.consultar(ruta.params.id).catch(() => {}) }
function idReferencia(valor) { return valor && typeof valor === 'object' ? valor.id : valor }
function etiquetaReferencia(valor) { return valor && typeof valor === 'object' ? valor.nombre ?? String(valor.id) : valor ?? '—' }
function presentarProbabilidad(valor) { return valor == null ? '—' : `${formatos.formatearNumero(valor)} %` }
onMounted(consultar)
</script>

<template>
  <PaginaDetalle :clave-titulo="claveTitulo" :referencia="ruta.params.id" :consulta="consulta" :configuracion="configuracion" :error-carga="errorCarga" :mostrar-editar="demostracion" :editar="{ name: `crm-${singularRecurso}-editar`, params: { id: ruta.params.id } }" @reintentar-carga="consultar">
    <template #acciones>
      <BotonBase :etiqueta="t('crm.historial.verHistorialEntidad')" variante="secundario" :deshabilitado="!registroActual?.id" @click="abrirHistorialContextual" />
      <ControlPermiso v-if="demostracion" v-bind="autorizacionEscrituraDemostracionCrm"><template #default><BotonBase :etiqueta="t('crm.tareas.crearDesdeRecurso')" variante="secundario" @click="crearTareaContextual" /></template></ControlPermiso>
    </template>
    <template #contenido-adicional="{ registro }">
      <p v-if="demostracion" class="aviso-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</p>
      <CotizacionesRelacionadas v-if="registro && (esCliente || esProspecto || esOportunidad)"
        :campo="esCliente ? 'clienteId' : esProspecto ? 'prospectoId' : 'oportunidadId'" :id="registro.id" />
    </template>
    <template #campo-empresaComercial="{ registro }">
      <RouterLink v-if="idReferencia(registro.empresaComercial)" :to="{ name: 'crm-empresa-detalle', params: { id: idReferencia(registro.empresaComercial) } }">{{ etiquetaReferencia(registro.empresaComercial) }}</RouterLink>
      <span v-else>—</span>
    </template>
    <template #campo-empresa="{ registro }">
      <RouterLink v-if="idReferencia(registro.empresa)" :to="{ name: 'crm-empresa-detalle', params: { id: idReferencia(registro.empresa) } }">{{ etiquetaReferencia(registro.empresa) }}</RouterLink>
      <span v-else>—</span>
    </template>
    <template #campo-cliente="{ registro }">
      <RouterLink v-if="idReferencia(registro.cliente)" :to="{ name: 'crm-cliente-detalle', params: { id: idReferencia(registro.cliente) } }">{{ etiquetaReferencia(registro.cliente) }}</RouterLink>
      <span v-else>—</span>
    </template>
    <template #campo-presupuestoEstimado="{ registro }"><span data-testid="presupuesto-estimado" :data-valor="registro.presupuestoEstimado?.valor" :data-moneda="registro.presupuestoEstimado?.moneda">{{ presentarPresupuesto(registro.presupuestoEstimado, formatos.idioma.value) }}</span></template>
    <template #campo-categoriaInteres="{ registro }">{{ etiquetaReferencia(registro.categoriaInteres) }}</template>
    <template #campo-calificacionComercial="{ registro }">{{ etiquetaReferencia(registro.calificacionComercial) }}</template>
    <template #campo-estado="{ registro }">{{ etiquetaReferencia(registro.estado) }}</template>
    <template #campo-ejecutivoAsignado="{ registro }">{{ etiquetaReferencia(registro.ejecutivoAsignado) }}</template>
    <template #campo-fechaProximoSeguimiento="{ registro }">{{ registro.fechaProximoSeguimiento ? formatos.formatearFecha(registro.fechaProximoSeguimiento) : '—' }}</template>
    <template #campo-lineaNegocioId="{ valor }">{{ catalogo.nombreLinea(valor) ?? t('crm.clasificacion.sinLinea') }}</template>
    <template #campo-solicitudComercialId="{ valor }">
      <RouterLink v-if="valor != null" :to="{ name: 'crm-solicitud-comercial-detalle', params: { id: valor } }">{{ valor }}</RouterLink>
      <span v-else>—</span>
    </template>
    <template #campo-prospecto="{ registro }"><RouterLink v-if="idReferencia(registro.prospecto)" :to="{ name: 'crm-prospecto-detalle', params: { id: idReferencia(registro.prospecto) } }">{{ etiquetaReferencia(registro.prospecto) }}</RouterLink><span v-else>—</span></template>
    <template #campo-importeEstimado="{ registro }"><span data-testid="importe-oportunidad" :data-valor="registro.importeEstimado?.valor" :data-moneda="registro.importeEstimado?.moneda">{{ presentarPresupuesto(registro.importeEstimado, formatos.idioma.value) }}</span></template>
    <template #campo-probabilidad="{ registro }">{{ presentarProbabilidad(registro.probabilidad) }}</template>
    <template #campo-etapaComercial="{ registro }">{{ etiquetaReferencia(registro.etapaComercial) }}</template>
    <template #campo-categoriaComercial="{ registro }">{{ etiquetaReferencia(registro.categoriaComercial) }}</template>
    <template #campo-ejecutivoResponsable="{ registro }">{{ etiquetaReferencia(registro.ejecutivoResponsable) }}</template>
    <template #campo-fechaEstimadaCierre="{ registro }">{{ registro.fechaEstimadaCierre ? formatos.formatearFecha(registro.fechaEstimadaCierre) : '—' }}</template>
  </PaginaDetalle>
</template>

<style scoped>
.aviso-demostracion { width: fit-content; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
</style>
