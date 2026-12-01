<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import PaginaEdicion from '@/compartido/componentes/crud/PaginaEdicion.vue'
import { useProteccionFormulario } from '@/compartido/composables/useProteccionFormulario'
import { useCatalogoLineasSolicitud } from '../../composables/useCatalogoLineasSolicitud'
import { useSolicitudesComerciales } from '../../composables/useSolicitudesComerciales'
import { SolicitudComercialActualizacionSchema } from '../../contratos/solicitudes-comerciales.contratos'
import { crearCamposSolicitudComercial, solicitudesComercialesFormulario } from '../../configuraciones/solicitudes-comerciales.configuracion'
import { servicioSolicitudesComerciales } from '../../servicios'

const ruta = useRoute()
const router = useRouter()
const { t } = useI18n()
const catalogo = useCatalogoLineasSolicitud()
const formularioConfiguracion = computed(() => ({ ...solicitudesComercialesFormulario, campos: crearCamposSolicitudComercial({ opcionesLineas: () => catalogo.opciones.value, deshabilitarLinea: () => !catalogo.opciones.value.length, traducir: t }) }))
const disponible = computed(() => catalogo.demostracion.value || servicioSolicitudesComerciales.disponible)
const solicitud = useSolicitudesComerciales({
  modo: 'formulario', esquema: SolicitudComercialActualizacionSchema, metodoEdicion: 'patch',
  valoresIniciales: {
    referenciaExterna: '', lineaNegocioId: '', interesado: { nombre: '', empresa: '', correo: '', telefono: '' },
    canal: 'capturaAdministrativa', fuenteOrigen: '', fechaRecepcion: '', asunto: '', descripcion: '',
    estadoAtencion: 'recibida', prioridad: 'normal', clienteId: '', prospectoId: '', oportunidadId: '', ejecutivoId: '', observaciones: '', datosOriginales: null, datosEspecializados: {},
  },
  adaptarRegistro: (registro) => ({
    referenciaExterna: registro.referenciaExterna ?? '', lineaNegocioId: registro.lineaNegocioId,
    interesado: { nombre: registro.interesado.nombre, empresa: registro.interesado.empresa ?? '', correo: registro.interesado.correo ?? '', telefono: registro.interesado.telefono ?? '' },
    canal: registro.canal, fuenteOrigen: registro.fuenteOrigen ?? '', fechaRecepcion: registro.fechaRecepcion,
    asunto: registro.asunto, descripcion: registro.descripcion ?? '', datosOriginales: registro.datosOriginales ?? null,
    datosEspecializados: registro.datosEspecializados ?? {}, estadoAtencion: registro.estadoAtencion, prioridad: registro.prioridad,
    clienteId: registro.clienteId ?? '', prospectoId: registro.prospectoId ?? '', oportunidadId: registro.oportunidadId ?? '',
    ejecutivoId: registro.ejecutivoId ?? '', observaciones: registro.observaciones ?? '',
  }),
  construirPayload: ({ datos }) => datos,
})
const proteccion = useProteccionFormulario(solicitud.formulario, { identificarBorrador: (destino) => destino.params.id })
const errorCarga = computed(() => !disponible.value ? { tipo: 'disponibilidad', claveMensaje: 'crm.solicitudesComerciales.noDisponible' } : solicitud.errorConsulta.value)
onMounted(() => { if (disponible.value) void solicitud.iniciarEdicion(ruta.params.id).catch(() => {}) })

async function guardar() {
  const respuesta = await solicitud.guardar()
  if (respuesta?.datos) await router.push({ name: 'crm-solicitud-comercial-detalle', params: { id: ruta.params.id } })
}
function salir() { void router.push({ name: 'crm-solicitud-comercial-detalle', params: { id: ruta.params.id } }) }
</script>

<template>
  <PaginaEdicion
    clave-titulo="crm.solicitudesComerciales.editar.titulo" :configuracion="formularioConfiguracion"
    :recurso="solicitud" :proteccion="proteccion" :referencia="ruta.params.id" :error-carga="errorCarga"
    :acciones="{ guardar: { deshabilitado: !disponible || !catalogo.opciones.value.length } }"
    permitir-reintentar-carga @guardar="guardar" @salir="salir" @restablecer="solicitud.restablecer"
    @reintentar-carga="solicitud.iniciarEdicion(ruta.params.id)"
  >
    <template v-if="catalogo.demostracion.value" #encabezado><p class="solicitud__demo" role="status">{{ $t('crm.empresas.demostracion') }}</p></template>
  </PaginaEdicion>
</template>

<style scoped>
.solicitud__demo { width: fit-content; padding: var(--erp-espacio-1) var(--erp-espacio-2); border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
</style>
