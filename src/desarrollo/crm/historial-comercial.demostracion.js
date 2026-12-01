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
  return JSON.stringify(['usuario', contexto.empresaId, contexto.sucursalId, contexto.usuarioId])
}

function normalizarContexto(contexto) {
  if (typeof contexto === 'string' && contexto) {
    return { empresaId: contexto, sucursalId: 'demo:sucursal-local', zonaHoraria: 'UTC', usuarioId: 'demo:usuario-local' }
  }
  return contexto
}

function claveSucursal(contexto) {
  if (!contexto?.empresaId || !contexto?.sucursalId) throw new Error('El historial requiere empresa y sucursal confirmadas.')
  return JSON.stringify(['cotizaciones', contexto.empresaId, contexto.sucursalId])
}

function obtener(contexto, compartidos = false) {
  const clave = compartidos ? claveSucursal(contexto) : claveContexto(contexto)
  if (!colecciones.has(clave)) {
    const eventos = (compartidos ? [] : semilla)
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

function persona(valor) {
  if (!valor) return null
  const id = typeof valor === 'object' ? valor.id : valor
  if (id == null) return null
  return { id: String(id), nombre: String(valor.nombre ?? id).slice(0, 240) }
}

export function registrarEventoComercial(contexto, entrada) {
  contexto = normalizarContexto(contexto)
  if (entrada.confirmado === false) return null
  const compartido = Boolean(entrada.cotizacion)
  const clave = compartido ? claveSucursal(contexto) : claveContexto(contexto)
  const eventos = obtener(contexto, compartido)
  const secuencia = (secuencias.get(clave) ?? 0) + 1
  const origen = entrada.cotizacion?.origen
  if (origen && (String(origen.empresaId) !== String(contexto.empresaId) || String(origen.sucursalId) !== String(contexto.sucursalId))) {
    throw new Error('El evento pertenece a otro contexto.')
  }
  const evento = EventoComercialSchema.parse({
    ...entrada,
    id: compartido ? `evento-cotizacion-${String(secuencia).padStart(8, '0')}-${crypto.randomUUID()}`
      : `${entrada.recurso}-${entrada.registroId}-${secuencia}`,
    fechaHora: entrada.fechaHora ?? new Date().toISOString(),
    autor: persona(entrada.autor ?? contexto.actorLlamada ?? contexto.actorHistorial),
    responsable: persona(entrada.responsable),
    responsableAnterior: persona(entrada.responsableAnterior),
    relaciones: entrada.relaciones ?? [],
    metadatos: entrada.metadatos ?? {},
    contextoEmpresaId: String(contexto.empresaId),
    contextoSucursalId: String(contexto.sucursalId),
    confirmado: true,
    programado: false,
  })
  secuencias.set(clave, secuencia)
  eventos.unshift(evento)
  return structuredClone(evento)
}

export function registrarCambioCotizacion(contexto, cotizacion, entrada) {
  const referencia = { id: cotizacion.id, origen: cotizacion.origen, folio: cotizacion.folio }
  const folio = String(cotizacion.folio || cotizacion.id)
  return registrarEventoComercial(contexto, {
    ...entrada, recurso: 'cotizaciones', registroId: String(cotizacion.id), cotizacion: referencia,
    titulo: folio.slice(0, 240),
    relaciones: [{ tipo: 'cotizaciones', id: String(cotizacion.id), nombre: folio.slice(0, 240) }, ...(entrada.relaciones ?? [])],
  })
}

export function cambioComercialReal(anterior, actual) {
  if (!anterior) return true
  const datos = (registro) => Object.fromEntries(Object.entries(registro).filter(([campo]) => campo !== 'metadatos').sort(([a], [b]) => a.localeCompare(b)))
  return JSON.stringify(datos(anterior)) !== JSON.stringify(datos(actual))
}

export function registrarMutacionComercial(contexto, recurso, anterior, actual, operacion = 'registroActualizado', opciones = {}) {
  if (actual.cotizacion && !cambioComercialReal(anterior, actual)) return null
  contexto = normalizarContexto(contexto)
  const tipo = recurso === 'actividades' && operacion === 'registroCreado' ? 'actividadRegistrada' : operacion
  const recursosRelacionados = {
    empresa: 'empresas', empresaComercial: 'empresas', cliente: 'clientes', contacto: 'contactos',
    prospecto: 'prospectos', oportunidad: 'oportunidades', llamada: 'llamadas',
    seguimiento: 'seguimientos', actividad: 'actividades', cotizacion: 'cotizaciones',
  }
  const relaciones = Object.entries(recursosRelacionados).map(([campo, tipo]) => relacion(tipo, actual[campo])).filter(Boolean)
  for (const referencia of relaciones) if (referencia.tipo === 'cotizaciones') referencia.nombre = String(actual.cotizacion.folio ?? actual.cotizacion.id).slice(0, 240)
  const unicas = [...new Map(relaciones.map((referencia) => [JSON.stringify([referencia.tipo, referencia.id]), referencia])).values()]
  const responsable = actual.responsableAsignado ?? actual.responsableComercial ?? actual.ejecutivoResponsable ?? actual.ejecutivoAsignado ?? actual.ejecutivoHistorico ?? (actual.cotizacion ? null : actual.usuarioCreador)
  return registrarEventoComercial(contexto, {
    tipo,
    recurso,
    registroId: String(actual.id),
    titulo: actual.cotizacion ? tituloRegistro(recurso, actual) : tipo === 'actividadRegistrada' ? 'Actividad comercial registrada' : `${tituloRegistro(recurso, actual)}${tipo === 'registroCreado' ? ' · registro creado' : ' · registro actualizado'}`,
    descripcion: actual.cotizacion ? (actual.observaciones ?? actual.descripcion ?? null) : (actual.descripcion ?? actual.asunto ?? actual.observaciones ?? null),
    fechaHora: new Date().toISOString(),
    responsable: responsable ? { id: String(typeof responsable === 'object' ? responsable.id : responsable), nombre: String(typeof responsable === 'object' ? responsable.nombre ?? responsable.id : responsable) } : undefined,
    relaciones: unicas,
    cotizacion: actual.cotizacion ? { id: actual.cotizacion.id, origen: actual.cotizacion.origen, folio: actual.cotizacion.folio } : undefined,
    motivo: opciones.motivo,
    responsableAnterior: opciones.responsableAnterior,
    estadoAnterior: normalizarEstado(anterior?.estado ?? anterior?.etapaComercial),
    estadoPosterior: normalizarEstado(actual.estado ?? actual.etapaComercial),
    resultado: actual.resultado ?? null,
  })
}

const normalizarEstado = (estado) => estado == null ? null : String(estado?.id ?? estado).slice(0, 120)

function coincideEntidad(evento, tipo, id) {
  return (evento.recurso === tipo && evento.registroId === id)
    || evento.relaciones.some((referencia) => referencia.tipo === tipo && referencia.id === id)
}

export const historialComercialDemostracionAdaptador = Object.freeze({
  listar(contexto, parametros = {}, { signal, proyectar } = {}) {
    revisar(signal)
    const filtros = FiltrosHistorialComercialSchema.parse(parametros)
    const propios = obtener(contexto)
    const compartidos = proyectar ? obtener(contexto, true) : []
    const candidatos = [...propios, ...compartidos].filter((evento) => !filtros.entidadTipo || coincideEntidad(evento, filtros.entidadTipo, filtros.entidadId))
    const prepararPagina = (visibles) => {
      let eventos = visibles.filter((evento) => {
        const fecha = new Intl.DateTimeFormat('en-CA', { timeZone: contexto.zonaHoraria || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(evento.fechaHora))
        const texto = `${evento.cotizacion?.folio ?? ''} ${evento.titulo} ${evento.descripcion ?? ''} ${evento.registroId} ${evento.relaciones.map(({ nombre, id }) => `${nombre ?? ''} ${id}`).join(' ')}`.toLocaleLowerCase()
        return (!filtros.desde || fecha >= filtros.desde)
          && (!filtros.hasta || fecha <= filtros.hasta)
          && (!filtros.tipo || evento.tipo === filtros.tipo)
          && (!filtros.recurso || evento.recurso === filtros.recurso)
          && (!filtros.responsableId || evento.responsable?.id === filtros.responsableId)
          && (!filtros.entidadTipo || coincideEntidad(evento, filtros.entidadTipo, filtros.entidadId))
          && (!filtros.folio || String(evento.cotizacion?.folio ?? '').toLocaleLowerCase().includes(filtros.folio.toLocaleLowerCase()))
          && (!filtros.search || texto.includes(filtros.search.toLocaleLowerCase()))
      })
      eventos = [...eventos].sort((a, b) => Date.parse(b.fechaHora) - Date.parse(a.fechaHora) || b.id.localeCompare(a.id))
      const totalVisible = eventos.length
      const ultimaPagina = Math.max(1, Math.ceil(totalVisible / filtros.per_page))
      const paginaActual = Math.min(filtros.page, ultimaPagina)
      const datos = eventos.slice((paginaActual - 1) * filtros.per_page, paginaActual * filtros.per_page)
      revisar(signal)
      return { datos: structuredClone(datos), estado: 200, paginacion: { tipo: 'completa', paginaActual, porPagina: filtros.per_page, total: totalVisible, ultimaPagina, tieneAnterior: paginaActual > 1, tieneSiguiente: paginaActual < ultimaPagina, desde: totalVisible ? (paginaActual - 1) * filtros.per_page + 1 : 0, hasta: Math.min(paginaActual * filtros.per_page, totalVisible) } }
    }
    return proyectar ? Promise.all(candidatos.map(proyectar)).then((resultados) => prepararPagina(resultados.filter(Boolean))) : prepararPagina(candidatos)
  },
  consultar(contexto, id, { signal, proyectar } = {}) {
    revisar(signal)
    const evento = [...obtener(contexto), ...(proyectar ? obtener(contexto, true) : [])].find((registro) => registro.id === String(id))
    function devolver(autorizado) {
      revisar(signal)
      if (!autorizado) throw Object.assign(new Error('El evento no está disponible en el contexto actual.'), { api: { tipo: 'noEncontrado', estado: 404, claveMensaje: 'errores.api.noEncontrado' } })
      return { datos: structuredClone(autorizado), estado: 200 }
    }
    return evento && proyectar ? Promise.resolve(proyectar(evento)).then(devolver) : devolver(evento)
  },
  consultarPorEntidad(contexto, tipo, id, parametros = {}, opciones = {}) {
    const resultado = this.listar(contexto, { ...parametros, entidadTipo: tipo, entidadId: id }, opciones)
    return resultado
  },
})
