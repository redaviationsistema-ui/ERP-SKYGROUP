import { expect, it } from 'vitest'
import { oportunidadesDemostracionAdaptador as oportunidades, prospectosDemostracionAdaptador as prospectos } from '@/desarrollo/crm/clientes-contactos.adaptador'
import { lineasNegocioDemostracionAdaptador as lineas } from '@/desarrollo/crm/lineas-negocio.adaptador'
import { solicitudesComercialesDemostracionAdaptador as solicitudes } from '@/desarrollo/crm/solicitudes-comerciales.adaptador'
import { IDENTIFICADOR_SUCURSAL_DEMOSTRACION } from '@/desarrollo/demostracion.configuracion'
import { SIN_LINEA_NEGOCIO, TODAS_LINEAS_NEGOCIO } from '@/modulos/crm/configuraciones/clasificacion-comercial.configuracion'

const contexto = (empresaId) => ({ empresaId, sucursalId: IDENTIFICADOR_SUCURSAL_DEMOSTRACION, usuarioId: 'usuario-prueba' })
const lineaNegocioId = 'demo-linea-negocio-1'
const solicitudComercialId = 'demo-solicitud-comercial-1'

it('vincula registros existentes y filtra el pipeline antes de paginar', async () => {
  const actual = contexto('clasificacion-vinculada')
  const { datos: prospecto } = await prospectos.crear(actual, { nombre: 'Clasificado', lineaNegocioId, solicitudComercialId })
  const { datos: oportunidad } = await oportunidades.crear(actual, { titulo: 'Clasificada', etapaComercial: 'nueva', prospecto: prospecto.id, lineaNegocioId, solicitudComercialId })
  await expect(solicitudes.actualizar(actual, solicitudComercialId, { prospectoId: prospecto.id, oportunidadId: oportunidad.id }))
    .resolves.toMatchObject({ datos: { prospectoId: prospecto.id, oportunidadId: oportunidad.id } })
  await expect(oportunidades.listar(actual, { filter: { lineaNegocioId }, per_page: 1 }))
    .resolves.toMatchObject({ paginacion: { total: 2, tieneSiguiente: true } })
  const historicas = await oportunidades.listar(actual, { filter: { lineaNegocioId: SIN_LINEA_NEGOCIO } })
  expect(historicas.datos).toHaveLength(2)
  expect(historicas.datos.every((registro) => !Object.hasOwn(registro, 'lineaNegocioId'))).toBe(true)
  expect((await oportunidades.listar(actual, { filter: { lineaNegocioId: TODAS_LINEAS_NEGOCIO } })).paginacion.total).toBe(4)
})

it('conserva asignaciones a líneas desactivadas y rechaza nuevas asignaciones', async () => {
  const actual = contexto('clasificacion-historica')
  await lineas.desactivar(actual, lineaNegocioId)
  await expect(prospectos.actualizar(actual, 'demo-prospecto-1', { nombre: 'Histórico', lineaNegocioId }))
    .resolves.toMatchObject({ datos: { lineaNegocioId } })
  await expect(oportunidades.crear(actual, { titulo: 'Nueva', etapaComercial: 'nueva', lineaNegocioId }))
    .rejects.toMatchObject({ api: { estado: 422, erroresCampos: { lineaNegocioId: expect.any(Array) } } })
})

it('rechaza IDs de otras empresas o sucursales y conserva los vínculos anteriores', async () => {
  const actual = contexto('clasificacion-acotada')
  const otraSucursal = { ...actual, sucursalId: 'otra-sucursal' }
  const otraEmpresa = contexto('clasificacion-otra-empresa')
  const { datos } = await prospectos.crear(otraSucursal, { nombre: 'Prospecto ajeno' })
  await expect(solicitudes.actualizar(actual, solicitudComercialId, { prospectoId: datos.id }))
    .rejects.toMatchObject({ api: { estado: 422, erroresCampos: { prospectoId: expect.any(Array) } } })
  await expect(oportunidades.crear(otraSucursal, { titulo: 'Referencia a otra sucursal', etapaComercial: 'nueva', solicitudComercialId }))
    .rejects.toMatchObject({ api: { estado: 422, erroresCampos: { solicitudComercialId: expect.any(Array) } } })
  await expect(oportunidades.crear(otraEmpresa, { titulo: 'Referencia a otra empresa', etapaComercial: 'nueva', prospecto: datos.id }))
    .rejects.toMatchObject({ api: { estado: 422, erroresCampos: { prospecto: expect.any(Array) } } })
  expect((await solicitudes.consultar(actual, solicitudComercialId)).datos.prospectoId).toBeNull()
})
