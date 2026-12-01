import { SIN_LINEA_NEGOCIO } from '@/modulos/crm/configuraciones/clasificacion-comercial.configuracion'
import { leerCotizacionesParaReportes } from './cotizaciones-crm.adaptador'
export { leerSolicitudesParaReportes } from './solicitudes-comerciales.adaptador'
import { leerLineasParaReportes } from './lineas-negocio.adaptador'
import { asignacionesCotizacionDemostracionAdaptador, proyectarResponsabilidadCotizacion } from './asignaciones-cotizacion.adaptador'

const estadosPendientes = {
  llamadas: ['programada', 'enCurso'],
  seguimientos: ['pendiente', 'programado', 'enProceso'],
  tareas: ['pendiente', 'enProceso'],
}
const claveRaiz = 'crm.dashboard.especializado'

export function fechaCalendarioContexto(instante, zonaHoraria = 'UTC') {
  if (!instante) return null
  if (typeof instante === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(instante)) return instante
  const fecha = new Date(instante)
  if (Number.isNaN(fecha.getTime())) return null
  return new Intl.DateTimeFormat('en-CA', { timeZone: zonaHoraria }).format(fecha)
}

export function enPeriodo(instante, contexto, { fechaInicial, fechaFinal }) {
  if (!fechaInicial && !fechaFinal) return true
  const fecha = fechaCalendarioContexto(instante, contexto.zonaHoraria || 'UTC')
  return Boolean(fecha && (!fechaInicial || fecha >= fechaInicial) && (!fechaFinal || fecha <= fechaFinal))
}

export function unicosPorIdentidad(filas, clave = ({ id }) => String(id)) {
  return [...new Map(filas.map((fila) => [clave(fila), fila])).values()]
}

export function coincideLinea(filtro, id) {
  return !filtro || (filtro === SIN_LINEA_NEGOCIO ? id == null : filtro === String(id))
}

function distribuir(id, filas, obtenerOpcion) {
  const conteos = new Map()
  for (const fila of filas) {
    const opcion = obtenerOpcion(fila)
    const clave = String(opcion.id)
    const cantidad = (conteos.get(clave)?.cantidad ?? 0) + 1
    conteos.set(clave, { ...opcion, id: clave, cantidad })
  }
  return { id, nombre: id, elementos: [...conteos.values()] }
}

const sinLinea = { id: SIN_LINEA_NEGOCIO, nombre: '', claveNombre: 'crm.clasificacion.sinLinea' }
const opcionCodigo = (id, claveNombre) => ({ id, nombre: '', claveNombre })

export function prepararCatalogosAnalitica(contexto, responsables) {
  const { acceso = {} } = contexto
  const lineas = acceso.lineas ? leerLineasParaReportes(contexto) : null
  const aliasResponsables = new Map(responsables.filter(({ identidadSesion }) => identidadSesion)
    .map(({ id, identidadSesion }) => [id, identidadSesion]))
  const ejecutivos = acceso.ejecutivos ? unicosPorIdentidad([
    ...asignacionesCotizacionDemostracionAdaptador.ejecutivos(contexto, { incluirInactivos: true }),
    ...responsables.filter(({ identidadSesion }) => !identidadSesion),
  ].map(({ id, nombre }) => ({ id: String(id), nombre }))) : null
  const claves = new Map(lineas?.map((linea) => [linea.id, linea]))
  return {
    opciones: { lineas, ejecutivos, filtros: [
      ...(acceso.solicitudes ? ['canal'] : []),
      ...(acceso.cotizaciones ? ['vinculacion'] : []),
      ...(acceso.asignaciones ? ['asignacion'] : []),
    ] },
    normalizarResponsable(persona) {
      const id = aliasResponsables.get(String(persona?.id))
      return id ? { ...persona, id } : persona
    },
    lineaVisible(id) {
      return lineas && (id == null ? sinLinea : claves.get(String(id)) ?? opcionCodigo(String(id), 'crm.dashboard.etiquetaSinCatalogo'))
    },
  }
}

export function responsableOperativo(fila) {
  return fila.responsableAsignado ?? fila.responsableComercial ?? fila.ejecutorLlamada ?? fila.ejecutivoHistorico ?? null
}

