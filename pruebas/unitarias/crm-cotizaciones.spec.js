// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import enrutador from '@/rutas'
import { evaluarPermisos } from '@/compartido/utilidades/evaluarPermisos'
import { normalizarQuoteHeredada } from '@/modulos/crm/utilidades/normalizarQuoteHeredada'
import { QuoteHeredadaSchema } from '@/modulos/crm/contratos/quotes-heredadas.contratos'
import { VinculacionCotizacionSchema } from '@/modulos/crm/contratos/cotizaciones-crm.contratos'
import { PERMISOS_COTIZACIONES, requisitosCotizacion } from '@/modulos/crm/configuraciones/cotizaciones-crm.configuracion'
import { servicioCotizacionesCrm } from '@/modulos/crm/servicios/cotizaciones-crm.servicio'
import { cotizacionesCrmDemostracionAdaptador as adaptador } from '@/desarrollo/crm/cotizaciones-crm.adaptador'
import { IDENTIFICADOR_EMPRESA_DEMOSTRACION, IDENTIFICADOR_SUCURSAL_DEMOSTRACION } from '@/desarrollo/demostracion.configuracion'

const contexto = { empresaId: IDENTIFICADOR_EMPRESA_DEMOSTRACION, sucursalId: IDENTIFICADOR_SUCURSAL_DEMOSTRACION }
const id = 'cotizacion-local-801'

it('conserva los nombres del contrato original y normaliza todas las partidas sin mezclar importes', () => {
  const original = {
    id: 9, quote_number: 'N-9', customer_id: 42, status: 'validated', sale_status: 'PENDING',
    bill_to: { company: 'A', postal: '00123' }, ship_to: null, final_destination: { country: 'MX' },
    sales_info: { salesPerson: 'Texto histórico', validUntil: '' }, validation_description: '<em>texto</em>',
    items: [
      { part_number: 'Q-1', qty: '.5', unitPrice: '00012345678901234567890.5600', or_value: '1.20e2', ex_value: null, core_value: '' },
      { core_value: 'N/A' }, { core_value: null, unitPrice: 1e-7 }, {},
    ],
  }
  expect(QuoteHeredadaSchema.parse(original)).toEqual(original)
  const cotizacion = normalizarQuoteHeredada(original, { ...contexto, id, sistema: 'origen-A' })
  expect(cotizacion).toMatchObject({
    origen: { ...contexto, identificador: 9, sistema: 'origen-A' },
    folio: 'N-9', estadoOriginal: 'validated', estadoVentaOriginal: 'PENDING',
    clienteHistoricoId: 42, moneda: null, vinculos: {}, descripcionValidacion: '<em>texto</em>',
    facturacion: { empresa: 'A', codigoPostal: '00123' }, envio: null, destinoFinal: { pais: 'MX' },
    informacionComercial: { vendedorHistorico: 'Texto histórico', validaHasta: '' }, original,
  })
  expect(cotizacion.partidas[0]).toMatchObject({
    inventarioId: undefined, cantidad: { decimal: '0.5' },
    precioUnitario: { decimal: '12345678901234567890.5600' },
    valorOriginal: { decimal: '120' }, valorIntercambio: { original: null, decimal: null },
    valorNucleo: { original: '', decimal: null },
  })
  expect(cotizacion.partidas[1].valorNucleo).toEqual({ original: 'N/A', decimal: null })
  expect(cotizacion.partidas[2].precioUnitario.decimal).toBe('0.0000001')
  expect(cotizacion.partidas[3].valorNucleo.decimal).toBeNull()
  expect(normalizarQuoteHeredada({ id: 9, items: null }, { ...contexto, id, sistema: 'origen-B' }).partidas).toBeNull()
})

it('separa las cuatro rutas y los permisos, y mantiene el servicio fuera de demostración cerrado', async () => {
  for (const [sufijo, permiso] of [['', 'consultar'], ['/cotizacion', 'consultar'], ['/cotizacion/partidas', 'partidas'], ['/cotizacion/vincular', 'vincular']]) {
    const ruta = enrutador.resolve('/crm/cotizaciones' + sufijo)
    expect(ruta.matched.at(-1).components.default).toBeTypeOf('function')
    expect(ruta.meta.requisitosAutorizacion.permiso).toBe(PERMISOS_COTIZACIONES[permiso])
  }
  for (const permiso of ['partidas', 'vincular']) {
    const sesion = { estaAutenticado: true, estado: 'autenticada', permisos: ['crm.consultar', PERMISOS_COTIZACIONES.consultar], contextoEmpresarial: contexto }
    expect(evaluarPermisos(requisitosCotizacion(PERMISOS_COTIZACIONES[permiso]), sesion).autorizado).toBe(false)
  }
  expect(servicioCotizacionesCrm.disponible).toBe(false)
  await expect(servicioCotizacionesCrm.listar()).rejects.toMatchObject({ name: 'ErrorServicioCrmNoDisponible' })
  expect(VinculacionCotizacionSchema.safeParse({ clienteId: 'demo-cliente-1', moneda: 'USD' }).success).toBe(false)
})

