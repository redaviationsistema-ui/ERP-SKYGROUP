import {
  SolicitudComercialActualizacionParcialSchema,
  SolicitudComercialCreacionSchema,
  SolicitudComercialLecturaSchema,
} from '@/modulos/crm/contratos/solicitudes-comerciales.contratos'
import { IDENTIFICADOR_EMPRESA_DEMOSTRACION, IDENTIFICADOR_SUCURSAL_DEMOSTRACION } from '../demostracion.configuracion'
import { lineasNegocioDemostracionAdaptador } from './lineas-negocio.adaptador'

const instanteDemo = '2026-11-30T12:00:00.000Z'
const catalogoInicial = Object.freeze([
  ['web', 'WEB-0001', 'Solicitud de renta ejecutiva', 'renta-aviones', 'Ana Ejemplo'],
  ['whatsapp', 'WA-0002', 'Disponibilidad de helicóptero', 'renta-helicopteros', 'Carlos Muestra'],
  ['correo', 'EM-0003', 'Cotización de motores', 'venta-motores', 'María Prueba'],
  ['llamada', 'LL-0004', 'Consulta de villas', 'villas-lujo', 'Luis Local'],
  ['capturaAdministrativa', 'AD-0005', 'Solicitud de carga aérea', 'carga-aerea', 'Sofía Demostración'],
])
const almacenes = new Map()
const secuencias = new Map()
const sucursalesIniciales = new Map([[String(IDENTIFICADOR_EMPRESA_DEMOSTRACION), String(IDENTIFICADOR_SUCURSAL_DEMOSTRACION)]])
const claveContexto = ({ empresaId, sucursalId }) => JSON.stringify([String(empresaId), String(sucursalId)])
const normalizar = (valor) => String(valor ?? '').toLocaleLowerCase()

function revisar(contexto, signal) {
  if (!contexto?.empresaId || !contexto?.sucursalId) throw new Error('Se requiere empresa y sucursal activas para solicitudes comerciales.')
  if (signal?.aborted) { const error = new Error('Consulta local cancelada.'); error.name = 'AbortError'; throw error }
}

function obtener(contexto) {
  const empresa = String(contexto.empresaId)
  const sucursal = String(contexto.sucursalId)
  if (!sucursalesIniciales.has(empresa)) sucursalesIniciales.set(empresa, sucursal)
  const principal = sucursal === sucursalesIniciales.get(empresa)
  const clave = claveContexto(contexto)
  if (!almacenes.has(clave)) {
    const registros = (principal ? catalogoInicial : []).map(([canal, folio, asunto, codigoLinea, nombre], indice) => ({
      canal, folio, asunto, codigoLinea,
      lineaNegocioId: `demo-linea-negocio-${{ web: 1, whatsapp: 2, correo: 7, llamada: 9, capturaAdministrativa: 3 }[canal]}`,
      nombre, indice,
    }))
    const registrosNormalizados = registros.map(({ canal, folio, asunto, lineaNegocioId, nombre, indice }) => SolicitudComercialLecturaSchema.parse({
      id: `demo-solicitud-comercial-${indice + 1}`,
      empresaId: contexto.empresaId,
      folio,
      referenciaExterna: `EXT-${indice + 1}`,
      lineaNegocioId,
      interesado: { nombre, empresa: null, correo: null, telefono: null },
      canal,
      fuenteOrigen: canal === 'capturaAdministrativa' ? 'Captura administrativa local' : canal,
      fechaRecepcion: '2026-11-30',
      asunto,
      descripcion: null,
      datosOriginales: { canal, nota: 'Muestra local para desarrollo; no corresponde a una solicitud real.' },
      datosEspecializados: { categoriaOrigen: 'demostracion' },
      estadoAtencion: 'recibida',
      prioridad: indice === 1 ? 'alta' : 'normal',
      clienteId: null,
      prospectoId: indice === 0 && empresa === String(IDENTIFICADOR_EMPRESA_DEMOSTRACION) ? 'demo-prospecto-1' : null,
      oportunidadId: indice === 0 && empresa === String(IDENTIFICADOR_EMPRESA_DEMOSTRACION) ? 'demo-oportunidad-1' : null,
      ejecutivoId: null,
      observaciones: null,
      metadatos: { creadoEn: instanteDemo, actualizadoEn: instanteDemo },
    }))
    almacenes.set(clave, registrosNormalizados)
    secuencias.set(clave, registrosNormalizados.length)
  }
  return almacenes.get(clave)
}

function errorNoEncontrado() {
  return Object.assign(new Error('La solicitud comercial no existe en este contexto empresarial.'), { api: { tipo: 'noEncontrado', estado: 404, claveMensaje: 'errores.api.recursoNoEncontrado', erroresCampos: {} } })
}
function resolverCampo(registro, ruta) { return ruta.split('.').reduce((valor, segmento) => valor?.[segmento], registro) }
function buscar(registro, termino) {
  return [registro.folio, registro.referenciaExterna, registro.asunto, registro.descripcion, registro.interesado?.nombre, registro.interesado?.empresa, registro.interesado?.correo, registro.interesado?.telefono, registro.canal, registro.fuenteOrigen]
    .some((valor) => normalizar(valor).includes(termino))
}

async function validarLinea(contexto, lineaNegocioId) {
  const resultado = await lineasNegocioDemostracionAdaptador.consultar(contexto, lineaNegocioId)
  if (!resultado.datos.activo || String(resultado.datos.empresaId) !== String(contexto.empresaId)) {
    throw Object.assign(new Error('La línea seleccionada no está activa en la empresa actual.'), { api: { tipo: 'validacion', estado: 422, claveMensaje: 'crm.validaciones.relacionNoDisponible', erroresCampos: { lineaNegocioId: ['crm.validaciones.relacionNoDisponible'] } } })
  }
}

