<script setup>
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import { useCatalogoLineasSolicitud } from '../../composables/useCatalogoLineasSolicitud'
import { PERMISOS_SOLICITUDES_COMERCIALES } from '../../configuraciones/solicitudes-comerciales.configuracion'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PaginaCreacion from '@/compartido/componentes/crud/PaginaCreacion.vue'
import PaginaEdicion from '@/compartido/componentes/crud/PaginaEdicion.vue'
import { useProteccionFormulario } from '@/compartido/composables/useProteccionFormulario'
import { useClientes } from '../../composables/useClientes'
import { useContactos } from '../../composables/useContactos'
import { useProspectos } from '../../composables/useProspectos'
import { useOportunidades } from '../../composables/useOportunidades'
import { useRelacionesComerciales } from '../../composables/useRelacionesComerciales'
import { useEstadoCrm } from '../../composables/useEstadoCrm'
import { ClienteFormularioCreacionSchema, ClienteFormularioActualizacionSchema } from '../../contratos/clientes.contratos'
import { ContactoFormularioCreacionSchema, ContactoFormularioActualizacionSchema } from '../../contratos/contactos.contratos'
import { ProspectoFormularioCreacionSchema, ProspectoFormularioActualizacionSchema } from '../../contratos/prospectos.contratos'
import { OportunidadFormularioCreacionSchema, OportunidadFormularioActualizacionSchema } from '../../contratos/oportunidades.contratos'
import { crearConfiguracionFormularioCliente } from '../../configuraciones/clientes-formulario.configuracion'
import { crearConfiguracionFormularioContacto } from '../../configuraciones/contactos-formulario.configuracion'
import { crearConfiguracionFormularioProspecto } from '../../configuraciones/prospectos-formulario.configuracion'
import { crearConfiguracionFormularioOportunidad } from '../../configuraciones/oportunidades-formulario.configuracion'
import { servicioClientes, servicioContactos, servicioProspectos, servicioOportunidades, servicioSolicitudesComerciales } from '../../servicios'
import EntradaPresupuestoProspecto from '../../componentes/EntradaPresupuestoProspecto.vue'

const propiedades = defineProps({ recurso: { type: String, required: true }, modo: { type: String, default: 'crear' } })
const ruta = useRoute()
const router = useRouter()
const { t } = useI18n()
const { demostracion, sesion } = useEstadoCrm()
const esCliente = propiedades.recurso === 'clientes'
const esProspecto = propiedades.recurso === 'prospectos'
const esOportunidad = propiedades.recurso === 'oportunidades'
const clasifica = esProspecto || esOportunidad
const catalogo = useCatalogoLineasSolicitud({ incluirInactivas: true, habilitado: clasifica })
const puedeConsultarSolicitudes = computed(() => (demostracion.value || servicioSolicitudesComerciales.disponible)
  && autorizarEnSesionActual({ permiso: PERMISOS_SOLICITUDES_COMERCIALES.consultar, alcanceEmpresarial: 'empresa' }))
const entidad = esCliente ? 'cliente' : esProspecto ? 'prospecto' : esOportunidad ? 'oportunidad' : 'contacto'
const relaciones = useRelacionesComerciales({ incluirEmpresas: true, incluirClientes: !esCliente && !esProspecto, incluirProspectos: esOportunidad })
const etapasOportunidad = ref([])
const estadosOportunidad = ref([])
const esquema = esCliente
  ? (propiedades.modo === 'crear' ? ClienteFormularioCreacionSchema : ClienteFormularioActualizacionSchema)
  : esProspecto
    ? (propiedades.modo === 'crear' ? ProspectoFormularioCreacionSchema : ProspectoFormularioActualizacionSchema)
    : esOportunidad
      ? (propiedades.modo === 'crear' ? OportunidadFormularioCreacionSchema : OportunidadFormularioActualizacionSchema)
      : (propiedades.modo === 'crear' ? ContactoFormularioCreacionSchema : ContactoFormularioActualizacionSchema)
