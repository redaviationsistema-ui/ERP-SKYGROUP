import { describe, expect, it } from 'vitest'
import {
  LineaNegocioActualizacionParcialSchema,
  LineaNegocioCreacionSchema,
} from '@/modulos/crm/contratos/lineas-negocio.contratos'
import {
  PERMISOS_LINEAS_NEGOCIO,
  RECURSO_LINEAS_NEGOCIO,
} from '@/modulos/crm/configuraciones/lineas-negocio.configuracion'
import { servicioLineasNegocio } from '@/modulos/crm/servicios/lineas-negocio.servicio'
import { lineasNegocioDemostracionAdaptador as adaptador } from '@/desarrollo/crm/lineas-negocio.adaptador'
import { evaluarPermisos } from '@/compartido/utilidades/evaluarPermisos'

const crearContexto = (empresaId, sucursalId = `${empresaId}-central`) => ({ empresaId, sucursalId, zonaHoraria: 'America/Mexico_City' })

describe('catálogo CRM de líneas de negocio', () => {
  it('valida creación y cambios parciales con contratos estrictos', () => {
    expect(LineaNegocioCreacionSchema.safeParse({ codigo: 'AV-1', nombre: 'Aviación', grupo: 'Servicios', orden: 1 }).success).toBe(true)
    expect(LineaNegocioCreacionSchema.safeParse({ codigo: '', nombre: 'Aviación', grupo: 'Servicios', orden: 1 }).success).toBe(false)
    expect(LineaNegocioCreacionSchema.safeParse({ codigo: 'AV-1', nombre: 'Aviación', grupo: 'Servicios', orden: 1, empresaId: 'otra' }).success).toBe(false)
    expect(LineaNegocioActualizacionParcialSchema.safeParse({ nombre: 'Actualizado' }).success).toBe(true)
    expect(LineaNegocioActualizacionParcialSchema.safeParse({}).success).toBe(false)
  })

  it('declara permisos independientes y no habilita operaciones productivas sin endpoint', async () => {
    expect(new Set(Object.values(PERMISOS_LINEAS_NEGOCIO)).size).toBe(4)
    expect(RECURSO_LINEAS_NEGOCIO.endpoint).toBeNull()
    expect(servicioLineasNegocio.disponible).toBe(false)
    await expect(servicioLineasNegocio.listar()).rejects.toMatchObject({ name: 'ErrorServicioCrmNoDisponible' })
    await expect(servicioLineasNegocio.crear({})).rejects.toMatchObject({ name: 'ErrorServicioCrmNoDisponible' })
  })

  it('no permite sustituir un permiso de operación por otro ni saltar el contexto empresarial', () => {
    const contexto = crearContexto('empresa-permisos', 'sucursal-permisos')
    const base = { estaAutenticado: true, estado: 'autenticada', roles: [], contextoEmpresarial: contexto }
    for (const permiso of Object.values(PERMISOS_LINEAS_NEGOCIO)) {
      const requisitos = { permiso, alcanceEmpresarial: 'empresa', requiereContextoEmpresarial: true }
      expect(evaluarPermisos(requisitos, { ...base, permisos: [permiso] }).autorizado).toBe(true)
      const permisoDistinto = Object.values(PERMISOS_LINEAS_NEGOCIO).find((otro) => otro !== permiso)
      expect(evaluarPermisos(requisitos, { ...base, permisos: [permisoDistinto] }).autorizado).toBe(false)
      expect(evaluarPermisos(requisitos, { ...base, permisos: [permiso], contextoEmpresarial: null }).autorizado).toBe(false)
    }
  })

  it('filtra, busca, ordena y pagina dentro de la empresa activa', async () => {
    const contexto = crearContexto(`unit-ln-${crypto.randomUUID()}`)
    const resultado = await adaptador.listar(contexto, { search: 'helicópteros', sort: 'nombre', page: 1, per_page: 1 })
    expect(resultado.datos).toHaveLength(1)
    expect(resultado.datos[0].nombre).toBe('Renta de helicópteros')
    expect(resultado.paginacion.total).toBe(2)
    const filtrado = await adaptador.listar(contexto, { filter: { grupo: 'Servicios de lujo' }, per_page: 50 })
    expect(filtrado.datos).toHaveLength(3)
    expect(filtrado.datos.every((registro) => registro.grupo === 'Servicios de lujo')).toBe(true)
    const otroContexto = crearContexto(`${contexto.empresaId}-otra`)
    expect((await adaptador.listar(otroContexto, { search: 'helicópteros' })).paginacion.total).toBe(2)
  })

  it('crea, edita y desactiva sin borrar el registro histórico', async () => {
    const contexto = crearContexto(`unit-crud-ln-${crypto.randomUUID()}`)
    const creado = await adaptador.crear(contexto, { codigo: 'TEST-01', nombre: 'Servicio de prueba', grupo: 'Pruebas', orden: 900, activo: true })
    const idOriginal = creado.datos.id
    await adaptador.actualizar(contexto, idOriginal, { nombre: 'Servicio actualizado' })
    const editado = (await adaptador.consultar(contexto, idOriginal)).datos
    expect(editado.id).toBe(idOriginal)
    expect(editado.nombre).toBe('Servicio actualizado')
    const desactivado = await adaptador.desactivar(contexto, idOriginal)
    expect(desactivado.datos.activo).toBe(false)
    expect((await adaptador.consultar(contexto, idOriginal)).datos.id).toBe(idOriginal)
    expect((await adaptador.listar(contexto, { filter: { activo: true }, per_page: 100 })).datos)
      .not.toContainEqual(expect.objectContaining({ id: idOriginal }))
  })
})