async function validarVinculos(contexto, cambios, anterior) {
  for (const [campo, recurso] of [['prospectoId', 'prospectos'], ['oportunidadId', 'oportunidades']]) {
    const id = cambios[campo]
    if (id == null || String(id) === String(anterior?.[campo])) continue
    const adaptadores = await import('./clientes-contactos.adaptador')
    try {
      await adaptadores[`${recurso}DemostracionAdaptador`].consultar(contexto, id)
    } catch {
      throw Object.assign(new Error('El registro relacionado no existe en la sucursal activa.'), {
        api: { tipo: 'validacion', estado: 422, claveMensaje: 'crm.validaciones.relacionNoDisponible', erroresCampos: { [campo]: ['crm.validaciones.relacionNoDisponible'] } },
      })
    }
  }
}

export const solicitudesComercialesDemostracionAdaptador = Object.freeze({
  async listar(contexto, parametros = {}, { signal } = {}) {
    revisar(contexto, signal)
    const termino = normalizar(parametros.search).trim()
    let registros = obtener(contexto).filter((registro) => (!termino || buscar(registro, termino))
      && Object.entries(parametros.filter ?? {}).every(([campo, valor]) => normalizar(resolverCampo(registro, campo)) === normalizar(valor)))
    for (const orden of String(parametros.sort ?? '').split(',').filter(Boolean).reverse()) {
      const descendente = orden.startsWith('-')
      const campo = descendente ? orden.slice(1) : orden
      if (!['folio', 'asunto', 'interesado.nombre', 'canal', 'estadoAtencion', 'prioridad', 'fechaRecepcion'].includes(campo)) continue
      registros = [...registros].sort((a, b) => normalizar(resolverCampo(a, campo)).localeCompare(normalizar(resolverCampo(b, campo)), 'es', { sensitivity: 'base' }) * (descendente ? -1 : 1))
    }
    const total = registros.length
    const porPagina = Math.max(1, Math.min(Number(parametros.per_page) || 25, 100))
    const ultimaPagina = Math.max(1, Math.ceil(total / porPagina))
    const paginaActual = Math.min(Math.max(1, Number(parametros.page) || 1), ultimaPagina)
    const datos = registros.slice((paginaActual - 1) * porPagina, paginaActual * porPagina).map((registro) => structuredClone(registro))
    revisar(contexto, signal)
    return { datos, estado: 200, paginacion: { tipo: 'completa', paginaActual, porPagina, total, ultimaPagina, tieneAnterior: paginaActual > 1, tieneSiguiente: paginaActual < ultimaPagina, desde: total ? (paginaActual - 1) * porPagina + 1 : 0, hasta: Math.min(paginaActual * porPagina, total) } }
  },
  async consultar(contexto, id, { signal } = {}) {
    revisar(contexto, signal)
    const registro = obtener(contexto).find((elemento) => String(elemento.id) === String(id))
    if (!registro) throw errorNoEncontrado()
    return { datos: structuredClone(registro), estado: 200 }
  },
  async crear(contexto, entrada, { signal } = {}) {
    revisar(contexto, signal)
    const datos = SolicitudComercialCreacionSchema.parse(entrada)
    await validarLinea(contexto, datos.lineaNegocioId)
    await validarVinculos(contexto, datos)
    revisar(contexto, signal)
    contexto.confirmarContextoLocal?.()
    const registros = obtener(contexto)
    const clave = claveContexto(contexto)
    const secuencia = secuencias.get(clave) + 1
    secuencias.set(clave, secuencia)
    const id = String(contexto.sucursalId) === sucursalesIniciales.get(String(contexto.empresaId)) ? `demo-solicitud-comercial-${secuencia}` : crypto.randomUUID()
    const registro = SolicitudComercialLecturaSchema.parse({ ...datos, id, empresaId: contexto.empresaId, folio: `SOL-${String(secuencia).padStart(5, '0')}`, metadatos: { creadoEn: instanteDemo, actualizadoEn: instanteDemo } })
    registros.push(registro)
    return { datos: structuredClone(registro), estado: 201 }
  },
  async actualizar(contexto, id, entrada, { signal } = {}) {
    revisar(contexto, signal)
    const cambios = SolicitudComercialActualizacionParcialSchema.parse(entrada)
    const registros = obtener(contexto)
    const indice = registros.findIndex((registro) => String(registro.id) === String(id))
    if (indice < 0) throw errorNoEncontrado()
    const anterior = registros[indice]
    if (cambios.lineaNegocioId !== undefined && String(cambios.lineaNegocioId) !== String(anterior.lineaNegocioId)) await validarLinea(contexto, cambios.lineaNegocioId)
    await validarVinculos(contexto, cambios, anterior)
    revisar(contexto, signal)
    contexto.confirmarContextoLocal?.()
    const vigente = registros[indice]
    const registro = SolicitudComercialLecturaSchema.parse({ ...vigente, ...cambios, id: vigente.id, folio: vigente.folio, empresaId: vigente.empresaId, metadatos: { ...vigente.metadatos, actualizadoEn: instanteDemo } })
    registros[indice] = registro
    return { datos: structuredClone(registro), estado: 200 }
  },
})

export function leerSolicitudesParaReportes(contexto) {
  revisar(contexto)
  return structuredClone(obtener(contexto).map(({ id, folio, asunto, canal, fechaRecepcion, estadoAtencion, lineaNegocioId, ejecutivoId }) => ({ id, folio, asunto, canal, fechaRecepcion, estadoAtencion, lineaNegocioId, ejecutivoId })))
}
