// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import enrutador from '@/rutas'
import { empresasDemostracionAdaptador } from '@/desarrollo/crm/empresas.adaptador'
import { EmpresaCreacionSchema, EmpresaActualizacionParcialSchema, EmpresaFormularioCreacionSchema, EmpresaFormularioActualizacionSchema } from '@/modulos/crm/contratos/empresas.contratos'

describe('CRUD CRM de empresas', () => {
  it('resuelve las cuatro rutas CRM de forma independiente y con creación estática', () => {
    expect(enrutador.resolve('/crm/empresas').name).toBe('crm-empresas')
    expect(enrutador.resolve('/crm/empresas/nueva').name).toBe('crm-empresa-crear')
    expect(enrutador.resolve('/crm/empresas/demo-empresa-1').name).toBe('crm-empresa-detalle')
    expect(enrutador.resolve('/crm/empresas/demo-empresa-1/editar').name).toBe('crm-empresa-editar')
    expect(enrutador.resolve('/crm/empresas/nueva').params).toEqual({})
  })

  it('valida los campos conforme al contrato y normaliza valores opcionales vacíos', () => {
    expect(EmpresaCreacionSchema.safeParse({ razonSocial: '   ' }).success).toBe(false)
    const datos = EmpresaFormularioCreacionSchema.parse({ razonSocial: ' Cuenta Demo ', correoElectronico: '', direccion: { linea1: '' } })
    expect(datos).toMatchObject({ razonSocial: 'Cuenta Demo', correoElectronico: null, direccion: { linea1: null } })
    expect(EmpresaFormularioActualizacionSchema.safeParse({ razonSocial: 'Cuenta', identificacionFiscal: '', pais: '', direccion: { linea1: '', linea2: '', localidad: '', region: '', codigoPostal: '', pais: '' }, telefono: '', correoElectronico: '', sitioWeb: '', sectorEmpresarial: '', estado: '', responsableComercial: '', observaciones: '' }).success).toBe(true)
    expect(EmpresaActualizacionParcialSchema.safeParse({ id: 'no-permitido' }).success).toBe(false)
  })

  it('mantiene registros temporales separados por contexto y admite filtro, paginación, alta y edición', async () => {
    const primero = await empresasDemostracionAdaptador.listar('contexto-prueba-a', { search: 'Horizonte', page: 1, per_page: 1 })
    expect(primero.datos).toHaveLength(1)
    expect(primero.paginacion.total).toBe(1)
    const paginaDos = await empresasDemostracionAdaptador.listar('contexto-prueba-a', { page: 2, per_page: 2 })
    expect(paginaDos.datos).toHaveLength(1)
    await expect(empresasDemostracionAdaptador.crear('contexto-prueba-a', { razonSocial: '' })).rejects.toMatchObject({ name: 'ZodError' })
    const creado = await empresasDemostracionAdaptador.crear('contexto-prueba-a', { razonSocial: 'Cuenta creada para prueba' })
    expect(creado.datos.id).toBe('demo-empresa-4')
    await empresasDemostracionAdaptador.actualizar('contexto-prueba-a', creado.datos.id, { razonSocial: 'Cuenta actualizada para prueba' })
    await expect(empresasDemostracionAdaptador.consultar('contexto-prueba-a', creado.datos.id)).resolves.toMatchObject({ datos: { razonSocial: 'Cuenta actualizada para prueba' } })
    await expect(empresasDemostracionAdaptador.consultar('contexto-prueba-b', creado.datos.id)).rejects.toMatchObject({ api: { estado: 404 } })
  })
})
