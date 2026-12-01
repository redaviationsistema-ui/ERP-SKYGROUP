import { describe, expect, it } from 'vitest'
import {
  SolicitudComercialActualizacionParcialSchema,
  SolicitudComercialCreacionSchema,
} from '@/modulos/crm/contratos/solicitudes-comerciales.contratos'
import { PERMISOS_SOLICITUDES_COMERCIALES, RECURSO_SOLICITUDES_COMERCIALES } from '@/modulos/crm/configuraciones/solicitudes-comerciales.configuracion'
import { servicioSolicitudesComerciales } from '@/modulos/crm/servicios/solicitudes-comerciales.servicio'
import { solicitudesComercialesDemostracionAdaptador as adaptador } from '@/desarrollo/crm/solicitudes-comerciales.adaptador'
import { lineasNegocioDemostracionAdaptador } from '@/desarrollo/crm/lineas-negocio.adaptador'
import { evaluarPermisos } from '@/compartido/utilidades/evaluarPermisos'

const contexto = (empresaId) => ({ empresaId, sucursalId: `${empresaId}-sucursal`, zonaHoraria: 'America/Mexico_City' })
const solicitud = (lineaNegocioId) => ({
  lineaNegocioId, interesado: { nombre: 'Persona Prueba', empresa: '', correo: '', telefono: '' },
  canal: 'web', fuenteOrigen: '', fechaRecepcion: '2026-11-30', asunto: 'Solicitud de prueba', descripcion: '',
  estadoAtencion: 'recibida', prioridad: 'normal', clienteId: '', prospectoId: '', oportunidadId: '', ejecutivoId: '', observaciones: '',
})

describe('solicitudes comerciales CRM', () => {
  it('valida solicitud, canal, clasificación, prioridad y cambios parciales', () => {
    expect(SolicitudComercialCreacionSchema.safeParse(solicitud('demo-linea-negocio-1')).success).toBe(true)
    expect(SolicitudComercialCreacionSchema.safeParse({ ...solicitud('demo-linea-negocio-1'), canal: 'instagram' }).success).toBe(false)
    expect(SolicitudComercialCreacionSchema.safeParse({ ...solicitud('demo-linea-negocio-1'), folio: 'manual' }).success).toBe(false)
    expect(SolicitudComercialActualizacionParcialSchema.safeParse({ asunto: 'Nuevo asunto' }).success).toBe(true)
    expect(SolicitudComercialActualizacionParcialSchema.safeParse({}).success).toBe(false)
  })

  it('declara permisos independientes y mantiene el servicio productivo cerrado sin endpoint', async () => {
    expect(Object.values(PERMISOS_SOLICITUDES_COMERCIALES)).toEqual([
      'crm.solicitudes-comerciales.consultar', 'crm.solicitudes-comerciales.crear', 'crm.solicitudes-comerciales.editar',
    ])
    expect(RECURSO_SOLICITUDES_COMERCIALES.endpoint).toBeNull()
    expect(servicioSolicitudesComerciales.disponible).toBe(false)
    await expect(servicioSolicitudesComerciales.listar()).rejects.toMatchObject({ name: 'ErrorServicioCrmNoDisponible' })
    const requisitos = { permiso: PERMISOS_SOLICITUDES_COMERCIALES.crear, alcanceEmpresarial: 'empresa', requiereContextoEmpresarial: true }
    expect(evaluarPermisos(requisitos, { estaAutenticado: true, estado: 'autenticada', permisos: [PERMISOS_SOLICITUDES_COMERCIALES.consultar], roles: [], contextoEmpresarial: contexto('empresa') }).autorizado).toBe(false)
  })

  it('filtra por canal web, línea y texto; pagina y separa los datos por empresa', async () => {
    const empresa = `unit-solicitudes-${crypto.randomUUID()}`
    const resultado = await adaptador.listar(contexto(empresa), { filter: { canal: 'web' }, per_page: 10 })
    expect(resultado.datos).toHaveLength(1)
    expect(resultado.datos[0].canal).toBe('web')
    const busqueda = await adaptador.listar(contexto(empresa), { search: 'helicóptero' })
    expect(busqueda.datos).toHaveLength(1)
    expect(busqueda.datos[0].canal).toBe('whatsapp')
    const paginaOrdenada = await adaptador.listar(contexto(empresa), { sort: '-folio', page: 2, per_page: 2 })
    expect(paginaOrdenada.paginacion).toMatchObject({ paginaActual: 2, porPagina: 2, total: 5, ultimaPagina: 3 })
    expect(paginaOrdenada.datos).toHaveLength(2)
    expect((await adaptador.listar(contexto(`${empresa}-otra`), { filter: { canal: 'web' } })).paginacion.total).toBe(1)
  })

  it('crea con línea activa, edita y conserva el contexto y los datos originales', async () => {
    const empresa = `unit-solicitud-crud-${crypto.randomUUID()}`
    const creado = await adaptador.crear(contexto(empresa), solicitud('demo-linea-negocio-1'))
    const id = creado.datos.id
    expect(creado.datos.folio).toMatch(/^SOL-/)
    expect(creado.datos.empresaId).toBe(empresa)
    expect(creado.datos.lineaNegocioId).toBe('demo-linea-negocio-1')
    await adaptador.actualizar(contexto(empresa), id, { asunto: 'Solicitud editada' })
    const consultado = (await adaptador.consultar(contexto(empresa), id)).datos
    expect(consultado.asunto).toBe('Solicitud editada')
    expect(consultado.datosOriginales).toBeNull()
    await expect(adaptador.crear(contexto(empresa), solicitud('linea-inexistente'))).rejects.toMatchObject({ api: { estado: 404 } })
    await expect(adaptador.consultar(contexto(`${empresa}-otra`), id)).rejects.toMatchObject({ api: { estado: 404 } })
    const lineaInactiva = 'demo-linea-negocio-2'
    await lineasNegocioDemostracionAdaptador.desactivar(contexto(empresa), lineaInactiva)
    await expect(adaptador.crear(contexto(empresa), solicitud(lineaInactiva))).rejects.toMatchObject({ api: { estado: 422 } })
  })
})
