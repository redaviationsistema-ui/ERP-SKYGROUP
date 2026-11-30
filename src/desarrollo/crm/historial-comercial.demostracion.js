import { EventoComercialSchema, FiltrosHistorialComercialSchema } from '@/modulos/crm/contratos/historial-comercial.contratos'

const colecciones = new Map()
const secuencias = new Map()
const semilla = Object.freeze([
  { id: 'demo-evento-oportunidad-1', tipo: 'etapaCambiada', recurso: 'oportunidades', registroId: 'demo-oportunidad-1', titulo: 'Etapa comercial actualizada', descripcion: 'La oportunidad avanzó a negociación.', fechaHora: '2026-11-26T17:00:00.000Z', responsable: { id: 'demo-usuario-local', nombre: 'Administrador ERP' }, relaciones: [{ tipo: 'empresas', id: 'demo-empresa-1', nombre: 'Horizonte Demo' }, { tipo: 'clientes', id: 'demo-cliente-1', nombre: 'Distribuidora Ejemplo del Valle' }], estadoAnterior: 'calificada', estadoPosterior: 'negociacion', resultado: null, metadatos: {}, contextoEmpresaId: 'demo:empresa-sky-group', confirmado: true, programado: false },
  { id: 'demo-evento-llamada-1', tipo: 'llamadaFinalizada', recurso: 'llamadas', registroId: 'demo-llamada-3', titulo: 'Llamada comercial finalizada', descripcion: 'Se confirmó el cierre de la llamada.', fechaHora: '2026-11-27T15:08:30.000Z', responsable: { id: 'demo-usuario-local', nombre: 'Administrador ERP' }, relaciones: [{ tipo: 'oportunidades', id: 'demo-oportunidad-1', nombre: 'Negociación de servicio sintético' }], estadoAnterior: 'enCurso', estadoPosterior: 'completada', resultado: 'contactoEstablecido', metadatos: {}, contextoEmpresaId: 'demo:empresa-sky-group', confirmado: true, programado: false },
  { id: 'demo-evento-actividad-1', tipo: 'actividadRegistrada', recurso: 'actividades', registroId: 'demo-actividad-1', titulo: 'Actividad comercial registrada', descripcion: 'Resumen de conversación comercial.', fechaHora: '2026-11-28T17:00:00.000Z', responsable: { id: 'demo-usuario-local', nombre: 'Administrador ERP' }, relaciones: [{ tipo: 'clientes', id: 'demo-cliente-1', nombre: 'Distribuidora Ejemplo del Valle' }, { tipo: 'oportunidades', id: 'demo-oportunidad-1', nombre: 'Negociación de servicio sintético' }], estadoAnterior: null, estadoPosterior: 'registrada', resultado: 'informacionCompartida', metadatos: {}, contextoEmpresaId: 'demo:empresa-sky-group', confirmado: true, programado: false },
])

function claveContexto(contexto) {
  if (!contexto || typeof contexto !== 'object' || !contexto.empresaId || !contexto.sucursalId || !contexto.usuarioId) {
    throw new Error('El historial requiere empresa, sucursal y usuario confirmados.')
  }
  return `${contexto.empresaId}:${contexto.sucursalId}:${contexto.usuarioId}`
}

function normalizarContexto(contexto) {
  if (typeof contexto === 'string' && contexto) {
    return { empresaId: contexto, sucursalId: 'demo:sucursal-local', zonaHoraria: 'UTC', usuarioId: 'demo:usuario-local' }
  }
  return contexto
}

function obtener(contexto) {
  const clave = claveContexto(contexto)
  if (!colecciones.has(clave)) {
    const eventos = semilla
      .filter(({ contextoEmpresaId }) => contextoEmpresaId === contexto.empresaId)
      .map((evento) => EventoComercialSchema.parse(structuredClone(evento)))
    colecciones.set(clave, eventos)
    secuencias.set(clave, 0)
  }
  return colecciones.get(clave)
}

function revisar(signal) {
  if (signal?.aborted) {
    const error = new Error('Consulta local cancelada.')
    error.name = 'AbortError'
    throw error
  }
}

function relacion(tipo, valor) {
  if (valor == null || valor === '') return null
  const id = typeof valor === 'object' ? valor.id : valor
  if (id == null || id === '') return null
  const nombre = typeof valor === 'object' ? valor.nombre : undefined
  return { tipo, id: String(id), ...(nombre ? { nombre: String(nombre).slice(0, 240) } : {}) }
}

function tituloRegistro(recurso, registro) {
  return String(registro.titulo ?? registro.asunto ?? registro.nombreComercial ?? registro.razonSocial ?? registro.nombre ?? `Registro ${registro.id}`).slice(0, 240)
}

export function registrarEventoComercial(contexto, entrada) {
  contexto = normalizarContexto(contexto)
  const eventos = obtener(contexto)
  const clave = claveContexto(contexto)
  const secuencia = (secuencias.get(clave) ?? 0) + 1
  secuencias.set(clave, secuencia)
  const evento = EventoComercialSchema.parse({
    ...entrada,
    id: `${entrada.recurso}-${entrada.registroId}-${secuencia}`,
    fechaHora: entrada.fechaHora ?? new Date().toISOString(),
    responsable: entrada.responsable ?? { id: String(contexto.usuarioId), nombre: 'Usuario de demostración' },
    relaciones: entrada.relaciones ?? [],
    metadatos: entrada.metadatos ?? {},
    contextoEmpresaId: contexto.empresaId,
    confirmado: true,
    programado: false,
  })
  eventos.unshift(evento)
  return structuredClone(evento)
}

