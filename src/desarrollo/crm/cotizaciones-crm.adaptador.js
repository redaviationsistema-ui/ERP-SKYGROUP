import { registrarCambioCotizacion } from './historial-comercial.demostracion'
import { CotizacionCrmSchema, ResumenCotizacionSchema, VinculacionCotizacionSchema, camposVinculosCotizacion } from '@/modulos/crm/contratos/cotizaciones-crm.contratos'
import { normalizarQuoteHeredada } from '@/modulos/crm/utilidades/normalizarQuoteHeredada'
import { IDENTIFICADOR_EMPRESA_DEMOSTRACION, IDENTIFICADOR_SUCURSAL_DEMOSTRACION } from '../demostracion.configuracion'
import { empresasDemostracionAdaptador } from './empresas.adaptador'
import { clientesDemostracionAdaptador, contactosDemostracionAdaptador, prospectosDemostracionAdaptador, oportunidadesDemostracionAdaptador } from './clientes-contactos.adaptador'
import { solicitudesComercialesDemostracionAdaptador } from './solicitudes-comerciales.adaptador'
import { lineasNegocioDemostracionAdaptador } from './lineas-negocio.adaptador'

const destinos = {
  empresaComercialId: empresasDemostracionAdaptador,
  clienteId: clientesDemostracionAdaptador,
  contactoId: contactosDemostracionAdaptador,
  prospectoId: prospectosDemostracionAdaptador,
  solicitudComercialId: solicitudesComercialesDemostracionAdaptador,
  oportunidadId: oportunidadesDemostracionAdaptador,
  lineaNegocioId: lineasNegocioDemostracionAdaptador,
}
const principal = {
  empresaId: IDENTIFICADOR_EMPRESA_DEMOSTRACION, sucursalId: IDENTIFICADOR_SUCURSAL_DEMOSTRACION,
}
const registros = new Map([
  normalizarQuoteHeredada({
    id: 'quote-sintetica-a', quote_number: 'COT-LOCAL-801', customer_id: 72001,
    client_name: 'Comprador Sintético Alfa', status: 'validated', sale_status: 'seguimiento',
    created_at: '2026-11-10T12:00:00Z', validation_description: 'Nota histórica ficticia de cotización.',
    items: [
      { inventory_id: 'inventario-local-801', part_number: 'PN-LOCAL-801', qty: '2', unitPrice: '12345678901234567890.2500', ex_value: '130.50', core_value: null },
      { part_number: 'PN-LOCAL-802', qty: '', or_value: '10.001', core_value: '' },
      { part_number: 'PN-LOCAL-803', unitPrice: 'N/A', core_value: 'N/A' },
    ],
    bill_to: { company: 'Comprador Sintético Alfa', city: 'Ciudad de prueba' },
    ship_to: { country: 'MX' }, final_destination: { country: 'US' },
    sales_info: { terms: 'Condiciones históricas ficticias', salesPerson: 'Vendedor Sintético' },
  }, { ...principal, id: 'cotizacion-local-801', sistema: 'quotes-demostracion' }),
  normalizarQuoteHeredada({
    id: 'quote-sintetica-b', quote_number: 'COT-LOCAL-802', status: 'ESTADO-HISTORICO-LOCAL',
    sale_status: 'PENDING', created_at: '2026-10-01', items: null,
  }, { ...principal, id: 'cotizacion-local-802', sistema: 'quotes-demostracion' }),
].map((registro) => [String(registro.id), registro]))
const texto = (valor) => String(valor ?? '').toLowerCase()
const ordenables = new Set(['folio', 'nombreCliente', 'creadaEn'])

function error(estado, tipo, claveMensaje) {
  return Object.assign(new Error(claveMensaje), { api: { estado, tipo, claveMensaje, erroresCampos: {} } })
}
function disponible(contexto) {
  return String(contexto?.empresaId) === principal.empresaId && String(contexto?.sucursalId) === principal.sucursalId
}
function obtener(contexto, id) {
  const registro = disponible(contexto) && registros.get(String(id))
  if (!registro) throw error(404, 'noEncontrado', 'errores.api.noEncontrado')
  return registro
}
function proyectar(registro, esquema) {
  return esquema.parse(Object.fromEntries(Object.keys(esquema.shape).map((campo) => [campo, registro[campo]])))
}
function coincide(registro, filtros) {
  const fecha = String(registro.creadaEn ?? '').slice(0, 10)
  return (!filtros.desde || (fecha && fecha >= filtros.desde))
    && (!filtros.hasta || (fecha && fecha <= filtros.hasta))
    && (!filtros.estadoOriginal || texto(registro.estadoOriginal) === texto(filtros.estadoOriginal))
    && (!filtros.lineaNegocioId || String(registro.vinculos.lineaNegocioId) === String(filtros.lineaNegocioId))
    && (!filtros.vinculacion || (Object.keys(registro.vinculos).length > 0) === (filtros.vinculacion === 'vinculada'))
}