export function analiticaEspecializada(contexto, filtros, operacionActual, registros, lineaVisible, solicitudesDisponibles) {
  const { acceso = {} } = contexto
  const coincideResponsable = (id) => !filtros.responsable || filtros.responsable === String(id)
  const solicitudes = acceso.solicitudes ? unicosPorIdentidad(solicitudesDisponibles)
    .filter((fila) => enPeriodo(fila.fechaRecepcion, contexto, filtros)
      && (!filtros.canal || fila.canal === filtros.canal)
      && (!filtros.estado || fila.estadoAtencion === filtros.estado)
      && coincideLinea(filtros.lineaNegocioId, fila.lineaNegocioId)
      && coincideResponsable(fila.ejecutivoId))
    .map((fila) => ({ ...fila, lineaNegocio: lineaVisible(fila.lineaNegocioId) })) : []

  const cotizaciones = acceso.cotizaciones ? unicosPorIdentidad(leerCotizacionesParaReportes(contexto),
    ({ origen }) => JSON.stringify([origen.sistema, String(origen.identificador), String(origen.empresaId), String(origen.sucursalId)]))
    .map((cotizacion) => {
      const { id, folio, creadaEn, vinculos, estadoOriginal, moneda } = cotizacion
      const asignacion = acceso.asignaciones ? proyectarResponsabilidadCotizacion(cotizacion).asignacion : null
      return {
        id, folio, creadaEn, moneda, estadoOriginal, lineaNegocio: lineaVisible(vinculos.lineaNegocioId),
        lineaNegocioId: vinculos.lineaNegocioId ?? null,
        vinculacion: Object.values(vinculos).some((valor) => valor != null) ? 'vinculada' : 'sinVincular',
        asignacion: acceso.asignaciones ? asignacion ? 'vigente' : 'sinAsignar' : null,
        responsable: asignacion?.ejecutivo ?? null,
      }
    })
    .filter((fila) => coincideLinea(filtros.lineaNegocioId, fila.lineaNegocioId)
      && (!filtros.estado || String(fila.estadoOriginal) === filtros.estado)
      && (!filtros.vinculacion || fila.vinculacion === filtros.vinculacion)
      && (!filtros.asignacion || fila.asignacion === filtros.asignacion)
      && coincideResponsable(fila.responsable?.id)) : []

  const carga = Object.entries(estadosPendientes).flatMap(([recurso, estados]) =>
    operacionActual[recurso].filter(({ estado }) => estados.includes(estado)))
  const porEjecutivo = (fila) => fila.responsable ?? fila.responsableAnalitico
    ?? opcionCodigo('sinResponsable', `${claveRaiz}.sinResponsable`)
  const porLinea = ({ lineaNegocio }) => lineaNegocio
  const porAsignacion = ({ asignacion }) => opcionCodigo(asignacion, `${claveRaiz}.${asignacion}`)
  const distribuciones = [
    ...(acceso.solicitudes ? [distribuir('solicitudesCanal', solicitudes, ({ canal }) => opcionCodigo(canal, `crm.solicitudesComerciales.opciones.canal.${canal}`))] : []),
    ...(acceso.solicitudes && acceso.lineas ? [distribuir('solicitudesLinea', solicitudes, porLinea)] : []),
    ...(acceso.cotizaciones && acceso.lineas ? [distribuir('cotizacionesLinea', cotizaciones, porLinea)] : []),
    ...(acceso.asignaciones ? [
      distribuir('cotizacionesAsignacion', cotizaciones, porAsignacion),
      distribuir('cotizacionesEjecutivo', cotizaciones, porEjecutivo),
    ] : []),
    ...(acceso.especializado ? [distribuir('cargaEjecutivo', carga, porEjecutivo)] : []),
  ]
  const indicador = (identificador, valor, autorizado) => ({
    identificador, valor: autorizado ? valor : null, tipo: 'cantidad',
    disponibilidad: autorizado ? 'disponible' : 'noAutorizado',
  })
  const contarEstado = (estado) => solicitudes.filter(({ estadoAtencion }) => estadoAtencion === estado).length
  const indicadores = [
    indicador('solicitudesRecibidas', solicitudes.length, acceso.solicitudes),
    indicador('solicitudesPendientes', contarEstado('recibida'), acceso.solicitudes),
    indicador('solicitudesEnAtencion', contarEstado('enRevision'), acceso.solicitudes),
    indicador('solicitudesAtendidas', contarEstado('atendida'), acceso.solicitudes),
    indicador('solicitudesWeb', solicitudes.filter(({ canal }) => canal === 'web').length, acceso.solicitudes),
    indicador('cotizacionesAutorizadas', cotizaciones.length, acceso.cotizaciones && (!filtros.responsable || acceso.asignaciones)),
    indicador('cotizacionesVinculadas', cotizaciones.filter((fila) => fila.vinculacion === 'vinculada').length, acceso.cotizaciones && (!filtros.responsable || acceso.asignaciones)),
    indicador('cotizacionesSinVincular', cotizaciones.filter((fila) => fila.vinculacion === 'sinVincular').length, acceso.cotizaciones && (!filtros.responsable || acceso.asignaciones)),
    indicador('cotizacionesAsignadas', cotizaciones.filter((fila) => fila.asignacion === 'vigente').length, acceso.asignaciones),
    indicador('cotizacionesSinAsignar', cotizaciones.filter((fila) => fila.asignacion === 'sinAsignar').length, acceso.asignaciones),
    indicador('actividadesRegistradas', registros.actividades.filter(({ estado }) => estado === 'registrada').length, acceso.especializado && acceso.actividades),
  ]
  return { indicadores, distribuciones, registros: { 'solicitudes-comerciales': solicitudes, cotizaciones, asignaciones: acceso.asignaciones ? cotizaciones : [] } }
}