it('hace cumplir los permisos en la frontera del servicio local', async () => {
  vi.stubEnv('VITE_MODO_DEMOSTRACION', 'true')
  const pinia = createPinia()
  const sesion = useAlmacenSesion(pinia)
  try {
    sesion.estado = 'autenticada'
    sesion.sesion = { autenticada: true, contextoEmpresarial: contexto }
    sesion.usuario = { id: 'sesion-pruebas', permisos: ['crm.consultar', PERMISOS_COTIZACIONES.consultar] }
    sesion.modoDemostracionActivo = true
    await expect(servicioCotizacionesCrm.consultar(id)).resolves.toMatchObject({ estado: 200 })
    await expect(servicioCotizacionesCrm.partidas(id)).rejects.toMatchObject({ api: { estado: 403 } })
    await expect(servicioCotizacionesCrm.vincular(id, { clienteId: 'demo-cliente-1' })).rejects.toMatchObject({ api: { estado: 403 } })
    expect((await servicioCotizacionesCrm.listar({ search: 'PN-LOCAL-803' })).datos).toEqual([])
    sesion.usuario = { ...sesion.usuario, permisos: [PERMISOS_COTIZACIONES.partidas] }
    await expect(servicioCotizacionesCrm.partidas(id)).resolves.toMatchObject({ estado: 200 })
    await expect(servicioCotizacionesCrm.consultar(id)).rejects.toMatchObject({ api: { estado: 403 } })
  } finally {
    setActivePinia(undefined)
    vi.unstubAllEnvs()
  }
})

it('consulta, filtra y pagina sin exponer partidas en el listado ni detalle', async () => {
  const pagina = await adaptador.listar(contexto, { sort: '-folio', per_page: 1, page: 2 })
  expect(pagina.paginacion).toMatchObject({ total: 2, ultimaPagina: 2 })
  expect(pagina.datos[0].id).toBe(id)
  expect((await adaptador.listar(contexto, { search: 'PN-LOCAL-803' })).datos).toEqual([])
  expect((await adaptador.listar(contexto, { search: 'PN-LOCAL-803' }, { buscarPartidas: true })).datos).toHaveLength(1)
  expect((await adaptador.listar(contexto, { search: 'comprador sintético', filter: { estadoOriginal: 'validated', desde: '2026-11-01', hasta: '2026-11-30' } })).datos).toHaveLength(1)
  const { datos } = await adaptador.consultar(contexto, id)
  expect(datos).not.toHaveProperty('original')
  expect(datos).not.toHaveProperty('partidas')
  expect((await adaptador.partidas(contexto, id)).datos.partidas).toHaveLength(3)
  expect((await adaptador.partidas(contexto, 'cotizacion-local-802')).datos.partidas).toBeNull()
})

it('valida contexto, rechaza asociaciones ajenas y mantiene una sola relación por tipo', async () => {
  for (const ajeno of [{ ...contexto, sucursalId: 'ajena' }, { ...contexto, empresaId: 'ajena' }]) {
    expect((await adaptador.listar(ajeno)).datos).toEqual([])
    await expect(adaptador.partidas(ajeno, id)).rejects.toMatchObject({ api: { estado: 404 } })
    await expect(adaptador.vincular(ajeno, id, { clienteId: 'demo-cliente-1' })).rejects.toMatchObject({ api: { estado: 404 } })
  }
  const cambios = { clienteId: 'demo-cliente-1', lineaNegocioId: 'demo-linea-negocio-1' }
  await expect(adaptador.vincular(contexto, id, { ...cambios, oportunidadId: 'ajena' })).rejects.toMatchObject({ api: { estado: 422 } })
  expect((await adaptador.consultar(contexto, id)).datos.vinculos).toEqual({})
  await adaptador.vincular(contexto, id, cambios)
  await expect(adaptador.vincular(contexto, id, cambios)).resolves.toMatchObject({ datos: { vinculos: cambios } })
  await expect(adaptador.vincular(contexto, id, { clienteId: 'demo-cliente-2' })).rejects.toMatchObject({ api: { estado: 409 } })
  const { datos } = await adaptador.listar(contexto, { relacion: { campo: 'clienteId', id: 'demo-cliente-1' }, filter: { vinculacion: 'vinculada', lineaNegocioId: cambios.lineaNegocioId } })
  expect(datos.map(({ id }) => id)).toEqual([id])
})