const iniciales = esCliente ? {
  tipoCliente: 'individual', nombre: '', razonSocial: '', empresaComercial: '', identificacionFiscal: '', pais: '', monedaPreferida: '', categoriaComercial: '', estado: '', ejecutivoResponsable: '',
  datosContacto: { correoElectronico: '', telefono: '' }, direccion: { linea1: '' }, observaciones: '',
} : esProspecto ? {
  lineaNegocioId: '', solicitudComercialId: '', nombre: '', empresaComercial: '', datosContacto: { correoElectronico: '', telefono: '' },
  origenComercial: '', categoriaInteres: '', productoServicioSolicitado: '',
  presupuestoEstimado: { valor: '', moneda: '' }, calificacionComercial: '', estado: '',
  ejecutivoAsignado: '', fechaProximoSeguimiento: '', observaciones: '',
} : esOportunidad ? {
  lineaNegocioId: '', solicitudComercialId: '', titulo: '', empresa: '', cliente: '', prospecto: '', categoriaComercial: '', productoServicio: '',
  etapaComercial: '', estado: '', importeEstimado: { valor: '', moneda: '' }, probabilidad: null,
  fechaEstimadaCierre: '', ejecutivoResponsable: '', fechaProximoSeguimiento: '', observaciones: '',
} : {
  nombre: '', apellidos: '', cargo: '', empresa: '', cliente: '', contactoPrincipal: false,
  correoElectronico: '', telefono: '', canalContactoPreferido: '', estado: '', observaciones: '',
}
const adaptarReferencia = (referencia) => referencia && typeof referencia === 'object' ? String(referencia.id) : referencia ?? ''
const camposCliente = ['tipoCliente', 'nombre', 'razonSocial', 'empresaComercial', 'identificacionFiscal', 'datosContacto', 'pais', 'monedaPreferida', 'categoriaComercial', 'estado', 'ejecutivoResponsable', 'direccion', 'observaciones']
const camposContacto = ['nombre', 'apellidos', 'cargo', 'empresa', 'cliente', 'correoElectronico', 'telefono', 'canalContactoPreferido', 'contactoPrincipal', 'estado', 'observaciones']
const camposClasificacion = ['lineaNegocioId', 'solicitudComercialId']
const camposProspecto = [...camposClasificacion, 'nombre', 'empresaComercial', 'datosContacto', 'origenComercial', 'categoriaInteres', 'productoServicioSolicitado', 'presupuestoEstimado', 'calificacionComercial', 'estado', 'ejecutivoAsignado', 'fechaProximoSeguimiento', 'observaciones']
const camposOportunidad = [...camposClasificacion, 'titulo', 'cliente', 'empresa', 'prospecto', 'categoriaComercial', 'productoServicio', 'etapaComercial', 'estado', 'importeEstimado', 'probabilidad', 'fechaEstimadaCierre', 'ejecutivoResponsable', 'fechaProximoSeguimiento', 'observaciones']
function adaptarRegistro(registro) {
  if (esCliente) return {
    ...Object.fromEntries(camposCliente.filter((campo) => !['datosContacto', 'direccion', 'empresaComercial', 'ejecutivoResponsable'].includes(campo)).map((campo) => [campo, registro[campo] ?? ''])),
    empresaComercial: adaptarReferencia(registro.empresaComercial), ejecutivoResponsable: adaptarReferencia(registro.ejecutivoResponsable),
    datosContacto: { correoElectronico: registro.datosContacto?.correoElectronico ?? '', telefono: registro.datosContacto?.telefono ?? '' },
    direccion: { linea1: registro.direccion?.linea1 ?? '' },
  }
  if (esProspecto) return {
    ...Object.fromEntries(camposProspecto.filter((campo) => !['empresaComercial', 'datosContacto', 'presupuestoEstimado', 'categoriaInteres', 'calificacionComercial', 'estado', 'ejecutivoAsignado'].includes(campo)).map((campo) => [campo, registro[campo] ?? ''])),
    empresaComercial: adaptarReferencia(registro.empresaComercial),
    datosContacto: { correoElectronico: registro.datosContacto?.correoElectronico ?? '', telefono: registro.datosContacto?.telefono ?? '' },
    presupuestoEstimado: registro.presupuestoEstimado ? { ...registro.presupuestoEstimado } : { valor: '', moneda: '' },
    categoriaInteres: adaptarReferencia(registro.categoriaInteres), calificacionComercial: adaptarReferencia(registro.calificacionComercial),
    estado: adaptarReferencia(registro.estado), ejecutivoAsignado: adaptarReferencia(registro.ejecutivoAsignado),
  }
  if (esOportunidad) return {
    ...Object.fromEntries(camposOportunidad.filter((campo) => !['cliente', 'empresa', 'prospecto', 'categoriaComercial', 'etapaComercial', 'estado', 'importeEstimado', 'ejecutivoResponsable'].includes(campo)).map((campo) => [campo, registro[campo] ?? (campo === 'probabilidad' ? null : '')])),
    cliente: adaptarReferencia(registro.cliente), empresa: adaptarReferencia(registro.empresa), prospecto: adaptarReferencia(registro.prospecto),
    categoriaComercial: adaptarReferencia(registro.categoriaComercial), etapaComercial: adaptarReferencia(registro.etapaComercial),
    estado: adaptarReferencia(registro.estado), ejecutivoResponsable: adaptarReferencia(registro.ejecutivoResponsable),
    importeEstimado: registro.importeEstimado ? { ...registro.importeEstimado } : { valor: '', moneda: '' },
  }
  return { ...Object.fromEntries(camposContacto.filter((campo) => !['empresa', 'cliente'].includes(campo)).map((campo) => [campo, registro[campo] ?? (campo === 'contactoPrincipal' ? false : '')])), empresa: adaptarReferencia(registro.empresa), cliente: adaptarReferencia(registro.cliente) }
}
const construirPayload = ({ datos, cambios }) => {
  const campos = esCliente ? camposCliente : esProspecto ? camposProspecto : esOportunidad ? camposOportunidad : camposContacto
  return Object.fromEntries(campos.filter((campo) => Object.hasOwn(datos, campo)
    && (!camposClasificacion.includes(campo) || cambios.some(({ ruta }) => ruta === campo)))
    .map((campo) => [campo, datos[campo]]))
}
const opcionesFormulario = { esquema, valoresIniciales: iniciales, ...(propiedades.modo === 'editar' ? { adaptarRegistro, construirPayload } : {}) }
const formulario = esCliente ? useClientes({ modo: 'formulario', ...opcionesFormulario }) : esProspecto ? useProspectos({ modo: 'formulario', ...opcionesFormulario }) : esOportunidad ? useOportunidades({ modo: 'formulario', ...opcionesFormulario }) : useContactos({ modo: 'formulario', ...opcionesFormulario })
const proteccion = useProteccionFormulario(formulario.formulario, { ...(propiedades.modo === 'editar' ? { identificarBorrador: (destino) => destino.params.id } : {}) })
const configuracion = computed(() => {
  const base = esCliente ? crearConfiguracionFormularioCliente(relaciones, t)
    : esProspecto ? crearConfiguracionFormularioProspecto(relaciones)
      : esOportunidad ? crearConfiguracionFormularioOportunidad(relaciones, etapasOportunidad.value, estadosOportunidad.value, t)
        : crearConfiguracionFormularioContacto(relaciones)
  if (!clasifica) return base
  const seccion = esProspecto ? 'interes' : 'relaciones'
  const linea = formulario.formulario.obtenerValor('lineaNegocioId')
  const opciones = [...catalogo.opciones.value]
  if (linea && !opciones.some(({ valor }) => String(valor) === String(linea))) {
    opciones.push({ valor: linea, etiqueta: catalogo.nombreLinea(linea), deshabilitado: true })
  }
  return { ...base, campos: [
    ...base.campos,
    { id: 'lineaNegocioId', ruta: 'lineaNegocioId', claveEtiqueta: 'crm.clasificacion.linea', seccion, tipo: 'selector', opciones, deshabilitado: !catalogo.opciones.value.length && !linea, propiedades: { permitirLimpiar: true, filtrable: true } },
    { id: 'solicitudComercialId', ruta: 'solicitudComercialId', claveEtiqueta: 'crm.clasificacion.solicitud', seccion, tipo: 'texto', deshabilitado: !puedeConsultarSolicitudes.value },
  ] }
})
const origenes = [
  { campo: 'prospecto', servicio: servicioProspectos, etiqueta: 'crm.clasificacion.precargarProspecto' },
  { campo: 'solicitudComercialId', servicio: servicioSolicitudesComerciales, etiqueta: 'crm.clasificacion.precargarSolicitud' },
]
const precargando = ref(false)
const errorPrecarga = ref(false)
async function precargar({ campo, servicio }) {
  const modelo = formulario.formulario
  const id = modelo.obtenerValor(campo)
  if (!id || precargando.value) return
  const contexto = sesion.contextoEmpresarial.value
  const lineaPrevia = modelo.obtenerValor('lineaNegocioId')
  const categoriaPrevia = modelo.obtenerValor('categoriaComercial')
  precargando.value = true
  errorPrecarga.value = false
  try {
    const { datos } = await servicio.consultar(id)
    if (!montado || sesion.contextoEmpresarial.value !== contexto || modelo.obtenerValor(campo) !== id
      || modelo.obtenerValor('lineaNegocioId') !== lineaPrevia || modelo.obtenerValor('categoriaComercial') !== categoriaPrevia) return
    const linea = catalogo.opciones.value.find(({ valor }) => String(valor) === String(datos.lineaNegocioId))
    if (!linea) { errorPrecarga.value = true; return }
    modelo.establecerValor('lineaNegocioId', linea.valor)
    if (campo === 'prospecto' && datos.categoriaInteres != null) {
      modelo.establecerValor('categoriaComercial', adaptarReferencia(datos.categoriaInteres))
    }
  } catch {
    errorPrecarga.value = true
  } finally {
    precargando.value = false
  }
}
const claveTitulo = `crm.${propiedades.recurso}.${propiedades.modo}.titulo`
const referencia = computed(() => ruta.params.id)
const servicioDisponible = computed(() => demostracion.value || (esCliente ? servicioClientes.disponible : esProspecto ? servicioProspectos.disponible : esOportunidad ? servicioOportunidades.disponible : servicioContactos.disponible))
const errorCarga = computed(() => !servicioDisponible.value ? { tipo: 'disponibilidad', claveMensaje: `crm.${propiedades.recurso}.noDisponible` } : formulario.errorConsulta.value)

