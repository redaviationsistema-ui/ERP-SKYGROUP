import {
  comprobarCoincidenciaCotizacion, consultarCotizacionCompromiso, contextoOrigenCompromiso,
  copiarContextoCompromiso, filtrarCompromisos, verificarCompromiso,
} from './compromisos-cotizacion.demostracion'
import {
  actorLlamadaConfirmado, errorVinculoLlamada, filtrarLlamadasAutorizadas,
  obtenerContextoCotizacionLlamada, verificarLlamadaVinculada,
} from './llamadas-cotizacion.demostracion'
import { lineasNegocioDemostracionAdaptador } from './lineas-negocio.adaptador'
import { SIN_LINEA_NEGOCIO, TODAS_LINEAS_NEGOCIO } from '@/modulos/crm/configuraciones/clasificacion-comercial.configuracion'
import { ClienteCreacionSchema, ClienteLecturaSchema } from '@/modulos/crm/contratos/clientes.contratos'
import { ContactoCreacionSchema, ContactoLecturaSchema } from '@/modulos/crm/contratos/contactos.contratos'
import { ProspectoCreacionSchema, ProspectoLecturaSchema } from '@/modulos/crm/contratos/prospectos.contratos'
import { OportunidadCreacionSchema, OportunidadLecturaSchema } from '@/modulos/crm/contratos/oportunidades.contratos'
import { validarTransicionPipeline } from '@/modulos/crm/contratos/pipeline.contratos'
import { LlamadaActualizacionSchema, LlamadaCreacionSchema, LlamadaLecturaSchema, RegistroFinLlamadaSchema, RegistroInicioLlamadaSchema, RegistroResultadoLlamadaSchema } from '@/modulos/crm/contratos/llamadas.contratos'
import { transicionLlamadaPermitida } from '@/modulos/crm/configuraciones/llamadas.configuracion'
import { SeguimientoActualizacionSchema, SeguimientoCreacionSchema, SeguimientoLecturaSchema, ReprogramacionSeguimientoSchema, ResultadoSeguimientoRegistroSchema } from '@/modulos/crm/contratos/seguimientos.contratos'
import { ActividadActualizacionSchema, ActividadCreacionSchema, ActividadLecturaSchema } from '@/modulos/crm/contratos/actividades.contratos'
import { TareaActualizacionSchema, TareaCreacionSchema, TareaLecturaSchema, AsignacionTareaSchema, ReprogramacionTareaSchema, ResultadoTareaRegistroSchema } from '@/modulos/crm/contratos/tareas.contratos'
import { transicionSeguimientoPermitida } from '@/modulos/crm/configuraciones/seguimientos.configuracion'
import { transicionTareaPermitida } from '@/modulos/crm/configuraciones/tareas.configuracion'
import { empresasDemostracionAdaptador } from './empresas.adaptador'
import { IDENTIFICADOR_EMPRESA_DEMOSTRACION, IDENTIFICADOR_SUCURSAL_DEMOSTRACION, IDENTIFICADOR_USUARIO_DEMOSTRACION } from '../demostracion.configuracion'
import { convertirInstanteLocal } from '@/modulos/crm/utilidades/instantesCrm'
import { cambioComercialReal, registrarEventoComercial, registrarMutacionComercial } from './historial-comercial.demostracion'

