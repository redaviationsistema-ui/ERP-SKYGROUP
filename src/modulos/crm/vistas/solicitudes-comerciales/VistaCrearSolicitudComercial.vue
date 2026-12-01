<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import PaginaCreacion from '@/compartido/componentes/crud/PaginaCreacion.vue'
import { useProteccionFormulario } from '@/compartido/composables/useProteccionFormulario'
import { useCatalogoLineasSolicitud } from '../../composables/useCatalogoLineasSolicitud'
import { useSolicitudesComerciales } from '../../composables/useSolicitudesComerciales'
import { SolicitudComercialCreacionSchema } from '../../contratos/solicitudes-comerciales.contratos'
import { crearCamposSolicitudComercial, solicitudesComercialesFormulario } from '../../configuraciones/solicitudes-comerciales.configuracion'
import { servicioSolicitudesComerciales } from '../../servicios'

const router = useRouter()
const { t } = useI18n()
const catalogo = useCatalogoLineasSolicitud()
const formularioConfiguracion = computed(() => ({ ...solicitudesComercialesFormulario, campos: crearCamposSolicitudComercial({ opcionesLineas: () => catalogo.opciones.value, deshabilitarLinea: () => !catalogo.opciones.value.length, traducir: t }) }))
const disponible = computed(() => catalogo.demostracion.value || servicioSolicitudesComerciales.disponible)
const solicitud = useSolicitudesComerciales({
  modo: 'formulario', esquema: SolicitudComercialCreacionSchema,
  valoresIniciales: {
    referenciaExterna: '', lineaNegocioId: '',
    interesado: { nombre: '', empresa: '', correo: '', telefono: '' },
    canal: 'capturaAdministrativa', fuenteOrigen: '', fechaRecepcion: new Date().toISOString().slice(0, 10),
    asunto: '', descripcion: '', estadoAtencion: 'recibida', prioridad: 'normal',
    clienteId: '', prospectoId: '', oportunidadId: '', ejecutivoId: '', observaciones: '', datosOriginales: null, datosEspecializados: {},
  },
})
const proteccion = useProteccionFormulario(solicitud.formulario)
const errorCarga = computed(() => !disponible.value ? { tipo: 'disponibilidad', claveMensaje: 'crm.solicitudesComerciales.noDisponible' } : undefined)

async function guardar() {
  const respuesta = await solicitud.guardar()
  if (respuesta?.datos) await router.push({ name: 'crm-solicitud-comercial-detalle', params: { id: respuesta.datos.id } })
}
function salir() { void router.push({ name: 'crm-solicitudes-comerciales' }) }
</script>

<template>
  <PaginaCreacion
    clave-titulo="crm.solicitudesComerciales.crear.titulo"
    :configuracion="formularioConfiguracion" :formulario="solicitud.formulario" :proteccion="proteccion"
    :error-carga="errorCarga" :error-guardado="solicitud.errorGuardado.value"
    :acciones="{ guardar: { deshabilitado: !disponible || !catalogo.opciones.value.length } }"
    @guardar="guardar" @salir="salir" @restablecer="solicitud.restablecer"
  >
    <template v-if="catalogo.demostracion.value" #encabezado><p class="solicitud__demo" role="status">{{ $t('crm.empresas.demostracion') }}</p></template>
  </PaginaCreacion>
</template>

<style scoped>
.solicitud__demo { width: fit-content; padding: var(--erp-espacio-1) var(--erp-espacio-2); border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
</style>