let montado = true
onMounted(async () => {
  if (esOportunidad && import.meta.env.DEV && !import.meta.env.PROD
    && import.meta.env.VITE_MODO_DEMOSTRACION === 'true' && demostracion.value) {
    const { catalogoPipelineDemostracion } = await import('@/desarrollo/crm/clientes-contactos.adaptador')
    if (montado) {
      etapasOportunidad.value = catalogoPipelineDemostracion.etapas
      estadosOportunidad.value = catalogoPipelineDemostracion.estados.map(({ valor, etiquetaClave }) => ({ valor, etiqueta: t(etiquetaClave) }))
      if (propiedades.modo === 'crear' && !formulario.formulario.obtenerValor('etapaComercial')) {
        formulario.formulario.establecerValor('etapaComercial', etapasOportunidad.value[0]?.id)
      }
    }
  }
  if (propiedades.modo === 'editar' && servicioDisponible.value) void formulario.iniciarEdicion(referencia.value).catch(() => {})
})
onBeforeUnmount(() => { montado = false })
function salir() { void router.push({ name: esOportunidad ? 'crm-oportunidades' : `crm-${entidad}-listado` }) }
async function guardar() {
  const respuesta = await formulario.guardar()
  if (respuesta?.datos) await router.push({ name: `crm-${entidad}-detalle`, params: { id: propiedades.modo === 'crear' ? respuesta.datos.id : referencia.value } })
}
</script>

