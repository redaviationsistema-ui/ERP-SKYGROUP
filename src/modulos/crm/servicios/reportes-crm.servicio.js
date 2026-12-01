import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import { accesoReporteDenegado, consultarDashboardCrm } from './dashboard-crm.servicio'
import { ConfiguracionReporteCrmSchema } from '../configuraciones/reportes-crm.contrato-configuracion'
import { reporteCrmPorId } from '../configuraciones/reportes-crm.configuracion'
import { validarPaginaReporteCrm } from '../contratos/dashboard-crm.contratos'

const poblarTexto = (valor) => String(valor?.nombre ?? valor ?? '').trim()

export async function consultarReporteCrm(identificador, configuracion = {}, opciones = {}) {
  const reporte = reporteCrmPorId(identificador)
  if (!reporte) throw new RangeError('El reporte comercial solicitado no está registrado.')
  if (reporte.requisitos && !autorizarEnSesionActual(reporte.requisitos)) throw accesoReporteDenegado()
  const parametros = ConfiguracionReporteCrmSchema.parse(configuracion)
  const datos = await consultarDashboardCrm(parametros.filtros, opciones)
  const cobertura = datos.cobertura ?? {}
  if (reporte.requisitos && !autorizarEnSesionActual(reporte.requisitos)) throw accesoReporteDenegado()
  const filas = identificador === 'ejecutivos' ? crearFilasEjecutivos(datos.registros, cobertura)
    : identificador === 'lineas-negocio' ? crearFilasPorLinea(datos.registros) : datos.registros[reporte.recurso] ?? []
  const filtradas = filtrarReporte(filas, identificador, parametros)
  const ordenadas = ordenarReporte(filtradas, parametros)
  const parcial = identificador === 'ejecutivos'
    ? ['llamadas', 'seguimientos', 'tareas', 'actividades', 'asignaciones'].some((recurso) => cobertura[recurso] === false)
    : cobertura[reporte.recurso] === false
  const pagina = Math.min(parametros.pagina, Math.max(1, Math.ceil(filtradas.length / parametros.porPagina)))
  const inicio = (pagina - 1) * parametros.porPagina
  return validarPaginaReporteCrm({
    estado: 'disponible', registros: ordenadas.slice(inicio, inicio + parametros.porPagina),
    total: filtradas.length, pagina, porPagina: parametros.porPagina, parcial,
    resumen: crearResumen(reporte.id, filtradas, datos.valoresPipeline),
    ...(identificador === 'oportunidades' ? { etapas: datos.etapas } : {}),
    opciones: datos.opciones, metadatos: datos.metadatos,
  })
}

function filtrarReporte(filas, tipo, { filtros, busqueda }) {
  const termino = busqueda.toLocaleLowerCase()
  return filas.filter((fila) => {
    if (tipo === 'ejecutivos' && filtros.responsable && String(fila.responsable?.id) !== filtros.responsable) return false
    if (tipo === 'oportunidades' && filtros.moneda && fila.importeEstimado?.moneda !== filtros.moneda) return false
    return !termino || [fila.folio, fila.folioCotizacion, fila.nombre, fila.razonSocial, fila.titulo, fila.asunto, fila.lineaNegocio, fila.responsable]
      .some((valor) => poblarTexto(valor).toLocaleLowerCase().includes(termino))
  })
}

function ordenarReporte(filas, { orden, direccion }) {
  if (!orden) return filas
  return [...filas].sort((a, b) => poblarTexto(a[orden]).localeCompare(poblarTexto(b[orden]), undefined, { numeric: true })
    * (direccion === 'asc' ? 1 : -1))
}

function crearResumen(tipo, filas, valoresPipeline) {
  if (tipo === 'conversion') {
    const ganadas = filas.filter((fila) => fila.estado === 'ganada').length
    const cerradas = filas.filter((fila) => ['ganada', 'perdida'].includes(fila.estado)).length
    return { ganadas, cerradas, tasa: cerradas ? ganadas / cerradas : null }
  }
  return { total: filas.length, ...(tipo === 'oportunidades' ? { porMoneda: valoresPipeline } : {}) }
}

function crearFilasPorLinea(registros) {
  const agrupados = new Map()
  for (const [recurso, campo] of [['solicitudes-comerciales', 'solicitudes'], ['cotizaciones', 'cotizaciones']]) {
    for (const { lineaNegocio } of registros[recurso]) {
      if (!lineaNegocio) continue
      const { id } = lineaNegocio
      const fila = agrupados.get(id) ?? { id, lineaNegocio, solicitudes: 0, cotizaciones: 0 }
      fila[campo] += 1
      agrupados.set(id, fila)
    }
  }
  return [...agrupados.values()]
}

function crearFilasEjecutivos(registros, cobertura) {
  const agrupados = new Map()
  const asociar = (responsable, campo, condicion = true) => {
    if (!responsable?.id || !condicion) return
    const id = String(responsable.id)
    const fila = agrupados.get(id) ?? {
      id, responsable, titulo: responsable.nombre ?? id, prospectosAsignados: 0, oportunidadesGestionadas: 0,
      oportunidadesGanadas: 0, llamadasCompletadas: 0, seguimientosRealizados: 0, tareasAsignadas: 0,
      tareasCompletadas: 0, actividadesRegistradas: 0, cotizacionesAsignadas: cobertura.asignaciones ? 0 : null,
    }
    fila[campo] += 1
    agrupados.set(id, fila)
  }
  registros.prospectos.forEach((fila) => asociar(fila.ejecutivoAsignado, 'prospectosAsignados'))
  registros.oportunidades.forEach((fila) => {
    asociar(fila.ejecutivoResponsable, 'oportunidadesGestionadas')
    asociar(fila.ejecutivoResponsable, 'oportunidadesGanadas', fila.estado === 'ganada')
  })
  registros.llamadas.forEach((fila) => asociar(fila.responsableComercial ?? fila.ejecutorLlamada, 'llamadasCompletadas', fila.estado === 'completada'))
  registros.seguimientos.forEach((fila) => asociar(fila.responsableComercial, 'seguimientosRealizados', fila.estado === 'completado'))
  registros.tareas.forEach((fila) => {
    asociar(fila.responsableAsignado ? fila.responsableAnalitico : null, 'tareasAsignadas')
    asociar(fila.responsableAsignado ? fila.responsableAnalitico : null, 'tareasCompletadas', fila.estado === 'completada')
  })
  registros.actividades?.forEach((fila) => asociar(fila.responsableComercial, 'actividadesRegistradas', fila.estado === 'registrada'))
  registros.asignaciones?.forEach((fila) => asociar(fila.responsable, 'cotizacionesAsignadas'))
  return [...agrupados.values()]
}
