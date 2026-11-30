import { consultarDashboardCrm } from './dashboard-crm.servicio'
import { ConfiguracionReporteCrmSchema } from '../configuraciones/reportes-crm.contrato-configuracion'
import { reporteCrmPorId } from '../configuraciones/reportes-crm.configuracion'
import { validarPaginaReporteCrm } from '../contratos/dashboard-crm.contratos'

const RECURSOS_REPORTE = Object.freeze({
  clientes: 'clientes', prospectos: 'prospectos', oportunidades: 'oportunidades', llamadas: 'llamadas',
  seguimientos: 'seguimientos', tareas: 'tareas',
})

export async function consultarReporteCrm(identificador, configuracion = {}, opciones = {}) {
  const reporte = reporteCrmPorId(identificador)
  if (!reporte) throw new RangeError('El reporte comercial solicitado no está registrado.')
  const parametros = ConfiguracionReporteCrmSchema.parse(configuracion)
  const datos = await consultarDashboardCrm(parametros.filtros, opciones)
  const filas = identificador === 'ejecutivos' ? crearFilasEjecutivos(datos.registros) : (datos.registros?.[RECURSOS_REPORTE[reporte.recurso]] ?? [])
  const filtradas = filtrarReporte(filas, identificador, parametros.filtros)
  const inicio = (parametros.pagina - 1) * parametros.porPagina
  const pagina = filtradas.slice(inicio, inicio + parametros.porPagina)
  const valoresPipeline = datos.valoresPipeline.filter(({ moneda }) => !parametros.filtros.moneda || moneda === parametros.filtros.moneda)
  const resumen = crearResumen(reporte.id, filtradas, valoresPipeline)
  return validarPaginaReporteCrm({
    estado: 'disponible', registros: pagina, total: filtradas.length,
    pagina: parametros.pagina, porPagina: parametros.porPagina, resumen,
    ...(identificador === 'oportunidades' ? { etapas: datos.etapas } : {}),
    metadatos: datos.metadatos,
  })
}

function filtrarReporte(filas, tipo, filtros) {
  return filas.filter((fila) => {
    if (filtros.estado && String(fila.estado) !== filtros.estado) return false
    if (filtros.etapa && String(fila.etapaComercial) !== filtros.etapa) return false
    if (filtros.origen && String(fila.origenComercial) !== filtros.origen) return false
    if (filtros.categoria && String(fila.categoriaComercial ?? fila.categoriaInteres) !== filtros.categoria) return false
    if (tipo === 'ejecutivos' && filtros.responsable && String(fila.responsable?.id) !== filtros.responsable) return false
    if (tipo === 'oportunidades' && filtros.moneda && fila.importeEstimado?.moneda !== filtros.moneda) return false
    return true
  })
}

function crearResumen(tipo, filas, valoresPipeline) {
  if (tipo === 'conversion') {
    const ganadas = filas.filter((fila) => fila.estado === 'ganada').length
    const cerradas = filas.filter((fila) => ['ganada', 'perdida'].includes(fila.estado)).length
    return { ganadas, cerradas, tasa: cerradas ? ganadas / cerradas : null }
  }
  return { total: filas.length, ...(tipo === 'oportunidades' ? { porMoneda: valoresPipeline } : {}) }
}

function crearFilasEjecutivos(registros) {
  const agrupados = new Map()
  const asociar = (responsable, campoContador, condicion = () => true) => {
    if (!responsable?.id || !condicion()) return
    const id = String(responsable.id)
    const fila = agrupados.get(id) ?? { id, responsable, titulo: responsable.nombre ?? id, prospectosAsignados: 0, oportunidadesGestionadas: 0, oportunidadesGanadas: 0, llamadasCompletadas: 0, seguimientosRealizados: 0, tareasAsignadas: 0, tareasCompletadas: 0 }
    fila[campoContador] += 1
    agrupados.set(id, fila)
  }
  registros.prospectos.forEach((fila) => asociar(fila.ejecutivoAsignado, 'prospectosAsignados'))
  registros.oportunidades.forEach((fila) => {
    asociar(fila.ejecutivoResponsable, 'oportunidadesGestionadas')
    asociar(fila.ejecutivoResponsable, 'oportunidadesGanadas', () => fila.estado === 'ganada')
  })
  registros.llamadas.forEach((fila) => asociar(fila.responsableComercial, 'llamadasCompletadas', () => fila.estado === 'completada'))
  registros.seguimientos.forEach((fila) => asociar(fila.responsableComercial, 'seguimientosRealizados', () => fila.estado === 'completado'))
  registros.tareas.forEach((fila) => {
    asociar(fila.responsableAsignado, 'tareasAsignadas')
    asociar(fila.responsableAsignado, 'tareasCompletadas', () => fila.estado === 'completada')
  })
  return [...agrupados.values()]
}