<template>
  <PaginaCreacion v-if="modo === 'crear'" :clave-titulo="claveTitulo" :configuracion="configuracion" :formulario="formulario.formulario" :proteccion="proteccion" @guardar="guardar" @salir="salir" @restablecer="formulario.restablecer">
    <template v-if="demostracion" #encabezado><p class="aviso-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</p></template>
    <template v-if="esProspecto" #campo-presupuesto="{ id, valor, actualizar, tocar, deshabilitado, soloLectura }"><EntradaPresupuestoProspecto :id="id" :etiqueta="t('crm.prospectos.campos.presupuesto')" :valor="valor" :deshabilitado="deshabilitado" :solo-lectura="soloLectura" @actualizar="actualizar" @tocar="tocar" /></template>
    <template v-if="esOportunidad" #campo-importe="{ id, valor, actualizar, tocar, deshabilitado, soloLectura }"><EntradaPresupuestoProspecto :id="id" nombre-campo="importeEstimado.valor" clave-etiqueta-moneda="crm.oportunidades.campos.moneda" clave-ayuda="crm.oportunidades.importe.indicarMoneda" :etiqueta="t('crm.oportunidades.campos.importe')" :valor="valor" :deshabilitado="deshabilitado" :solo-lectura="soloLectura" @actualizar="actualizar" @tocar="tocar" /></template>
    <template #accionesAdicionales><span v-if="!relaciones.disponibleEmpresas.value">{{ t('crm.relaciones.noDisponibles') }}</span><span v-if="!esCliente && !esProspecto && !relaciones.disponibleClientes.value">{{ t('crm.relaciones.noDisponibles') }}</span><span v-if="esProspecto">{{ t('crm.prospectos.ejecutivo.noDisponible') }}</span><span v-if="esOportunidad && !relaciones.disponibleProspectos.value">{{ t('crm.relaciones.noDisponibles') }}</span>
      <template v-if="esOportunidad">
        <BotonBase v-for="origen in origenes" :key="origen.campo" :etiqueta="t(origen.etiqueta)" variante="secundario"
          :deshabilitado="precargando || formulario.formulario.enviando.value || !formulario.formulario.obtenerValor(origen.campo) || (origen.campo === 'solicitudComercialId' && !puedeConsultarSolicitudes)"
          @click="precargar(origen)" />
        <p v-if="errorPrecarga" role="status">{{ t('crm.clasificacion.precargaNoDisponible') }}</p>
      </template>
    </template>
  </PaginaCreacion>
  <PaginaEdicion v-else :clave-titulo="claveTitulo" :configuracion="configuracion" :recurso="formulario" :proteccion="proteccion" :referencia="referencia" :error-carga="errorCarga" :mostrar-regreso="true" permitir-reintentar-carga @guardar="guardar" @salir="salir" @restablecer="formulario.restablecer" @reintentar-carga="formulario.iniciarEdicion(referencia)">
    <template v-if="demostracion" #encabezado><p class="aviso-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</p></template>
    <template v-if="esProspecto" #campo-presupuesto="{ id, valor, actualizar, tocar, deshabilitado, soloLectura }"><EntradaPresupuestoProspecto :id="id" :etiqueta="t('crm.prospectos.campos.presupuesto')" :valor="valor" :deshabilitado="deshabilitado" :solo-lectura="soloLectura" @actualizar="actualizar" @tocar="tocar" /></template>
    <template v-if="esOportunidad" #campo-importe="{ id, valor, actualizar, tocar, deshabilitado, soloLectura }"><EntradaPresupuestoProspecto :id="id" nombre-campo="importeEstimado.valor" clave-etiqueta-moneda="crm.oportunidades.campos.moneda" clave-ayuda="crm.oportunidades.importe.indicarMoneda" :etiqueta="t('crm.oportunidades.campos.importe')" :valor="valor" :deshabilitado="deshabilitado" :solo-lectura="soloLectura" @actualizar="actualizar" @tocar="tocar" /></template>
    <template #accionesAdicionales><span v-if="!relaciones.disponibleEmpresas.value">{{ t('crm.relaciones.noDisponibles') }}</span><span v-if="!esCliente && !esProspecto && !relaciones.disponibleClientes.value">{{ t('crm.relaciones.noDisponibles') }}</span><span v-if="esProspecto">{{ t('crm.prospectos.ejecutivo.noDisponible') }}</span><span v-if="esOportunidad && !relaciones.disponibleProspectos.value">{{ t('crm.relaciones.noDisponibles') }}</span>
      <template v-if="esOportunidad">
        <BotonBase v-for="origen in origenes" :key="origen.campo" :etiqueta="t(origen.etiqueta)" variante="secundario"
          :deshabilitado="precargando || formulario.formulario.enviando.value || !formulario.formulario.obtenerValor(origen.campo) || (origen.campo === 'solicitudComercialId' && !puedeConsultarSolicitudes)"
          @click="precargar(origen)" />
        <p v-if="errorPrecarga" role="status">{{ t('crm.clasificacion.precargaNoDisponible') }}</p>
      </template>
    </template>
  </PaginaEdicion>
</template>

<style scoped>
.aviso-demostracion { width: fit-content; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
</style>