export const cotizacionesCrmDemostracionAdaptador = Object.freeze({
  async listar(contexto, { search, sort, filter = {}, page, per_page, relacion } = {}, { signal, buscarPartidas = false, incluir = () => true } = {}) {
    signal?.throwIfAborted()
    const termino = texto(search).trim()
    let filas = disponible(contexto) ? [...registros.values()] : []
    if (relacion) {
      if (!camposVinculosCotizacion.includes(relacion.campo) || relacion.id == null) throw error(422, 'validacion', 'crm.validaciones.relacionNoDisponible')
      filas = filas.filter(({ vinculos }) => Object.hasOwn(vinculos, relacion.campo)
        && String(vinculos[relacion.campo]) === String(relacion.id))
    }
    filas = filas.filter((registro) => incluir(registro) && coincide(registro, filter) && (!termino
      || [registro.folio, registro.nombreCliente].some((valor) => texto(valor).includes(termino))
      || (buscarPartidas && registro.partidas?.some(({ numeroParte }) => texto(numeroParte).includes(termino)))))
    for (const orden of String(sort ?? '').split(',').reverse()) {
      const descendente = orden.startsWith('-')
      const campo = descendente ? orden.slice(1) : orden
      if (ordenables.has(campo)) filas.sort((a, b) => texto(a[campo]).localeCompare(texto(b[campo])) * (descendente ? -1 : 1))
    }
    const total = filas.length
    const porPagina = Math.min(100, Math.max(1, Math.trunc(Number(per_page)) || 25))
    const ultimaPagina = Math.max(1, Math.ceil(total / porPagina))
    const paginaActual = Math.min(ultimaPagina, Math.max(1, Math.trunc(Number(page)) || 1))
    const inicio = (paginaActual - 1) * porPagina
    const datos = filas.slice(inicio, inicio + porPagina).map((registro) => proyectar(registro, ResumenCotizacionSchema))
    return { datos, estado: 200, paginacion: { tipo: 'completa', total, porPagina, paginaActual, ultimaPagina, tieneAnterior: paginaActual > 1, tieneSiguiente: paginaActual < ultimaPagina, desde: total ? inicio + 1 : 0, hasta: inicio + datos.length } }
  },
  async consultar(contexto, id, { signal } = {}) {
    signal?.throwIfAborted()
    return { datos: proyectar(obtener(contexto, id), CotizacionCrmSchema), estado: 200 }
  },
  async partidas(contexto, id, { signal } = {}) {
    signal?.throwIfAborted()
    const { folio, moneda, partidas } = obtener(contexto, id)
    return { datos: structuredClone({ id, folio, moneda, partidas }), estado: 200 }
  },
  async vincular(contexto, id, entrada, { signal, confirmar = () => {} } = {}) {
    signal?.throwIfAborted()
    obtener(contexto, id)
    const cambios = VinculacionCotizacionSchema.safeParse(entrada)
    if (!cambios.success) throw error(422, 'validacion', 'crm.validaciones.relacionNoDisponible')
    for (const [campo, destino] of Object.entries(cambios.data)) {
      if (destino === undefined) continue
      try {
        const { datos } = await destinos[campo].consultar(contexto, destino, { signal })
        if (campo === 'lineaNegocioId' && !datos.activo && String(obtener(contexto, id).vinculos[campo]) !== String(destino)) {
          throw new Error('Línea inactiva.')
        }
      } catch (causa) {
        if (causa.name === 'AbortError') throw causa
        throw error(422, 'validacion', 'crm.validaciones.relacionNoDisponible')
      }
    }
    signal?.throwIfAborted()
    confirmar()
    const registro = obtener(contexto, id)
    const nuevos = { ...registro.vinculos }
    for (const [campo, destino] of Object.entries(cambios.data)) {
      if (destino === undefined) continue
      if (Object.hasOwn(nuevos, campo) && String(nuevos[campo]) !== String(destino)) {
        throw error(409, 'conflicto', 'crm.cotizaciones.vinculoExistente')
      }
      if (!Object.hasOwn(nuevos, campo)) nuevos[campo] = destino
    }
    const tipos = {
      empresaComercialId: 'empresas', clienteId: 'clientes', contactoId: 'contactos',
      prospectoId: 'prospectos', oportunidadId: 'oportunidades', solicitudComercialId: 'solicitudesComerciales', lineaNegocioId: 'lineasNegocio',
    }
    const relaciones = Object.entries(nuevos).filter(([campo]) => !Object.hasOwn(registro.vinculos, campo))
      .map(([campo, id]) => ({ tipo: tipos[campo], id: String(id) }))
    if (relaciones.length) {
      registrarCambioCotizacion(contexto, registro, { tipo: 'cotizacionVinculada', relaciones })
      registros.set(String(id), { ...registro, vinculos: nuevos })
    }
    return { datos: proyectar(registros.get(String(id)), CotizacionCrmSchema), estado: 200 }
  },
})

export function leerCotizacionesParaReportes(contexto) {
  return disponible(contexto) ? [...registros.values()].map((registro) => proyectar(registro, ResumenCotizacionSchema)) : []
}