const fechaDemo = '2026-02-10T10:00:00.000Z'
export const catalogoPipelineDemostracion = Object.freeze({
  etapas: Object.freeze([
    { id: 'nueva', nombre: 'Nueva', claveNombre: 'crm.pipeline.etapas.nueva', orden: 10, color: 'var(--erp-color-informacion)', activa: true },
    { id: 'calificada', nombre: 'Calificada', claveNombre: 'crm.pipeline.etapas.calificada', orden: 20, color: 'var(--erp-color-primario)', activa: true },
    { id: 'negociacion', nombre: 'En negociación', claveNombre: 'crm.pipeline.etapas.negociacion', orden: 30, color: 'var(--erp-color-advertencia)', activa: true },
    { id: 'propuesta', nombre: 'Propuesta enviada', claveNombre: 'crm.pipeline.etapas.propuesta', orden: 40, color: 'var(--erp-color-informacion)', activa: true },
    { id: 'ganada', nombre: 'Ganada', claveNombre: 'crm.pipeline.etapas.ganada', orden: 50, color: 'var(--erp-color-correcto)', activa: true },
    { id: 'perdida', nombre: 'Perdida', claveNombre: 'crm.pipeline.etapas.perdida', orden: 60, color: 'var(--erp-color-error)', activa: true },
  ]),
  estados: Object.freeze([
    { valor: 'abierta', etiquetaClave: 'crm.oportunidades.estados.abierta' },
    { valor: 'ganada', etiquetaClave: 'crm.oportunidades.estados.ganada' },
    { valor: 'perdida', etiquetaClave: 'crm.oportunidades.estados.perdida' },
  ]),
  transiciones: Object.freeze([
    { origen: 'nueva', destino: 'calificada' },
    { origen: 'calificada', destino: 'negociacion' },
    { origen: 'negociacion', destino: 'propuesta' },
    { origen: 'propuesta', destino: 'ganada' },
    { origen: 'propuesta', destino: 'perdida' },
  ]),
})
const esquemas = Object.freeze({
  clientes: { lectura: ClienteLecturaSchema, creacion: ClienteCreacionSchema, iniciales: [
    { id: 'demo-cliente-1', tipoCliente: 'corporativo', razonSocial: 'Distribuidora Ejemplo del Valle', nombre: null, empresaComercial: { id: 'demo-empresa-1', nombre: 'Horizonte Demo' }, identificacionFiscal: null, pais: 'MX', monedaPreferida: 'MXN', categoriaComercial: 'Distribución', estado: 'activo', ejecutivoResponsable: null, datosContacto: { correoElectronico: 'ventas@ejemplo-valle.invalid', telefono: '+52 55 0000 0101' }, direccion: null, observaciones: 'Datos sintéticos para demostración local.', metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
    { id: 'demo-cliente-2', tipoCliente: 'individual', nombre: 'Alex Ejemplo', razonSocial: null, empresaComercial: null, identificacionFiscal: null, pais: 'US', monedaPreferida: null, categoriaComercial: 'Minorista', estado: 'prospecto', ejecutivoResponsable: null, datosContacto: { correoElectronico: 'alex@example.invalid', telefono: null }, direccion: null, observaciones: null, metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
    { id: 'demo-cliente-3', tipoCliente: 'corporativo', razonSocial: 'Talleres Modelo del Sur', nombre: null, empresaComercial: { id: 'demo-empresa-2', nombre: 'Muestra Norte' }, identificacionFiscal: null, pais: 'MX', monedaPreferida: 'MXN', categoriaComercial: null, estado: 'activo', ejecutivoResponsable: null, datosContacto: null, direccion: null, observaciones: null, metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
  ] },
  contactos: { lectura: ContactoLecturaSchema, creacion: ContactoCreacionSchema, iniciales: [
    { id: 'demo-contacto-1', nombre: 'Patricia', apellidos: 'Muestra', cargo: 'Compras', empresa: { id: 'demo-empresa-1', nombre: 'Horizonte Demo' }, cliente: { id: 'demo-cliente-1', nombre: 'Distribuidora Ejemplo del Valle' }, correoElectronico: 'patricia@example.invalid', telefono: '+52 55 0000 0201', canalContactoPreferido: 'correo', contactoPrincipal: true, estado: 'activo', observaciones: null, metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
    { id: 'demo-contacto-2', nombre: 'Rafael', apellidos: 'Modelo', cargo: 'Operaciones', empresa: { id: 'demo-empresa-2', nombre: 'Muestra Norte' }, cliente: null, correoElectronico: 'rafael@example.invalid', telefono: null, canalContactoPreferido: null, contactoPrincipal: false, estado: 'activo', observaciones: 'Contacto ficticio.', metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
  ] },
  prospectos: { lectura: ProspectoLecturaSchema, creacion: ProspectoCreacionSchema, iniciales: [
    { id: 'demo-prospecto-1', lineaNegocioId: 'demo-linea-negocio-1', solicitudComercialId: 'demo-solicitud-comercial-1', nombre: 'Consulta comercial de demostración', empresaComercial: { id: 'demo-empresa-1', nombre: 'Horizonte Demo' }, datosContacto: { correoElectronico: 'prospecto1@example.invalid', telefono: '+52 55 0000 0301' }, origenComercial: 'referencia-demo', categoriaInteres: 'categoria-demo-1', productoServicioSolicitado: 'Servicio de ejemplo', presupuestoEstimado: { valor: '0', moneda: 'MXN' }, calificacionComercial: 'calificacion-demo-1', estado: 'estado-demo-1', ejecutivoAsignado: null, fechaProximoSeguimiento: '2026-12-15', observaciones: 'Presupuesto igual a cero declarado para datos sintéticos.', metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
    { id: 'demo-prospecto-2', nombre: 'Solicitud inicial de muestra', empresaComercial: null, datosContacto: { correoElectronico: 'prospecto2@example.invalid', telefono: null }, origenComercial: null, categoriaInteres: null, productoServicioSolicitado: null, presupuestoEstimado: null, calificacionComercial: null, estado: 'estado-demo-1', ejecutivoAsignado: null, fechaProximoSeguimiento: null, observaciones: null, metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
  ] },
  oportunidades: { lectura: OportunidadLecturaSchema, creacion: OportunidadCreacionSchema, iniciales: [
    { id: 'demo-oportunidad-1', lineaNegocioId: 'demo-linea-negocio-1', solicitudComercialId: 'demo-solicitud-comercial-1', titulo: 'Negociación de servicio sintético', empresa: { id: 'demo-empresa-1', nombre: 'Horizonte Demo' }, cliente: { id: 'demo-cliente-1', nombre: 'Distribuidora Ejemplo del Valle' }, prospecto: { id: 'demo-prospecto-1', nombre: 'Consulta comercial de demostración' }, categoriaComercial: 'categoria-demo-1', productoServicio: 'Servicio de ejemplo', etapaComercial: 'negociacion', estado: 'abierta', importeEstimado: { valor: '250000.00', moneda: 'MXN' }, probabilidad: 60, fechaEstimadaCierre: '2026-12-30', ejecutivoResponsable: null, fechaProximoSeguimiento: '2026-12-15', observaciones: 'Registro sintético para demostración; no representa una venta.', metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
    { id: 'demo-oportunidad-2', titulo: 'Propuesta comercial ficticia', empresa: { id: 'demo-empresa-2', nombre: 'Muestra Norte' }, cliente: null, prospecto: null, categoriaComercial: 'categoria-demo-2', productoServicio: 'Producto de muestra', etapaComercial: 'propuesta', estado: 'abierta', importeEstimado: { valor: '0', moneda: 'USD' }, probabilidad: null, fechaEstimadaCierre: null, ejecutivoResponsable: null, fechaProximoSeguimiento: null, observaciones: null, metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
    { id: 'demo-oportunidad-3', titulo: 'Oportunidad sin importe', empresa: null, cliente: null, prospecto: { id: 'demo-prospecto-2', nombre: 'Solicitud inicial de muestra' }, categoriaComercial: null, productoServicio: null, etapaComercial: 'nueva', estado: 'abierta', importeEstimado: null, probabilidad: null, fechaEstimadaCierre: null, ejecutivoResponsable: null, fechaProximoSeguimiento: null, observaciones: null, metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
  ] },
  llamadas: { lectura: LlamadaLecturaSchema, creacion: LlamadaCreacionSchema, actualizacion: LlamadaActualizacionSchema, iniciales: [
    { id: 'demo-llamada-1', asunto: 'Seguimiento de propuesta comercial', direccion: 'saliente', empresa: { id: 'demo-empresa-1', nombre: 'Horizonte Demo' }, cliente: { id: 'demo-cliente-1', nombre: 'Distribuidora Ejemplo del Valle' }, contacto: { id: 'demo-contacto-1', nombre: 'Patricia Muestra' }, prospecto: null, oportunidad: { id: 'demo-oportunidad-1', nombre: 'Negociación de servicio sintético' }, telefono: '+52 55 0000 0201', responsableComercial: null, fechaHoraProgramada: '2026-11-30T16:00:00.000Z', fechaHoraInicioReal: null, fechaHoraFinReal: null, duracionConfirmadaSegundos: null, estado: 'programada', resultado: null, observaciones: 'Registro ficticio de demostración.', metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
    { id: 'demo-llamada-2', asunto: 'Llamada de demostración en curso', direccion: 'entrante', empresa: { id: 'demo-empresa-2', nombre: 'Muestra Norte' }, cliente: null, contacto: null, prospecto: { id: 'demo-prospecto-2', nombre: 'Solicitud inicial de muestra' }, oportunidad: null, telefono: null, responsableComercial: null, fechaHoraProgramada: null, fechaHoraInicioReal: '2026-11-29T15:00:00.000Z', fechaHoraFinReal: null, duracionConfirmadaSegundos: null, estado: 'enCurso', resultado: null, observaciones: null, metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
    { id: 'demo-llamada-3', asunto: 'Llamada concluida de muestra', direccion: 'saliente', empresa: null, cliente: null, contacto: null, prospecto: null, oportunidad: null, telefono: null, responsableComercial: null, fechaHoraProgramada: null, fechaHoraInicioReal: '2026-11-27T15:00:00.000Z', fechaHoraFinReal: '2026-11-27T15:08:30.000Z', duracionConfirmadaSegundos: 510, estado: 'completada', resultado: 'contactoEstablecido', observaciones: 'Datos ficticios.', metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
  ] },
  seguimientos: { lectura: SeguimientoLecturaSchema, creacion: SeguimientoCreacionSchema, actualizacion: SeguimientoActualizacionSchema, iniciales: [
    { id: 'demo-seguimiento-1', asunto: 'Confirmar propuesta de servicio', descripcion: 'Consultar dudas sobre la propuesta enviada.', tipo: 'llamada', empresa: { id: 'demo-empresa-1', nombre: 'Horizonte Demo' }, cliente: { id: 'demo-cliente-1', nombre: 'Distribuidora Ejemplo del Valle' }, contacto: { id: 'demo-contacto-1', nombre: 'Patricia Muestra' }, prospecto: null, oportunidad: { id: 'demo-oportunidad-1', nombre: 'Negociación de servicio sintético' }, llamada: { id: 'demo-llamada-1', nombre: 'Seguimiento de propuesta comercial' }, responsableComercial: null, fechaHoraProgramada: '2026-11-30T16:30:00.000Z', prioridad: 'alta', estado: 'programado', resultado: null, fechaHoraFinalizacion: null, proximoSeguimiento: null, observaciones: null, metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
    { id: 'demo-seguimiento-2', asunto: 'Revisar solicitud de información', descripcion: null, tipo: 'correo', empresa: { id: 'demo-empresa-2', nombre: 'Muestra Norte' }, cliente: null, contacto: null, prospecto: { id: 'demo-prospecto-2', nombre: 'Solicitud inicial de muestra' }, oportunidad: null, llamada: null, responsableComercial: null, fechaHoraProgramada: '2026-11-20T16:00:00.000Z', prioridad: 'normal', estado: 'pendiente', resultado: null, fechaHoraFinalizacion: null, proximoSeguimiento: null, observaciones: 'Registro ficticio vencido para validación de agenda.', metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
    { id: 'demo-seguimiento-3', asunto: 'Reunión de descubrimiento', descripcion: null, tipo: 'reunion', empresa: null, cliente: null, contacto: null, prospecto: null, oportunidad: null, llamada: null, responsableComercial: null, fechaHoraProgramada: '2026-12-03T17:00:00.000Z', prioridad: 'baja', estado: 'programado', resultado: null, fechaHoraFinalizacion: null, proximoSeguimiento: null, observaciones: null, metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
  ] },
  actividades: { lectura: ActividadLecturaSchema, creacion: ActividadCreacionSchema, actualizacion: ActividadActualizacionSchema, iniciales: [
    { id: 'demo-actividad-1', tipo: 'nota', asunto: 'Resumen de conversación comercial', descripcion: 'Se revisaron objetivos y siguientes pasos.', fechaHora: '2026-11-28T17:00:00.000Z', empresa: { id: 'demo-empresa-1', nombre: 'Horizonte Demo' }, cliente: { id: 'demo-cliente-1', nombre: 'Distribuidora Ejemplo del Valle' }, contacto: { id: 'demo-contacto-1', nombre: 'Patricia Muestra' }, prospecto: null, oportunidad: { id: 'demo-oportunidad-1', nombre: 'Negociación de servicio sintético' }, llamada: { id: 'demo-llamada-3', nombre: 'Llamada concluida de muestra' }, seguimiento: null, responsableComercial: null, resultado: 'informacionCompartida', estado: 'registrada', observaciones: 'Datos sintéticos.', metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
    { id: 'demo-actividad-2', tipo: 'documentacion', asunto: 'Documentación de ejemplo compartida', descripcion: null, fechaHora: '2026-11-27T15:00:00.000Z', empresa: null, cliente: null, contacto: null, prospecto: { id: 'demo-prospecto-2', nombre: 'Solicitud inicial de muestra' }, oportunidad: null, llamada: null, seguimiento: null, responsableComercial: null, resultado: null, estado: 'registrada', observaciones: null, metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
  ] },
  tareas: { lectura: TareaLecturaSchema, creacion: TareaCreacionSchema, actualizacion: TareaActualizacionSchema, iniciales: [
    { id: 'demo-tarea-1', titulo: 'Preparar propuesta comercial', descripcion: 'Revisar requisitos y documentar los siguientes pasos.', tipo: 'documentacion', prioridad: 'alta', estado: 'pendiente', responsableAsignado: { id: 'demo-usuario-local', nombre: 'Administrador ERP' }, usuarioCreador: { id: 'demo-usuario-local', nombre: 'Administrador ERP' }, empresa: { id: 'demo-empresa-1', nombre: 'Horizonte Demo' }, cliente: { id: 'demo-cliente-1', nombre: 'Distribuidora Ejemplo del Valle' }, contacto: { id: 'demo-contacto-1', nombre: 'Patricia Muestra' }, prospecto: null, oportunidad: { id: 'demo-oportunidad-1', nombre: 'Negociación de servicio sintético' }, llamada: null, seguimiento: null, actividad: null, inicioPrevisto: '2026-11-29T16:00:00.000Z', venceEn: '2026-11-30T22:00:00.000Z', finalizadaEn: null, resultado: null, observaciones: null, contextoEmpresaId: IDENTIFICADOR_EMPRESA_DEMOSTRACION, metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
    { id: 'demo-tarea-2', titulo: 'Confirmar disponibilidad para reunión', descripcion: null, tipo: 'llamada', prioridad: 'normal', estado: 'enProceso', responsableAsignado: { id: 'demo-responsable-ventas', nombre: 'María Ejemplo' }, usuarioCreador: { id: 'demo-usuario-local', nombre: 'Administrador ERP' }, empresa: { id: 'demo-empresa-2', nombre: 'Muestra Norte' }, cliente: null, contacto: null, prospecto: { id: 'demo-prospecto-2', nombre: 'Solicitud inicial de muestra' }, oportunidad: null, llamada: { id: 'demo-llamada-2', nombre: 'Llamada de demostración en curso' }, seguimiento: null, actividad: null, inicioPrevisto: null, venceEn: '2026-11-20T18:00:00.000Z', finalizadaEn: null, resultado: null, observaciones: null, contextoEmpresaId: IDENTIFICADOR_EMPRESA_DEMOSTRACION, metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
    { id: 'demo-tarea-3', titulo: 'Registrar acuerdos de reunión', descripcion: 'Tarea de ejemplo completada.', tipo: 'reunion', prioridad: 'baja', estado: 'completada', responsableAsignado: { id: 'demo-usuario-local', nombre: 'Administrador ERP' }, usuarioCreador: { id: 'demo-usuario-local', nombre: 'Administrador ERP' }, empresa: null, cliente: null, contacto: null, prospecto: null, oportunidad: null, llamada: null, seguimiento: null, actividad: { id: 'demo-actividad-1', nombre: 'Resumen de conversación comercial' }, inicioPrevisto: null, venceEn: null, finalizadaEn: '2026-11-28T17:30:00.000Z', resultado: 'completada', observaciones: null, contextoEmpresaId: IDENTIFICADOR_EMPRESA_DEMOSTRACION, metadatos: { creadoEn: fechaDemo, actualizadoEn: fechaDemo } },
  ] },
})

const colecciones = new Map()
const secuencias = new Map()
const sucursalesOperativas = new Map()
const recursosCompromisos = new Set(['seguimientos', 'tareas', 'actividades'])
const tareasCotizacion = new Map()
const creacionesCompromisos = new Set()
function tareasVinculadas(contexto) {
  if (!contexto?.empresaId || !contexto?.sucursalId) return []
  const clave = JSON.stringify([contexto.empresaId, contexto.sucursalId])
  if (!tareasCotizacion.has(clave)) tareasCotizacion.set(clave, [])
  return tareasCotizacion.get(clave)
}
function coleccionRegistro(recurso, contexto, id) {
  const vinculadas = recurso === 'tareas' ? tareasVinculadas(contexto) : []
  return vinculadas.some((registro) => String(registro.id) === String(id)) ? vinculadas : obtener(recurso, contexto)
}
function esMiTarea(contexto, registro) {
  const usuario = contextoUsuario(contexto)
  return usuario != null && responsablesTarea(contexto).some(({ id, identidadSesion }) =>
    identidadSesion === usuario && String(idRelacion(registro.responsableAsignado)) === id)
}
const recursosClasificables = new Set(['prospectos', 'oportunidades'])
function sucursalComercial(contexto) {
  return contexto?.sucursalId ?? IDENTIFICADOR_SUCURSAL_DEMOSTRACION
}
function contextoEmpresa(contexto) { return typeof contexto === 'object' && contexto !== null ? contexto.empresaId : contexto }
function claveColeccion(recurso, contexto) {
  if (recursosClasificables.has(recurso)) return JSON.stringify([recurso, contextoEmpresa(contexto), sucursalComercial(contexto)])
  if (recurso === 'tareas' && typeof contexto === 'object' && contexto !== null) return `${recurso}:${contexto.empresaId}:${contexto.sucursalId}:${contexto.usuarioId}`
  return `${recurso}:${String(contextoEmpresa(contexto))}`
}
function obtener(recurso, contexto) {
  if (contexto == null) throw new Error('Se requiere contexto empresarial confirmado.')
  const clave = claveColeccion(recurso, contexto)
  if (!colecciones.has(clave)) {
    const iniciales = recursosClasificables.has(recurso) && sucursalComercial(contexto) !== IDENTIFICADOR_SUCURSAL_DEMOSTRACION
      ? [] : esquemas[recurso].iniciales
    colecciones.set(clave, iniciales.map((registro) => esquemas[recurso].lectura.parse(structuredClone(registro))))
  }
  return colecciones.get(clave)
}

function sumarDecimal(a, b) {
  const decimales = Math.max((String(a).split('.')[1] ?? '').length, (String(b).split('.')[1] ?? '').length)
  const factor = 10n ** BigInt(decimales)
  const convertir = (valor) => {
    const [entero, fraccion = ''] = String(valor).split('.')
    return BigInt(`${entero}${fraccion.padEnd(decimales, '0')}`)
  }
  const total = convertir(a) + convertir(b)
  const signo = total < 0n ? '-' : ''
  const absoluto = total < 0n ? -total : total
  const entero = absoluto / factor
  const fraccion = decimales ? (absoluto % factor).toString().padStart(decimales, '0').replace(/0+$/, '') : ''
  return `${signo}${entero}${fraccion ? `.${fraccion}` : ''}`
}

function agruparRegistros(registros, obtenerClave) {
  const conteos = new Map()
  registros.forEach((registro) => {
    const valor = obtenerClave(registro)
    if (valor == null || valor === '') return
    const id = String(idRelacion(valor))
    if (!id) return
    const nombre = typeof valor === 'object' ? valor.nombre ?? valor.etiqueta ?? id : id
    const anterior = conteos.get(id)
    conteos.set(id, { id, nombre: anterior?.nombre ?? nombre, cantidad: (anterior?.cantidad ?? 0) + 1 })
  })
  return [...conteos.values()].sort((a, b) => a.nombre.localeCompare(b.nombre))
}

/** Agregado local completo para informes; se invoca exclusivamente desde el servicio de demostración protegido. */
export async function consultarDatosDashboardDemostracion(contexto, filtros = {}, signal) {
  if (!contexto?.empresaId || !contexto.usuarioId) throw new Error('El contexto empresarial de demostración no está completo.')
  const {
    analiticaEspecializada, coincideLinea, enPeriodo, fechaCalendarioContexto,
    prepararCatalogosAnalitica, responsableOperativo, unicosPorIdentidad, leerSolicitudesParaReportes,
  } = await import('./analitica-comercial.demostracion')
  const { acceso = {} } = contexto
  const { opciones, lineaVisible, normalizarResponsable } = prepararCatalogosAnalitica(contexto, responsablesTarea(contexto))
  const solicitudes = acceso.solicitudes ? leerSolicitudesParaReportes(contexto) : []
  const solicitudesPorId = new Map(solicitudes.map(({ id, folio }) => [String(id), folio]))
  const clasificados = ['prospectos', 'oportunidades']
  const operativos = ['llamadas', 'seguimientos', 'tareas', 'actividades']
  // Las colecciones empresariales anteriores a la segmentación por sucursal solo se consolidan en la sucursal local original.
  const legadoDisponible = !contexto.acceso || (contexto.empresaId === IDENTIFICADOR_EMPRESA_DEMOSTRACION
    && contexto.sucursalId === IDENTIFICADOR_SUCURSAL_DEMOSTRACION)
  const poblaciones = await Promise.all(['clientes', ...clasificados, ...operativos].map(async (recurso) => {
    const base = obtener(recurso, contexto)
    const clave = claveColeccion(recurso, contexto)
    const deSucursal = base.filter(({ id, cotizacion }) => {
      if (cotizacion) return String(cotizacion.origen.sucursalId) === contexto.sucursalId
      const sucursal = sucursalesOperativas.get(JSON.stringify([clave, id]))
      return sucursal ? sucursal === contexto.sucursalId : legadoDisponible || clasificados.includes(recurso)
    })
    const candidatos = recurso === 'tareas' ? [...deSucursal, ...tareasVinculadas(contexto)] : deSucursal
    const contextoVinculado = {
      ...contexto,
      accesoLlamadasCotizacion: { consultar: acceso.llamadas, todas: acceso.llamadas },
      accesoCompromisosCotizacion: { consultar: acceso[recurso], todas: acceso[recurso] },
    }
    const permitidos = recurso === 'llamadas' ? await filtrarLlamadasAutorizadas(contextoVinculado, candidatos, signal)
      : recursosCompromisos.has(recurso) ? await filtrarCompromisos(contextoVinculado, candidatos, undefined, signal) : candidatos
    const filas = unicosPorIdentidad(permitidos).filter((registro) => {
      if (filtros.estado && registro.estado !== filtros.estado) return false
      if (filtros.etapa && registro.etapaComercial !== filtros.etapa) return false
      if (filtros.origen && registro.origenComercial !== filtros.origen) return false
      if (filtros.categoria && (registro.categoriaComercial ?? registro.categoriaInteres) !== filtros.categoria) return false
      const linea = registro.lineaNegocioId ?? idRelacion(registro.cotizacion?.lineaNegocio)
      if (recurso !== 'clientes' && !coincideLinea(filtros.lineaNegocioId, linea)) return false
      const responsable = normalizarResponsable(
        responsableOperativo(registro) ?? registro.ejecutivoResponsable ?? registro.ejecutivoAsignado,
      )
      return !filtros.responsable || filtros.responsable === String(responsable?.id)
    }).map((fila) => {
      if (recurso === 'clientes') return fila
      const linea = fila.lineaNegocioId ?? idRelacion(fila.cotizacion?.lineaNegocio)
      return {
        ...fila, lineaNegocio: lineaVisible(linea),
        folioCotizacion: fila.cotizacion?.folio ?? null,
        solicitud: solicitudesPorId.get(String(fila.solicitudComercialId)) ?? null,
        responsableAnalitico: normalizarResponsable(responsableOperativo(fila)),
      }
    })
    return [recurso, filas]
  }))
  const actuales = Object.fromEntries(poblaciones)
  const registros = {}
  for (const [recurso, filas] of poblaciones) {
    registros[recurso] = structuredClone(filas.filter((fila) => {
      const instante = {
        llamadas: fila.fechaHoraFinReal ?? fila.fechaHoraInicioReal ?? fila.fechaHoraProgramada,
        seguimientos: fila.fechaHoraFinalizacion ?? fila.fechaHoraProgramada,
        tareas: fila.finalizadaEn ?? fila.venceEn ?? fila.inicioPrevisto,
        actividades: fila.fechaHora,
      }[recurso] ?? fila.metadatos?.creadoEn
      return enPeriodo(instante, contexto, filtros)
    }))
  }
  const especializados = analiticaEspecializada(contexto, filtros, actuales, registros, lineaVisible, solicitudes)
  const cobertura = Object.fromEntries([
    ['clientes', legadoDisponible],
    ...operativos.map((recurso) => [recurso, legadoDisponible && Boolean(acceso[recurso])]),
    ['asignaciones', Boolean(acceso.asignaciones)],
  ])
  const parcial = Boolean(contexto.acceso && (Object.values(cobertura).includes(false)
    || !acceso.solicitudes || !acceso.cotizaciones))
  const oportunidades = registros.oportunidades
  const abiertas = oportunidades.filter((registro) => (registro.estado ?? 'abierta') === 'abierta')
  const cerradas = oportunidades.filter((registro) => ['ganada', 'perdida'].includes(registro.estado))
  const ganadas = oportunidades.filter((registro) => registro.estado === 'ganada')
  const perdidas = oportunidades.filter((registro) => registro.estado === 'perdida')
  const sumarImportesPorMoneda = () => {
    const totales = new Map()
    abiertas.forEach(({ importeEstimado }) => {
      if (!importeEstimado?.valor || !importeEstimado?.moneda) return
      const anterior = totales.get(importeEstimado.moneda) ?? '0'
      totales.set(importeEstimado.moneda, sumarDecimal(anterior, importeEstimado.valor))
    })
    return [...totales].map(([moneda, valor]) => ({ moneda, valor }))
  }
  const hoy = new Date()
  const fechaHoy = fechaCalendarioContexto(hoy, contexto.zonaHoraria || 'UTC')
  const indicadores = [
    ['clientesActivos', legadoDisponible ? actuales.clientes.filter(({ estado }) => estado === 'activo').length : null],
    ['prospectosNuevos', registros.prospectos.length],
    ['prospectosCalificados', registros.prospectos.filter(({ calificacionComercial }) => Boolean(calificacionComercial)).length],
    ['oportunidadesAbiertas', abiertas.length],
    ['oportunidadesGanadas', ganadas.length],
    ['oportunidadesPerdidas', perdidas.length],
    ['tasaConversion', cerradas.length ? ganadas.length / cerradas.length : null],
    ['llamadasCompletadas', actuales.llamadas.filter(({ estado, fechaHoraFinReal }) =>
      estado === 'completada' && enPeriodo(fechaHoraFinReal, contexto, filtros)).length],
    ['seguimientosPendientes', actuales.seguimientos.filter(({ estado }) => ['pendiente', 'programado'].includes(estado)).length],
    ['seguimientosVencidos', actuales.seguimientos.filter(({ estado, fechaHoraProgramada }) => ['pendiente', 'programado'].includes(estado) && fechaHoraProgramada && fechaCalendarioContexto(fechaHoraProgramada, contexto.zonaHoraria || 'UTC') < fechaHoy).length],
    ['tareasPendientes', actuales.tareas.filter(({ estado }) => ['pendiente', 'enProceso'].includes(estado)).length],
    ['tareasVencidas', actuales.tareas.filter(({ estado, venceEn }) => ['pendiente', 'enProceso'].includes(estado) && venceEn && fechaCalendarioContexto(venceEn, contexto.zonaHoraria || 'UTC') < fechaHoy).length],
  ].map(([identificador, valor]) => ({ identificador, valor, tipo: identificador === 'tasaConversion' ? 'porcentual' : 'cantidad', unidad: identificador === 'tasaConversion' ? null : 'registros', ...(identificador === 'tasaConversion' ? { convencionPorcentual: 'fraccion' } : {}), disponibilidad: identificador === 'clientesActivos' && !legadoDisponible ? 'noDisponible' : 'disponible' }))
  const etapasCatalogo = catalogoPipelineDemostracion.etapas
  const etapas = etapasCatalogo.map(({ id, nombre, claveNombre }) => ({ id, nombre, claveNombre, cantidad: oportunidades.filter(({ etapaComercial }) => String(idRelacion(etapaComercial)) === id).length }))
  const distribuciones = [
    { id: 'prospectosOrigen', nombre: 'Prospectos por origen actual', elementos: agruparRegistros(registros.prospectos, ({ origenComercial }) => origenComercial) },
    { id: 'oportunidadesCategoria', nombre: 'Oportunidades por categoría actual', elementos: agruparRegistros(oportunidades, ({ categoriaComercial }) => categoriaComercial) },
    { id: 'llamadasEstado', nombre: 'Llamadas por estado actual', elementos: agruparRegistros(actuales.llamadas, ({ estado }) => estado) },
    { id: 'seguimientosEstado', nombre: 'Seguimientos por estado actual', elementos: agruparRegistros(actuales.seguimientos, ({ estado }) => estado) },
    { id: 'tareasEstado', nombre: 'Tareas por estado actual', elementos: agruparRegistros(actuales.tareas, ({ estado }) => estado) },
  ]
  return {
    estado: 'disponible', indicadores: [...indicadores, ...especializados.indicadores], etapas,
    distribuciones: [...distribuciones, ...especializados.distribuciones], opciones, parcial, cobertura,
    valoresPipeline: sumarImportesPorMoneda().filter(({ moneda }) => !filtros.moneda || moneda === filtros.moneda),
    registros: { ...registros, ...especializados.registros },
    actualizadoEn: new Date().toISOString(),
    metadatos: { empresaId: String(contexto.empresaId), sucursalId: contexto.sucursalId == null ? null : String(contexto.sucursalId), demostracion: true },
  }
}
function revisar(signal) { if (signal?.aborted) { const error = new Error('Operación local cancelada.'); error.name = 'AbortError'; throw error } }
function idRelacion(valor) { return valor && typeof valor === 'object' ? valor.id : valor }
function contextoUsuario(contexto) { return typeof contexto === 'object' && contexto !== null ? contexto.usuarioId : null }
function etiqueta(registro) { return [registro.nombre, registro.apellidos, registro.razonSocial, registro.nombreComercial].filter(Boolean).join(' ') }
function valorRuta(registro, ruta) { return ruta.split('.').reduce((valor, segmento) => valor?.[segmento], registro) }
function fechaSiguiente(fecha) { const [anio, mes, dia] = fecha.split('-').map(Number); const siguiente = new Date(Date.UTC(anio, mes - 1, dia + 1, 12)); return `${siguiente.getUTCFullYear()}-${String(siguiente.getUTCMonth() + 1).padStart(2, '0')}-${String(siguiente.getUTCDate()).padStart(2, '0')}` }
function filtroCoincide(recurso, registro, campo, valor, contexto) {
  if (campo === 'cotizacion.id' || (recurso === 'llamadas' && campo === 'ejecutivoHistorico')) {
    const id = idRelacion(valorRuta(registro, campo))
    return id != null && valor != null && String(id) === String(valor)
  }
  if (campo === 'lineaNegocioId' && valor === TODAS_LINEAS_NEGOCIO) return true
  if (campo === 'lineaNegocioId' && valor === SIN_LINEA_NEGOCIO) return registro.lineaNegocioId == null
  if (recurso === 'tareas' && ['venceDesde', 'venceHasta'].includes(campo)) {
    if (!registro.venceEn) return false
    const zona = contexto?.zonaHoraria
    if (!zona || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false
    const limite = convertirInstanteLocal(`${campo === 'venceDesde' ? valor : fechaSiguiente(valor)}T00:00`, zona)
    return campo === 'venceDesde' ? Date.parse(registro.venceEn) >= Date.parse(limite) : Date.parse(registro.venceEn) < Date.parse(limite)
  }
  return String(idRelacion(valorRuta(registro, campo)) ?? '').toLocaleLowerCase() === String(valor).toLocaleLowerCase()
}
function errorNoEncontrado() { return Object.assign(new Error('El registro no existe en la demostración local.'), { api: { tipo: 'noEncontrado', estado: 404, claveMensaje: 'errores.api.noEncontrado' } }) }
async function validarClasificacion(registro, contexto, anterior) {
  for (const campo of ['lineaNegocioId', 'solicitudComercialId']) {
    const id = registro[campo]
    if (id == null || String(id) === String(anterior?.[campo])) continue
    try {
      if (!contexto?.empresaId || !contexto?.sucursalId) throw new Error('Contexto incompleto.')
      if (campo === 'lineaNegocioId') {
        const { datos } = await lineasNegocioDemostracionAdaptador.consultar(contexto, id)
        if (!datos.activo) throw new Error('Línea inactiva.')
      } else {
        const { solicitudesComercialesDemostracionAdaptador } = await import('./solicitudes-comerciales.adaptador')
        await solicitudesComercialesDemostracionAdaptador.consultar(contexto, id)
      }
    } catch {
      throw Object.assign(new Error('La referencia comercial no está disponible en el contexto actual.'), {
        api: { tipo: 'validacion', estado: 422, claveMensaje: 'crm.validaciones.relacionNoDisponible', erroresCampos: { [campo]: ['crm.validaciones.relacionNoDisponible'] } },
      })
    }
  }
}

async function validarRelaciones(recurso, registro, contexto, anterior) {
  if (recursosClasificables.has(recurso)) await validarClasificacion(registro, contexto, anterior)
  if (recurso === 'tareas') {
    const relaciones = [
      ['empresa', empresasDemostracionAdaptador], ['cliente', crearAdaptador('clientes')], ['contacto', crearAdaptador('contactos')],
      ['prospecto', crearAdaptador('prospectos')], ['oportunidad', crearAdaptador('oportunidades')], ['llamada', llamadasBase],
      ['seguimiento', seguimientosBase], ['actividad', actividadesBase],
    ]
    for (const [campo, adaptador] of relaciones) {
      if (registro[campo] == null || registro[campo] === '') continue
      if (anterior?.cotizacion && String(idRelacion(registro[campo])) === String(idRelacion(anterior[campo]))) continue
      try { await adaptador.consultar(contextoOrigenCompromiso(contexto, campo), idRelacion(registro[campo])) } catch {
        throw Object.assign(new Error('La relación de la tarea no pertenece al contexto empresarial actual.'), { api: { tipo: 'validacion', estado: 422, claveMensaje: 'crm.validaciones.relacionNoDisponible', erroresCampos: { [campo]: ['crm.validaciones.relacionNoDisponible'] } } })
      }
    }
    if (registro.responsableAsignado && !responsablesTarea(contexto).some(({ id }) => id === String(idRelacion(registro.responsableAsignado)))) {
      throw Object.assign(new Error('El responsable no está autorizado para recibir tareas en este contexto.'), { api: { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado' } })
    }
    return
  }
  if (recurso === 'seguimientos' || recurso === 'actividades') {
    const relacionesComerciales = [
      ['empresa', empresasDemostracionAdaptador], ['cliente', crearAdaptador('clientes')], ['contacto', crearAdaptador('contactos')],
      ['prospecto', crearAdaptador('prospectos')], ['oportunidad', crearAdaptador('oportunidades')], ['llamada', llamadasBase],
      ...(recurso === 'actividades' ? [['seguimiento', crearAdaptador('seguimientos')]] : []),
    ]
    for (const [campo, adaptador] of relacionesComerciales) {
      if (registro[campo] == null) continue
      if (anterior?.cotizacion && String(idRelacion(registro[campo])) === String(idRelacion(anterior[campo]))) continue
      try { await adaptador.consultar(contextoOrigenCompromiso(contexto, campo), idRelacion(registro[campo])) } catch {
        throw Object.assign(new Error('La relación no pertenece al contexto empresarial actual.'), { api: { tipo: 'validacion', estado: 422, claveMensaje: 'crm.validaciones.relacionNoDisponible', erroresCampos: { [campo]: ['crm.validaciones.relacionNoDisponible'] } } })
      }
    }
    return
  }
  if (recurso === 'llamadas') {
    const relacionesLlamada = [
      ['empresa', empresasDemostracionAdaptador], ['cliente', crearAdaptador('clientes')],
      ['contacto', crearAdaptador('contactos')], ['prospecto', crearAdaptador('prospectos')],
      ['oportunidad', crearAdaptador('oportunidades')],
    ]
    for (const [campo, adaptador] of relacionesLlamada) {
      if (registro[campo] == null) continue
      try { await adaptador.consultar(contexto, idRelacion(registro[campo])) } catch {
        throw Object.assign(new Error('La relación de la llamada no pertenece al contexto empresarial actual.'), { api: { tipo: 'validacion', estado: 422, claveMensaje: 'crm.validaciones.relacionNoDisponible', erroresCampos: { [campo]: ['crm.validaciones.relacionNoDisponible'] } } })
      }
    }
    return
  }
  if (recurso === 'oportunidades') {
    const relaciones = [
      ['empresa', empresasDemostracionAdaptador],
      ['cliente', crearAdaptador('clientes')],
      ['prospecto', crearAdaptador('prospectos')],
    ]
    for (const [campo, adaptador] of relaciones) {
      if (registro[campo] == null) continue
      try { await adaptador.consultar(contexto, idRelacion(registro[campo])) } catch {
        throw Object.assign(new Error('La relación comercial no pertenece al contexto empresarial actual.'), { api: { tipo: 'validacion', estado: 422, claveMensaje: 'crm.validaciones.relacionNoDisponible', erroresCampos: { [campo]: ['crm.validaciones.relacionNoDisponible'] } } })
      }
    }
    if (!catalogoPipelineDemostracion.etapas.some(({ id }) => id === idRelacion(registro.etapaComercial))) {
      throw Object.assign(new Error('La etapa no está disponible en el catálogo de demostración.'), { api: { tipo: 'validacion', estado: 422, claveMensaje: 'crm.pipeline.errores.etapaNoDisponible', erroresCampos: { etapaComercial: ['crm.pipeline.errores.etapaNoDisponible'] } } })
    }
    return
  }
  if (recurso === 'prospectos') {
    if (registro.empresaComercial != null) {
      try { await empresasDemostracionAdaptador.consultar(contexto, idRelacion(registro.empresaComercial)) } catch {
        throw Object.assign(new Error('La empresa relacionada no pertenece al contexto actual.'), { api: { tipo: 'validacion', estado: 422, claveMensaje: 'crm.validaciones.relacionNoDisponible', erroresCampos: { empresaComercial: ['crm.validaciones.relacionNoDisponible'] } } })
      }
    }
    return
  }
  const clientes = obtener('clientes', contexto)
  const referenciaEmpresa = recurso === 'clientes' ? registro.empresaComercial : registro.empresa
  if (referenciaEmpresa != null) {
    try { await empresasDemostracionAdaptador.consultar(contexto, idRelacion(referenciaEmpresa)) } catch {
      throw Object.assign(new Error('La empresa relacionada no pertenece al contexto actual.'), { api: { tipo: 'validacion', estado: 422, claveMensaje: 'crm.validaciones.relacionNoDisponible', erroresCampos: { [recurso === 'clientes' ? 'empresaComercial' : 'empresa']: ['crm.validaciones.relacionNoDisponible'] } } })
    }
  }
  if (recurso === 'contactos' && registro.cliente != null && !clientes.some(({ id }) => String(id) === String(idRelacion(registro.cliente)))) {
    throw Object.assign(new Error('El cliente relacionado no pertenece al contexto actual.'), { api: { tipo: 'validacion', estado: 422, claveMensaje: 'crm.validaciones.relacionNoDisponible', erroresCampos: { cliente: ['crm.validaciones.relacionNoDisponible'] } } })
  }
}

const catalogoResponsables = Object.freeze([
  Object.freeze({ id: 'demo-usuario-local', identidadSesion: IDENTIFICADOR_USUARIO_DEMOSTRACION, nombre: 'Administrador ERP', empresaId: IDENTIFICADOR_EMPRESA_DEMOSTRACION, sucursalId: IDENTIFICADOR_SUCURSAL_DEMOSTRACION, activo: true }),
  Object.freeze({ id: 'demo-responsable-ventas', identidadSesion: null, nombre: 'María Ejemplo', empresaId: IDENTIFICADOR_EMPRESA_DEMOSTRACION, sucursalId: IDENTIFICADOR_SUCURSAL_DEMOSTRACION, activo: true }),
])
function responsablesTarea(contexto) {
  return catalogoResponsables.filter((persona) => persona.activo && persona.empresaId === contextoEmpresa(contexto)
    && (typeof contexto !== 'object' || contexto.sucursalId == null || persona.sucursalId === contexto.sucursalId))
}

async function presentarReferenciasActividad(recurso, registro, contexto, anterior) {
  const definiciones = {
    empresa: [empresasDemostracionAdaptador, 'nombreComercial'],
    cliente: [crearAdaptador('clientes'), 'razonSocial'],
    contacto: [crearAdaptador('contactos'), null],
    prospecto: [crearAdaptador('prospectos'), 'nombre'],
    oportunidad: [crearAdaptador('oportunidades'), 'titulo'],
    llamada: [llamadasBase, 'asunto'],
    ...(recurso === 'actividades' ? { seguimiento: [seguimientosBase, 'asunto'] } : {}),
  }
  const entradas = await Promise.all(Object.entries(definiciones).map(async ([campo, [adaptador, propiedad]]) => {
    const referencia = registro[campo]
    if (anterior?.cotizacion && referencia && String(idRelacion(referencia)) === String(idRelacion(anterior[campo]))) return [campo, anterior[campo]]
    if (referencia == null) return [campo, referencia]
    const asociado = (await adaptador.consultar(contextoOrigenCompromiso(contexto, campo), idRelacion(referencia))).datos
    const nombre = propiedad ? asociado[propiedad] : [asociado.nombre, asociado.apellidos].filter(Boolean).join(' ')
    return [campo, nombre ? { id: String(idRelacion(referencia)), nombre } : referencia]
  }))
  return Object.fromEntries(entradas)
}

async function presentarReferenciasTarea(registro, contexto, anterior) {
  const definiciones = {
    empresa: [empresasDemostracionAdaptador, 'nombreComercial'],
    cliente: [crearAdaptador('clientes'), 'razonSocial'],
    contacto: [crearAdaptador('contactos'), null],
    prospecto: [crearAdaptador('prospectos'), 'nombre'],
    oportunidad: [crearAdaptador('oportunidades'), 'titulo'],
    llamada: [llamadasBase, 'asunto'],
    seguimiento: [seguimientosBase, 'asunto'],
    actividad: [actividadesBase, 'asunto'],
  }
  const entradas = await Promise.all(Object.entries(definiciones).map(async ([campo, [adaptador, propiedad]]) => {
    const referencia = registro[campo]
    if (anterior?.cotizacion && referencia && String(idRelacion(referencia)) === String(idRelacion(anterior[campo]))) return [campo, anterior[campo]]
    if (referencia == null || referencia === '') return [campo, null]
    const asociado = (await adaptador.consultar(contextoOrigenCompromiso(contexto, campo), idRelacion(referencia))).datos
    const nombre = propiedad ? asociado[propiedad] : [asociado.nombre, asociado.apellidos].filter(Boolean).join(' ')
    return [campo, nombre ? { id: String(idRelacion(referencia)), nombre } : referencia]
  }))
  const responsable = registro.responsableAsignado
  if (responsable) {
    const persona = responsablesTarea(contexto).find(({ id }) => id === String(idRelacion(responsable)))
    entradas.push(['responsableAsignado', persona ? { id: persona.id, nombre: persona.nombre } : responsable])
  }
  return Object.fromEntries(entradas)
}

async function presentarRelacionesLlamada(registro, contexto) {
  const referencias = {
    empresa: [empresasDemostracionAdaptador, 'nombreComercial'],
    cliente: [crearAdaptador('clientes'), 'razonSocial'],
    contacto: [crearAdaptador('contactos'), null],
    prospecto: [crearAdaptador('prospectos'), 'nombre'],
    oportunidad: [crearAdaptador('oportunidades'), 'titulo'],
  }
  const presentaciones = await Promise.all(Object.entries(referencias).map(async ([campo, [adaptador, atributo]]) => {
    const referencia = registro[campo]
    if (referencia == null) return [campo, referencia]
    const relacionado = (await adaptador.consultar(contexto, idRelacion(referencia))).datos
    const nombre = atributo === null
      ? [relacionado?.nombre, relacionado?.apellidos].filter(Boolean).join(' ')
      : relacionado?.[atributo]
    return [campo, nombre ? { id: String(idRelacion(referencia)), nombre } : referencia]
  }))
  return Object.fromEntries(presentaciones)
}

async function validarOrigenCompromiso(recurso, contexto, datos, cotizacion, anterior, signal) {
  const origenes = [['llamada', llamadasBase]]
  if (['tareas', 'actividades'].includes(recurso)) origenes.push(['seguimiento', seguimientosBase])
  if (recurso === 'tareas') origenes.push(['actividad', actividadesBase])
  for (const [campoOrigen, adaptador] of origenes) {
    const id = idRelacion(datos[campoOrigen])
    if (!id || String(id) === String(idRelacion(anterior?.[campoOrigen]))) continue
    const { datos: origen } = await adaptador.consultar(contextoOrigenCompromiso(contexto, campoOrigen), id, { signal })
    comprobarCoincidenciaCotizacion(origen, cotizacion)
    if (campoOrigen === 'llamada') {
      for (const campo of ['cliente', 'contacto']) if (!datos[campo]) datos[campo] = origen[campo]
    }
  }
  if (cotizacion && recurso !== 'tareas' && datos.responsableComercial) {
    const id = idRelacion(datos.responsableComercial)
    if (String(id) === String(idRelacion(anterior?.responsableComercial))) {
      datos.responsableComercial = anterior.responsableComercial
      return
    }
    const { asignacionesCotizacionDemostracionAdaptador } = await import('./asignaciones-cotizacion.adaptador')
    const responsable = asignacionesCotizacionDemostracionAdaptador.ejecutivos(contexto)
      .find((ejecutivo) => String(ejecutivo.id) === String(id))
    if (!contexto.accesoCompromisosCotizacion?.directorio || !responsable) throw errorVinculoLlamada()
    datos.responsableComercial = { id: responsable.id, nombre: responsable.nombre }
  }
}

async function vistaCotizacionCompromiso(contexto, id, opciones) {
  return { datos: await consultarCotizacionCompromiso(contexto, id, opciones), estado: 200 }
}

function crearAdaptador(recurso) {
  return Object.freeze({
    async listar(contexto, parametros = {}, { signal } = {}) {
      revisar(signal)
      const disponibles = recurso === 'tareas' ? [...obtener(recurso, contexto), ...tareasVinculadas(contexto)] : obtener(recurso, contexto)
      const autorizados = recurso === 'llamadas' ? await filtrarLlamadasAutorizadas(contexto, disponibles, signal)
        : recursosCompromisos.has(recurso) ? await filtrarCompromisos(contexto, disponibles, (registro) => recurso === 'tareas' && esMiTarea(contexto, registro), signal)
          : disponibles
      let registros = autorizados.filter((registro) => {
        const termino = String(parametros.search ?? '').toLocaleLowerCase()
        const texto = `${etiqueta(registro)} ${registro.titulo ?? ''} ${registro.asunto ?? ''} ${registro.datosContacto?.correoElectronico ?? registro.correoElectronico ?? ''} ${registro.tipoCliente ?? ''}${recurso === 'llamadas' ? ` ${registro.telefono ?? ''} ${registro.cotizacion?.folio ?? ''}` : ''}`.toLocaleLowerCase()
        return (!termino || texto.includes(termino)) && Object.entries(parametros.filter ?? {}).every(([campo, valor]) => filtroCoincide(recurso, registro, campo, valor, contexto))
      })
      const orden = String(parametros.sort ?? '').split(',').filter(Boolean)
      for (const item of orden.reverse()) {
        const descendente = item.startsWith('-')
        const campo = descendente ? item.slice(1) : item
        registros = [...registros].sort((a, b) => String(idRelacion(valorRuta(a, campo)) ?? '').localeCompare(String(idRelacion(valorRuta(b, campo)) ?? ''), 'es', { sensitivity: 'base' }) * (descendente ? -1 : 1))
      }
      const porPagina = Math.max(1, Math.min(Number(parametros.per_page) || 25, 100))
      const total = registros.length
      const ultimaPagina = Math.max(1, Math.ceil(total / porPagina))
      const paginaActual = Math.min(Math.max(1, Number(parametros.page) || 1), ultimaPagina)
      const datos = registros.slice((paginaActual - 1) * porPagina, paginaActual * porPagina)
      revisar(signal)
      return { datos, estado: 200, paginacion: { tipo: 'completa', paginaActual, porPagina, total, ultimaPagina, tieneAnterior: paginaActual > 1, tieneSiguiente: paginaActual < ultimaPagina, desde: total ? (paginaActual - 1) * porPagina + 1 : 0, hasta: Math.min(paginaActual * porPagina, total) } }
    },
    async consultar(contexto, id, { signal } = {}) {
      revisar(signal)
      const registro = coleccionRegistro(recurso, contexto, id).find((item) => String(item.id) === String(id))
      if (!registro) throw errorNoEncontrado()
      if (recurso === 'llamadas') await verificarLlamadaVinculada(contexto, registro, { signal })
      if (recursosCompromisos.has(recurso)) await verificarCompromiso(contexto, registro, { signal }, recurso === 'tareas' && esMiTarea(contexto, registro))
      return { datos: structuredClone(registro), estado: 200 }
    },
    async crear(contexto, datos, { signal } = {}) {
      revisar(signal)
      const entrada = esquemas[recurso].creacion.parse(datos)
      const { cotizacionId, claveProgramacion, claveCreacion, ...validos } = entrada
      const esCompromiso = recursosCompromisos.has(recurso)
      const vinculo = cotizacionId == null ? null : await (esCompromiso ? consultarCotizacionCompromiso : obtenerContextoCotizacionLlamada)(
        contexto, cotizacionId, { escritura: true, signal },
      )
      if (vinculo) {
        validos.cliente ??= vinculo.cliente
        validos.contacto ??= vinculo.contacto
        if (recurso === 'llamadas') validos.responsableComercial = null
      }
      if (esCompromiso) await validarOrigenCompromiso(recurso, contexto, validos, vinculo?.cotizacion, null, signal)
      await validarRelaciones(recurso, validos, contexto)
      revisar(signal)
      const datosRelacionados = recurso === 'llamadas'
        ? { ...validos, ...await presentarRelacionesLlamada(validos, contexto) }
      : recurso === 'tareas'
          ? { ...validos, ...await presentarReferenciasTarea(validos, contexto), usuarioCreador: { id: responsablesTarea(contexto).find(({ identidadSesion }) => identidadSesion === contextoUsuario(contexto))?.id ?? 'demo-usuario-local', nombre: responsablesTarea(contexto).find(({ identidadSesion }) => identidadSesion === contextoUsuario(contexto))?.nombre ?? 'Usuario de demostración' }, contextoEmpresaId: contextoEmpresa(contexto) }
        : ['seguimientos', 'actividades'].includes(recurso)
          ? { ...validos, ...await presentarReferenciasActividad(recurso, validos, contexto) }
          : validos
      revisar(signal)
      contexto?.confirmarContextoLocal?.()
      if (vinculo && esCompromiso) {
        Object.assign(datosRelacionados, copiarContextoCompromiso(contexto, vinculo))
        if ((recurso === 'tareas' && validos.estado !== 'pendiente')
          || (recurso === 'seguimientos' && !['programado', 'pendiente'].includes(validos.estado))) throw errorVinculoLlamada(409)
        const claveEnvio = JSON.stringify([recurso, contexto.empresaId, contexto.sucursalId, contexto.usuarioId, claveCreacion])
        if (creacionesCompromisos.has(claveEnvio)) throw errorVinculoLlamada(409)
        creacionesCompromisos.add(claveEnvio)
      } else if (vinculo) {
        const claveEnvio = JSON.stringify([contexto.empresaId, contexto.sucursalId, contexto.usuarioId, claveProgramacion])
        if (programacionesVinculadas.has(claveEnvio)) throw errorVinculoLlamada(409)
        programacionesVinculadas.add(claveEnvio)
        Object.assign(datosRelacionados, {
          cotizacion: vinculo.cotizacion, ejecutivoHistorico: vinculo.ejecutivoHistorico,
          autorRegistro: actorLlamadaConfirmado(contexto), ejecutorLlamada: null,
        })
      }
      const clave = claveColeccion(recurso, contexto)
      const secuencia = (secuencias.get(clave) ?? esquemas[recurso].iniciales.length) + 1
      secuencias.set(clave, secuencia)
      const prefijo = ({ oportunidades: 'oportunidad', actividades: 'actividad', tareas: 'tarea' })[recurso] ?? recurso.slice(0, -1)
      const creadoEn = vinculo ? new Date().toISOString() : fechaDemo
      const registro = esquemas[recurso].lectura.parse({ ...datosRelacionados, id: (esCompromiso && vinculo) || (recursosClasificables.has(recurso) && sucursalComercial(contexto) !== IDENTIFICADOR_SUCURSAL_DEMOSTRACION)
        ? crypto.randomUUID() : `demo-${prefijo}-${secuencia}`, metadatos: { creadoEn, actualizadoEn: creadoEn } })
      const destino = recurso === 'tareas' && vinculo ? tareasVinculadas(contexto) : obtener(recurso, contexto)
      registrarMutacionComercial(contexto, recurso, null, registro, 'registroCreado')
      destino.push(registro)
      if (contexto?.sucursalId && !recursosClasificables.has(recurso)) {
        sucursalesOperativas.set(JSON.stringify([clave, registro.id]), String(contexto.sucursalId))
      }
      return { datos: structuredClone(registro), estado: 201 }
    },
    async actualizar(contexto, id, datos, { signal } = {}) {
      revisar(signal)
      const registros = coleccionRegistro(recurso, contexto, id)
      const indice = registros.findIndex((item) => String(item.id) === String(id))
      if (indice < 0) throw errorNoEncontrado()
      const anterior = registros[indice]
      if (recurso === 'llamadas' && anterior.cotizacion) {
        await verificarLlamadaVinculada(contexto, anterior, { escritura: true, signal })
        if (anterior.estado !== 'programada') throw errorVinculoLlamada(409)
      }
      const validos = (esquemas[recurso].actualizacion ?? esquemas[recurso].creacion).parse(datos)
      if (recursosCompromisos.has(recurso)) {
        await verificarCompromiso(contexto, anterior, { escritura: true, signal }, recurso === 'tareas' && esMiTarea(contexto, anterior))
        await validarOrigenCompromiso(recurso, contexto, validos, anterior.cotizacion, anterior, signal)
      }
      await validarRelaciones(recurso, validos, contexto, anterior)
      revisar(signal)
      const datosRelacionados = recurso === 'llamadas'
        ? { ...validos, ...await presentarRelacionesLlamada(validos, contexto) }
        : recurso === 'tareas'
          ? { ...validos, ...await presentarReferenciasTarea(validos, contexto, anterior) }
        : ['seguimientos', 'actividades'].includes(recurso)
          ? { ...validos, ...await presentarReferenciasActividad(recurso, validos, contexto, anterior) }
          : validos
      revisar(signal)
      contexto?.confirmarContextoLocal?.()
      if (recurso === 'llamadas' || anterior.cotizacion) {
        if (registros[indice] !== anterior) throw errorVinculoLlamada(409)
        if (recurso === 'llamadas' && anterior.cotizacion) datosRelacionados.responsableComercial = anterior.responsableComercial
      }
      const registro = esquemas[recurso].lectura.parse({ ...registros[indice], ...datosRelacionados, id: registros[indice].id, metadatos: { ...registros[indice].metadatos, actualizadoEn: fechaDemo } })
      registrarMutacionComercial(contexto, recurso, anterior, registro)
      registros[indice] = registro
      return { datos: structuredClone(registro), estado: 200 }
    },
  })
}

export const clientesDemostracionAdaptador = crearAdaptador('clientes')
export const contactosDemostracionAdaptador = crearAdaptador('contactos')
export const prospectosDemostracionAdaptador = crearAdaptador('prospectos')
const oportunidadesBase = crearAdaptador('oportunidades')
const mutacionesEtapaActivas = new Set()
export const oportunidadesDemostracionAdaptador = Object.freeze({
  ...oportunidadesBase,
  async cambiarEtapa(contexto, id, etapaOrigen, etapaDestino, { signal } = {}) {
    revisar(signal)
    const clave = claveColeccion('oportunidades', contexto)
    const llave = `${clave}:${String(id)}`
    if (mutacionesEtapaActivas.has(llave)) throw Object.assign(new Error('Ya hay un cambio de etapa en curso.'), { api: { tipo: 'conflicto', estado: 409, claveMensaje: 'crm.pipeline.errores.mutacionEnCurso' } })
    mutacionesEtapaActivas.add(llave)
    try {
      const registro = obtener('oportunidades', contexto).find((item) => String(item.id) === String(id))
      if (!registro) throw errorNoEncontrado()
      if (String(idRelacion(registro.etapaComercial)) !== String(etapaOrigen)) throw Object.assign(new Error('La etapa de origen cambió y requiere reconciliación.'), { api: { tipo: 'conflicto', estado: 409, claveMensaje: 'crm.pipeline.errores.etapaOrigenCambiante' } })
      if (!validarTransicionPipeline(catalogoPipelineDemostracion.transiciones, etapaOrigen, etapaDestino)) throw Object.assign(new Error('La transición entre etapas no está permitida.'), { api: { tipo: 'validacion', estado: 422, claveMensaje: 'crm.pipeline.errores.transicionNoPermitida' } })
      const actualizado = OportunidadLecturaSchema.parse({ ...registro, etapaComercial: etapaDestino, metadatos: { ...registro.metadatos, actualizadoEn: fechaDemo } })
      const registros = obtener('oportunidades', contexto)
      registros[registros.indexOf(registro)] = actualizado
      registrarEventoComercial(contexto, { tipo: 'etapaCambiada', recurso: 'oportunidades', registroId: String(id), titulo: `Etapa de ${actualizado.titulo} actualizada`, descripcion: 'La oportunidad cambió de etapa comercial.', estadoAnterior: String(etapaOrigen), estadoPosterior: String(etapaDestino), relaciones: [{ tipo: 'oportunidades', id: String(id), nombre: actualizado.titulo }], resultado: null })
      return { datos: structuredClone(actualizado), estado: 200, confirmado: true }
    } finally {
      mutacionesEtapaActivas.delete(llave)
    }
  },
})

const programacionesVinculadas = new Set()
const llamadasBase = crearAdaptador('llamadas')
const mutacionesLlamadasActivas = new Set()
async function operarLlamada(contexto, id, operacion, cambio) {
  revisar()
  const clave = `${claveColeccion('llamadas', contexto)}:${String(id)}`
  if (mutacionesLlamadasActivas.has(clave)) throw Object.assign(new Error('Ya hay una operación de llamada en curso.'), { api: { tipo: 'conflicto', estado: 409, claveMensaje: 'crm.llamadas.errores.mutacionEnCurso' } })
  mutacionesLlamadasActivas.add(clave)
  try {
    const registros = obtener('llamadas', contexto)
    const indice = registros.findIndex((registro) => String(registro.id) === String(id))
    if (indice < 0) throw errorNoEncontrado()
    const actual = registros[indice]
    if (actual.cotizacion) {
      await verificarLlamadaVinculada(contexto, actual, { escritura: true })
      if (registros[indice] !== actual) throw errorVinculoLlamada(409)
    }
    contexto?.confirmarContextoLocal?.()
    const transicion = transicionLlamadaPermitida(operacion, actual.estado)
    if (!transicion) throw Object.assign(new Error('La transición del ciclo de vida no está permitida.'), { api: { tipo: 'validacion', estado: 422, claveMensaje: 'crm.llamadas.errores.transicionNoPermitida' } })
    const actualizado = LlamadaLecturaSchema.parse({ ...actual, ...cambio(actual), estado: transicion.destino, metadatos: { ...actual.metadatos, actualizadoEn: new Date().toISOString() } })
    if (actual.cotizacion) {
      if (!cambioComercialReal(actual, actualizado)) return { datos: structuredClone(actual), estado: 200, confirmado: true }
      const tipos = { iniciar: 'llamadaIniciada', finalizar: 'llamadaFinalizada', cancelar: 'llamadaCancelada', registrarResultado: 'llamadaResultado' }
      registrarMutacionComercial(contexto, 'llamadas', actual, actualizado, tipos[operacion])
    } else {
      registrarEventoComercial(contexto, {
        tipo: operacion === 'iniciar' ? 'llamadaIniciada' : operacion === 'finalizar' ? 'llamadaFinalizada' : 'registroActualizado',
        recurso: 'llamadas', registroId: String(id), titulo: `${actualizado.asunto} · ${operacion === 'iniciar' ? 'llamada iniciada' : operacion === 'finalizar' ? 'llamada finalizada' : 'llamada actualizada'}`,
        descripcion: actualizado.observaciones, estadoAnterior: actual.estado, estadoPosterior: actualizado.estado, resultado: actualizado.resultado,
        relaciones: [{ tipo: 'llamadas', id: String(id), nombre: actualizado.asunto }],
      })
    }
    registros[indice] = actualizado
    return { datos: structuredClone(actualizado), estado: 200, confirmado: true }
  } finally { mutacionesLlamadasActivas.delete(clave) }
}

export const llamadasDemostracionAdaptador = Object.freeze({
  ...llamadasBase,
  async consultarCotizacionLlamada(contexto, id, opciones) {
    return { datos: await obtenerContextoCotizacionLlamada(contexto, id, opciones), estado: 200 }
  },
  iniciar(contexto, id) {
    return operarLlamada(contexto, id, 'iniciar', (actual) => ({
      ...RegistroInicioLlamadaSchema.parse({ fechaHoraInicioReal: new Date().toISOString() }),
      ...(actual.cotizacion ? { ejecutorLlamada: actorLlamadaConfirmado(contexto) } : {}),
    }))
  },
  finalizar(contexto, id) {
    return operarLlamada(contexto, id, 'finalizar', (actual) => {
      const fechaHoraFinReal = new Date().toISOString()
      const duracionConfirmadaSegundos = Math.max(0, Math.floor((Date.parse(fechaHoraFinReal) - Date.parse(actual.fechaHoraInicioReal)) / 1000))
      return RegistroFinLlamadaSchema.parse({ fechaHoraFinReal, duracionConfirmadaSegundos })
    })
  },
  cancelar(contexto, id) {
    return operarLlamada(contexto, id, 'cancelar', (actual) => {
      if (actual.estado !== 'enCurso') return {}
      const fechaHoraFinReal = new Date().toISOString()
      const duracionConfirmadaSegundos = Math.max(0, Math.floor((Date.parse(fechaHoraFinReal) - Date.parse(actual.fechaHoraInicioReal)) / 1000))
      return RegistroFinLlamadaSchema.parse({ fechaHoraFinReal, duracionConfirmadaSegundos })
    })
  },
  registrarResultado(contexto, id, datos) {
    const validado = RegistroResultadoLlamadaSchema.parse(datos)
    return operarLlamada(contexto, id, 'registrarResultado', (actual) => {
      if (actual.estado !== 'completada') throw Object.assign(new Error('El resultado se registra después de finalizar la llamada.'), { api: { tipo: 'conflicto', estado: 409, claveMensaje: 'crm.llamadas.errores.resultadoNoDisponible' } })
      if (actual.cotizacion && actual.resultado === validado.resultado
        && (validado.observaciones === undefined || actual.observaciones === validado.observaciones)) throw errorVinculoLlamada(409)
      return validado
    })
  },
})

const seguimientosBase = crearAdaptador('seguimientos')
const actividadesBase = crearAdaptador('actividades')
const mutacionesSeguimientoActivas = new Set()
function operarSeguimiento(contexto, id, operacion, cambio) {
  const registros = coleccionRegistro('seguimientos', contexto, id)
  const indice = registros.findIndex((registro) => String(registro.id) === String(id))
  if (indice < 0) throw errorNoEncontrado()
  const actual = registros[indice]
  const clave = actual.cotizacion ? String(actual.id) : `${claveColeccion('seguimientos', contexto)}:${String(id)}`
  if (mutacionesSeguimientoActivas.has(clave)) throw Object.assign(new Error('Ya hay una operación en curso para este seguimiento.'), { api: { tipo: 'conflicto', estado: 409, claveMensaje: 'crm.seguimientos.errores.mutacionEnCurso' } })
  mutacionesSeguimientoActivas.add(clave)
  function confirmar() {
    contexto?.confirmarContextoLocal?.()
    if (registros[indice] !== actual) throw errorVinculoLlamada(409)
    const transicion = transicionSeguimientoPermitida(operacion, actual.estado)
    if (!transicion) throw Object.assign(new Error('La transición del seguimiento no está permitida.'), { api: { tipo: 'validacion', estado: 422, claveMensaje: 'crm.seguimientos.errores.transicionNoPermitida' } })
    const cambios = cambio(actual)
    if (actual.cotizacion && transicion.destino === actual.estado && Object.entries(cambios).every(([campo, valor]) => actual[campo] === valor)) {
      return { datos: structuredClone(actual), estado: 200, confirmado: true }
    }
    const actualizado = SeguimientoLecturaSchema.parse({ ...actual, ...cambios, estado: transicion.destino, metadatos: { ...actual.metadatos, actualizadoEn: new Date().toISOString() } })
    if (actual.cotizacion) {
      if (!cambioComercialReal(actual, actualizado)) return { datos: structuredClone(actual), estado: 200, confirmado: true }
      const tipos = { completar: 'seguimientoCompletado', reprogramar: 'seguimientoReprogramado', cancelar: 'seguimientoCancelado', registrarResultado: 'seguimientoResultado' }
      registrarMutacionComercial(contexto, 'seguimientos', actual, actualizado, tipos[operacion])
    } else {
      registrarEventoComercial(contexto, {
        tipo: operacion === 'completar' ? 'seguimientoCompletado' : operacion === 'reprogramar' ? 'seguimientoReprogramado' : 'registroActualizado',
        recurso: 'seguimientos', registroId: String(id), titulo: `${actualizado.asunto} · ${operacion === 'completar' ? 'seguimiento completado' : operacion === 'reprogramar' ? 'seguimiento reprogramado' : 'seguimiento actualizado'}`,
        descripcion: actualizado.descripcion ?? actualizado.observaciones, estadoAnterior: actual.estado, estadoPosterior: actualizado.estado, resultado: actualizado.resultado,
        relaciones: [{ tipo: 'seguimientos', id: String(id), nombre: actualizado.asunto }],
      })
    }
    registros[indice] = actualizado
    return { datos: structuredClone(actualizado), estado: 200, confirmado: true }
  }
  if (actual.cotizacion) {
    return verificarCompromiso(contexto, actual, { escritura: true })
      .then(confirmar).finally(() => mutacionesSeguimientoActivas.delete(clave))
  }
  try { return confirmar() } finally { mutacionesSeguimientoActivas.delete(clave) }
}

export const seguimientosDemostracionAdaptador = Object.freeze({
  ...seguimientosBase,
  consultarCotizacionCompromiso: vistaCotizacionCompromiso,
  consultarAgenda(contexto, { desde, hasta, page = 1, per_page: porPagina = 20 } = {}, { signal } = {}) {
    const inicio = Date.parse(desde)
    const fin = Date.parse(hasta)
    if (!Number.isFinite(inicio) || !Number.isFinite(fin) || fin <= inicio || fin - inicio > 31 * 24 * 60 * 60 * 1000) {
      throw Object.assign(new TypeError('El rango de agenda no es válido o excede 31 días.'), { api: { tipo: 'validacion', estado: 422, claveMensaje: 'crm.seguimientos.errores.rangoAgendaInvalido' } })
    }
    return filtrarCompromisos(contexto, obtener('seguimientos', contexto), undefined, signal).then((autorizados) => {
      const todo = autorizados
        .filter((registro) => Date.parse(registro.fechaHoraProgramada) >= inicio && Date.parse(registro.fechaHoraProgramada) < fin)
        .sort((a, b) => Date.parse(a.fechaHoraProgramada) - Date.parse(b.fechaHoraProgramada))
      const limite = Math.max(1, Math.min(Number(porPagina) || 20, 50))
      const total = todo.length
      const ultimaPagina = Math.max(1, Math.ceil(total / limite))
      const pagina = Math.min(Math.max(1, Number(page) || 1), ultimaPagina)
      return { datos: structuredClone(todo.slice((pagina - 1) * limite, pagina * limite)), estado: 200, paginacion: { tipo: 'completa', paginaActual: pagina, porPagina: limite, total, ultimaPagina, tieneAnterior: pagina > 1, tieneSiguiente: pagina < ultimaPagina, desde: total ? (pagina - 1) * limite + 1 : 0, hasta: Math.min(pagina * limite, total) } }
    })
  },
  completar(contexto, id) {
    return operarSeguimiento(contexto, id, 'completar', () => ({ fechaHoraFinalizacion: new Date().toISOString() }))
  },
  reprogramar(contexto, id, datos) {
    const validado = ReprogramacionSeguimientoSchema.parse(datos)
    return operarSeguimiento(contexto, id, 'reprogramar', () => ({ ...validado, fechaHoraFinalizacion: null }))
  },
  cancelar(contexto, id) { return operarSeguimiento(contexto, id, 'cancelar', () => ({})) },
  registrarResultado(contexto, id, datos) {
    const validado = ResultadoSeguimientoRegistroSchema.parse(datos)
    return operarSeguimiento(contexto, id, 'registrarResultado', () => validado)
  },
})

export const actividadesDemostracionAdaptador = Object.freeze({ ...actividadesBase, consultarCotizacionCompromiso: vistaCotizacionCompromiso })

const tareasBase = crearAdaptador('tareas')
const mutacionesTareasActivas = new Set()
function errorTarea(tipo, claveMensaje, estado = 422) {
  return Object.assign(new Error('La operación de tarea no está permitida en el estado actual.'), { api: { tipo, estado, claveMensaje } })
}
function operarTarea(contexto, id, operacion, cambio, opciones = {}) {
  revisar()
  const registros = coleccionRegistro('tareas', contexto, id)
  const indice = registros.findIndex((registro) => String(registro.id) === String(id))
  if (indice < 0) throw errorNoEncontrado()
  const actual = registros[indice]
  const clave = actual.cotizacion ? String(actual.id) : `${claveColeccion('tareas', contexto)}:${String(id)}`
  if (mutacionesTareasActivas.has(clave)) throw errorTarea('conflicto', 'crm.tareas.errores.mutacionEnCurso', 409)
  mutacionesTareasActivas.add(clave)
  function confirmar() {
    contexto?.confirmarContextoLocal?.()
    if (registros[indice] !== actual) throw errorVinculoLlamada(409)
    const cambioValidado = cambio(actual)
    const actualizado = TareaLecturaSchema.parse({ ...actual, ...cambioValidado, metadatos: { ...actual.metadatos, actualizadoEn: new Date().toISOString() } })
    if (actual.cotizacion) {
      if (!cambioComercialReal(actual, actualizado)) return { datos: structuredClone(actual), estado: 200, confirmado: true }
      const tipos = { asignar: 'tareaAsignada', reasignar: 'tareaReasignada', completar: 'tareaFinalizada', iniciar: 'tareaIniciada', cancelar: 'tareaCancelada', reprogramar: 'tareaReprogramada', reabrir: 'tareaReabierta' }
      registrarMutacionComercial(contexto, 'tareas', actual, actualizado, tipos[operacion], {
        motivo: opciones.motivo, responsableAnterior: operacion === 'reasignar' ? actual.responsableAsignado : null,
      })
    } else {
      const tipoEvento = operacion === 'asignar' ? 'tareaAsignada' : operacion === 'reasignar' ? 'tareaReasignada' : operacion === 'completar' ? 'tareaFinalizada' : 'tareaActualizada'
      registrarEventoComercial(contexto, {
        tipo: tipoEvento, recurso: 'tareas', registroId: String(id), titulo: `${actualizado.titulo} · ${operacion === 'asignar' ? 'tarea asignada' : operacion === 'reasignar' ? 'tarea reasignada' : operacion === 'completar' ? 'tarea finalizada' : 'tarea actualizada'}`,
        descripcion: actualizado.observaciones, estadoAnterior: actual.estado, estadoPosterior: actualizado.estado, resultado: actualizado.resultado,
        relaciones: [{ tipo: 'tareas', id: String(id), nombre: actualizado.titulo }],
        responsable: actualizado.responsableAsignado ? { id: String(actualizado.responsableAsignado.id), nombre: String(actualizado.responsableAsignado.nombre ?? actualizado.responsableAsignado.id) } : undefined,
      })
    }
    registros[indice] = actualizado
    return { datos: structuredClone(actualizado), estado: 200, confirmado: true }
  }
  if (actual.cotizacion) {
    return verificarCompromiso(contexto, actual, { escritura: true }, esMiTarea(contexto, actual))
      .then(confirmar).finally(() => mutacionesTareasActivas.delete(clave))
  }
  try { return confirmar() } finally { mutacionesTareasActivas.delete(clave) }
}

export const tareasDemostracionAdaptador = Object.freeze({
  ...tareasBase,
  consultarCotizacionCompromiso: vistaCotizacionCompromiso,
  listarResponsables(contexto) {
    if (contextoEmpresa(contexto) == null) throw new Error('Se requiere contexto empresarial confirmado.')
    return { datos: structuredClone(responsablesTarea(contexto)), estado: 200 }
  },
  consultarMias(contexto, { usuarioId, signal, ...parametros } = {}) {
    if (!usuarioId || usuarioId !== contextoUsuario(contexto)) throw errorTarea('autorizacion', 'errores.api.accesoDenegado', 403)
    const responsable = responsablesTarea(contexto).find(({ identidadSesion }) => identidadSesion === usuarioId)
    if (!responsable) throw errorTarea('autorizacion', 'errores.api.accesoDenegado', 403)
    const filtros = { ...parametros.filter, 'responsableAsignado.id': responsable.id }
    return tareasBase.listar(contexto, { ...parametros, filter: filtros }, { signal })
  },
  asignar(contexto, id, datos) {
    const asignacion = AsignacionTareaSchema.parse(datos)
    return operarTarea(contexto, id, 'asignar', (actual) => {
      if (actual.responsableAsignado) throw errorTarea('conflicto', 'crm.tareas.errores.yaAsignada', 409)
      const responsable = responsablesTarea(contexto).find(({ id: responsableId }) => responsableId === String(idRelacion(asignacion.responsableAsignado)))
      if (!responsable) throw errorTarea('autorizacion', 'errores.api.accesoDenegado', 403)
      return { responsableAsignado: { id: responsable.id, nombre: responsable.nombre } }
    }, { motivo: asignacion.motivo })
  },
  reasignar(contexto, id, datos) {
    const asignacion = AsignacionTareaSchema.parse(datos)
    return operarTarea(contexto, id, 'reasignar', (actual) => {
      if (!actual.responsableAsignado) throw errorTarea('conflicto', 'crm.tareas.errores.sinAsignacion', 409)
      const responsable = responsablesTarea(contexto).find(({ id: responsableId }) => responsableId === String(idRelacion(asignacion.responsableAsignado)))
      if (!responsable || responsable.id === String(idRelacion(actual.responsableAsignado))) throw errorTarea('autorizacion', 'errores.api.accesoDenegado', 403)
      return { responsableAsignado: { id: responsable.id, nombre: responsable.nombre } }
    }, { motivo: asignacion.motivo })
  },
  listarResponsablesAutorizados(contexto) { return { datos: structuredClone(responsablesTarea(contexto)), estado: 200 } },
  iniciar(contexto, id) {
    return operarTarea(contexto, id, 'iniciar', (actual) => {
      if (!transicionTareaPermitida('iniciar', actual.estado)) throw errorTarea('validacion', 'crm.tareas.errores.transicionNoPermitida')
      return { estado: 'enProceso' }
    })
  },
  completar(contexto, id, datos = { resultado: 'completada' }) {
    const resultado = ResultadoTareaRegistroSchema.parse(datos)
    return operarTarea(contexto, id, 'completar', (actual) => {
      if (!transicionTareaPermitida('completar', actual.estado)) throw errorTarea('validacion', 'crm.tareas.errores.transicionNoPermitida')
      return { estado: 'completada', finalizadaEn: new Date().toISOString(), ...resultado }
    })
  },
  cancelar(contexto, id) {
    return operarTarea(contexto, id, 'cancelar', (actual) => {
      if (!transicionTareaPermitida('cancelar', actual.estado)) throw errorTarea('validacion', 'crm.tareas.errores.transicionNoPermitida')
      return { estado: 'cancelada' }
    })
  },
  reprogramar(contexto, id, datos) {
    const fechas = ReprogramacionTareaSchema.parse(datos)
    return operarTarea(contexto, id, 'reprogramar', (actual) => {
      if (!['pendiente', 'enProceso'].includes(actual.estado)) throw errorTarea('validacion', 'crm.tareas.errores.transicionNoPermitida')
      return fechas
    })
  },
  reabrir(contexto, id) {
    return operarTarea(contexto, id, 'reabrir', (actual) => {
      if (!transicionTareaPermitida('reabrir', actual.estado)) throw errorTarea('validacion', 'crm.tareas.errores.transicionNoPermitida')
      return { estado: 'pendiente', finalizadaEn: null, resultado: null }
    })
  },
})