export function registrarMutacionComercial(contexto, recurso, anterior, actual, operacion = 'registroActualizado') {
  contexto = normalizarContexto(contexto)
  const tipo = recurso === 'actividades' && operacion === 'registroCreado' ? 'actividadRegistrada' : operacion
  const recursosRelacionados = {
    empresa: 'empresas', empresaComercial: 'empresas', cliente: 'clientes', contacto: 'contactos',
    prospecto: 'prospectos', oportunidad: 'oportunidades', llamada: 'llamadas',
    seguimiento: 'seguimientos', actividad: 'actividades',
  }
  const relaciones = Object.entries(recursosRelacionados).map(([campo, tipo]) => relacion(tipo, actual[campo])).filter(Boolean)
  const responsable = actual.responsableAsignado ?? actual.responsableComercial ?? actual.ejecutivoResponsable ?? actual.ejecutivoAsignado ?? actual.usuarioCreador
  return registrarEventoComercial(contexto, {
    tipo,
    recurso,
    registroId: String(actual.id),
    titulo: tipo === 'actividadRegistrada' ? 'Actividad comercial registrada' : `${tituloRegistro(recurso, actual)}${tipo === 'registroCreado' ? ' · registro creado' : ' · registro actualizado'}`,
    descripcion: actual.descripcion ?? actual.asunto ?? actual.observaciones ?? null,
    fechaHora: new Date().toISOString(),
    responsable: responsable ? { id: String(typeof responsable === 'object' ? responsable.id : responsable), nombre: String(typeof responsable === 'object' ? responsable.nombre ?? responsable.id : responsable) } : undefined,
    relaciones,
    estadoAnterior: anterior?.estado ?? anterior?.etapaComercial ?? null,
    estadoPosterior: actual.estado ?? actual.etapaComercial ?? null,
    resultado: actual.resultado ?? null,
  })
}

function coincideEntidad(evento, tipo, id) {
  return (evento.recurso === tipo && evento.registroId === id)
    || evento.relaciones.some((referencia) => referencia.tipo === tipo && referencia.id === id)
}

export const historialComercialDemostracionAdaptador = Object.freeze({
  listar(contexto, parametros = {}, { signal } = {}) {
    revisar(signal)
    const filtros = FiltrosHistorialComercialSchema.parse(parametros)
    let eventos = obtener(contexto).filter((evento) => {
      const fecha = new Intl.DateTimeFormat('en-CA', { timeZone: contexto.zonaHoraria || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(evento.fechaHora))
      const texto = `${evento.titulo} ${evento.descripcion ?? ''} ${evento.registroId} ${evento.relaciones.map(({ nombre, id }) => `${nombre ?? ''} ${id}`).join(' ')}`.toLocaleLowerCase()
      return (!filtros.desde || fecha >= filtros.desde)
        && (!filtros.hasta || fecha <= filtros.hasta)
        && (!filtros.tipo || evento.tipo === filtros.tipo)
        && (!filtros.recurso || evento.recurso === filtros.recurso)
        && (!filtros.responsableId || evento.responsable?.id === filtros.responsableId)
        && (!filtros.entidadTipo || coincideEntidad(evento, filtros.entidadTipo, filtros.entidadId))
        && (!filtros.search || texto.includes(filtros.search.toLocaleLowerCase()))
    })
    eventos = [...eventos].sort((a, b) => Date.parse(b.fechaHora) - Date.parse(a.fechaHora) || b.id.localeCompare(a.id))
    const totalVisible = eventos.length
    const ultimaPagina = Math.max(1, Math.ceil(totalVisible / filtros.per_page))
    const paginaActual = Math.min(filtros.page, ultimaPagina)
    const datos = eventos.slice((paginaActual - 1) * filtros.per_page, paginaActual * filtros.per_page)
    revisar(signal)
    return { datos: structuredClone(datos), estado: 200, paginacion: { tipo: 'completa', paginaActual, porPagina: filtros.per_page, total: totalVisible, ultimaPagina, tieneAnterior: paginaActual > 1, tieneSiguiente: paginaActual < ultimaPagina, desde: totalVisible ? (paginaActual - 1) * filtros.per_page + 1 : 0, hasta: Math.min(paginaActual * filtros.per_page, totalVisible) } }
  },
  consultar(contexto, id, { signal } = {}) {
    revisar(signal)
    const evento = obtener(contexto).find((registro) => registro.id === String(id))
    if (!evento) throw Object.assign(new Error('El evento no está disponible en el contexto actual.'), { api: { tipo: 'noEncontrado', estado: 404, claveMensaje: 'errores.api.noEncontrado' } })
    return { datos: structuredClone(evento), estado: 200 }
  },
  consultarPorEntidad(contexto, tipo, id, parametros = {}, opciones = {}) {
    const resultado = this.listar(contexto, { ...parametros, entidadTipo: tipo, entidadId: id }, opciones)
    return resultado
  },
})
