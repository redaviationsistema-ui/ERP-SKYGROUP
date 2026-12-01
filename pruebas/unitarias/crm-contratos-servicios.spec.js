// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'
import { setActivePinia } from 'pinia'
import { clienteApi } from '@/servicios/api/cliente'
import { normalizarErrorApi } from '@/servicios/api/errores'
import { montarComponente } from '../utilidades/montarComponente'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { establecerSesionSolicitud, invalidarSesionSolicitud } from '@/servicios/api/gestor-solicitudes'
import { fixturesCrm } from '@/desarrollo/crm/fixtures.crm'
import {
  CategoriaComercialSchema,
  FechaCalendarioCrmSchema,
  IdentificadorCrmSchema,
  ImporteMonetarioCrmSchema,
  InstanteCrmSchema,
  ReferenciaEntidadCrmSchema,
} from '@/modulos/crm/contratos/crm.contratos'
import {
  ClienteCreacionSchema,
  ClienteLecturaSchema,
  ClienteActualizacionParcialSchema,
  crearContratoCliente,
} from '@/modulos/crm/contratos/clientes.contratos'
import { EmpresaCreacionSchema, EmpresaLecturaSchema } from '@/modulos/crm/contratos/empresas.contratos'
import { ContactoCreacionSchema } from '@/modulos/crm/contratos/contactos.contratos'
import { ProspectoCreacionSchema, ProspectoLecturaSchema } from '@/modulos/crm/contratos/prospectos.contratos'
import { OportunidadCreacionSchema, OportunidadLecturaSchema } from '@/modulos/crm/contratos/oportunidades.contratos'
import {
  crearServicioCrm,
  ErrorServicioCrmNoDisponible,
} from '@/modulos/crm/servicios/crearServicioCrm'
import { RECURSOS_CRM } from '@/modulos/crm/configuraciones/recursos-crm.configuracion'
import { useEmpresas } from '@/modulos/crm/composables/useEmpresas'
import { useClientes } from '@/modulos/crm/composables/useClientes'
import { useContactos } from '@/modulos/crm/composables/useContactos'
import { useProspectos } from '@/modulos/crm/composables/useProspectos'
import { useOportunidades } from '@/modulos/crm/composables/useOportunidades'

afterEach(() => {
  vi.restoreAllMocks()
  setActivePinia(undefined)
  invalidarSesionSolicitud()
})

describe('contratos CRM', () => {
  it('acepta identificadores flexibles y referencias simples o enriquecidas, y rechaza valores inválidos', () => {
    expect(IdentificadorCrmSchema.safeParse('cuenta-α.2').success).toBe(true)
    expect(IdentificadorCrmSchema.safeParse(0).success).toBe(true)
    expect(IdentificadorCrmSchema.safeParse(-1).success).toBe(false)
    expect(IdentificadorCrmSchema.safeParse('').success).toBe(false)
    expect(ReferenciaEntidadCrmSchema.safeParse({ id: 'cuenta-1', nombre: 'Cuenta' }).success).toBe(true)
    expect(CategoriaComercialSchema.safeParse('categoria-configurable').success).toBe(true)
  })

  it('distingue campos ausentes, nulos e inválidos sin exigir datos opcionales', () => {
    expect(EmpresaCreacionSchema.safeParse({ razonSocial: 'Empresa de prueba' }).success).toBe(true)
    expect(EmpresaCreacionSchema.safeParse({ razonSocial: 'Empresa', correoElectronico: null }).success).toBe(true)
    expect(EmpresaCreacionSchema.safeParse({ razonSocial: 'Empresa', correoElectronico: 'correo-invalido' }).success).toBe(false)
    expect(EmpresaLecturaSchema.safeParse({ id: 'empresa-1', razonSocial: 'Empresa' }).success).toBe(true)
    expect(EmpresaLecturaSchema.safeParse({ razonSocial: 'Empresa' }).success).toBe(false)
  })

  it('admite clientes individuales y corporativos con política de tipos configurable', () => {
    expect(ClienteCreacionSchema.safeParse({ tipoCliente: 'individual', nombre: 'Persona' }).success).toBe(true)
    expect(ClienteCreacionSchema.safeParse({ tipoCliente: 'corporativo', razonSocial: 'Sociedad' }).success).toBe(true)
    expect(ClienteCreacionSchema.safeParse({ tipoCliente: 'individual', razonSocial: 'Sociedad' }).success).toBe(false)
    expect(crearContratoCliente({ permitirIndividual: false }).creacion.safeParse({ tipoCliente: 'individual', nombre: 'Persona' }).success).toBe(false)
    expect(ClienteLecturaSchema.safeParse({ id: 'cliente-1', tipoCliente: 'corporativo', razonSocial: 'Sociedad' }).success).toBe(true)
    expect(ClienteActualizacionParcialSchema.safeParse({}).success).toBe(false)
    expect(ClienteActualizacionParcialSchema.safeParse({ observaciones: null }).success).toBe(true)
  })

  it('admite contactos relacionados, prospectos y oportunidades sin fijar catálogos de negocio', () => {
    expect(ContactoCreacionSchema.safeParse({ nombre: 'Persona', empresa: 'empresa-1', cliente: 'cliente-1' }).success).toBe(true)
    expect(ProspectoCreacionSchema.safeParse({ nombre: 'Prospecto', categoriaInteres: 'categoria-configurable' }).success).toBe(true)
    expect(ProspectoLecturaSchema.safeParse(fixturesCrm.prospecto).success).toBe(true)
    expect(OportunidadCreacionSchema.safeParse({ titulo: 'Oportunidad', etapaComercial: 'etapa-configurable' }).success).toBe(true)
    expect(OportunidadCreacionSchema.safeParse({ titulo: 'Oportunidad', etapaComercial: 'etapa', probabilidad: 101 }).success).toBe(false)
    expect(OportunidadLecturaSchema.safeParse(fixturesCrm.oportunidad).success).toBe(true)
  })

  it('preserva precisión monetaria y separa fecha calendario de instante con zona', () => {
    expect(ImporteMonetarioCrmSchema.safeParse({ valor: '125000.000001', moneda: 'USD' }).success).toBe(true)
    expect(ImporteMonetarioCrmSchema.safeParse({ valor: 125000.1, moneda: 'USD' }).success).toBe(false)
    expect(ImporteMonetarioCrmSchema.safeParse({ valor: '10', moneda: 'US' }).success).toBe(false)
    expect(FechaCalendarioCrmSchema.safeParse('2026-12-31').success).toBe(true)
    expect(FechaCalendarioCrmSchema.safeParse('31/12/2026').success).toBe(false)
    expect(InstanteCrmSchema.safeParse('2026-11-28T18:00:00-06:00').success).toBe(true)
    expect(InstanteCrmSchema.safeParse('2026-11-28T18:00:00').success).toBe(false)
  })
})

describe('servicios y composables CRM', () => {
  it('valida las operaciones de cada recurso y mantiene inactivo su transporte HTTP', async () => {
    const solicitud = vi.spyOn(clienteApi, 'request')
    const permisosEspecializados = {
      'lineas-negocio': {
        lectura: 'crm.lineas-negocio.consultar', crear: 'crm.lineas-negocio.crear', actualizarParcial: 'crm.lineas-negocio.editar',
      },
      'solicitudes-comerciales': {
        lectura: 'crm.solicitudes-comerciales.consultar', crear: 'crm.solicitudes-comerciales.crear', actualizarParcial: 'crm.solicitudes-comerciales.editar',
      },
    }
    for (const definicion of Object.values(RECURSOS_CRM)) {
      const permisos = permisosEspecializados[definicion.id]
      const operaciones = permisos ? ['listar', 'consultar', 'crear', 'actualizarParcial'] : ['listar', 'consultar']
      expect(definicion.endpoint).toBeNull()
      expect(definicion.operaciones).toEqual(operaciones)
      expect(definicion.requisitosLectura).toMatchObject({
        permiso: permisos?.lectura ?? 'crm.consultar', alcanceEmpresarial: 'empresa',
      })
      for (const operacion of operaciones.slice(2)) {
        expect(definicion.requisitosPorOperacion[operacion]).toEqual({
          permiso: permisos[operacion], alcanceEmpresarial: 'empresa', requiereContextoEmpresarial: true,
        })
        expect(definicion.esquemas[operacion]?.safeParse).toBeTypeOf('function')
      }
      const servicio = crearServicioCrm(definicion)
      expect(servicio.disponible).toBe(false)
      for (const operacion of operaciones) await expect(servicio[operacion]()).rejects.toBeInstanceOf(ErrorServicioCrmNoDisponible)
    }
    expect(solicitud).not.toHaveBeenCalled()
  })

  it('rechaza escrituras sin requisitos explícitos y no acepta crm.consultar como permiso de escritura', () => {
    const base = RECURSOS_CRM.clientes
    const configuracion = (requisitosPorOperacion) => ({
      ...base,
      operaciones: ['crear'],
      requisitosPorOperacion,
    })
    expect(() => crearServicioCrm(configuracion({}))).toThrow(/autorización explícita/)
    expect(() => crearServicioCrm(configuracion({ crear: { permiso: 'crm.consultar', alcanceEmpresarial: 'empresa' } })))
      .toThrow(/no autoriza operaciones de escritura/)
    expect(() => crearServicioCrm(configuracion({ crear: {
      permisos: ['crm.consultar', 'crm.prueba.crear'], modo: 'cualquiera', alcanceEmpresarial: 'empresa',
    } }))).toThrow(/no autoriza operaciones de escritura/)
  })

  it('bloquea una mutación explícita sin sesión/permisos antes de invocar Axios', async () => {
    const solicitud = vi.spyOn(clienteApi, 'request')
    const servicio = crearServicioCrm({
      ...RECURSOS_CRM.clientes,
      endpoint: 'ruta-configurada-solo-para-prueba',
      operaciones: ['crear'],
      requisitosPorOperacion: { crear: { permiso: 'crm.prueba.crear', alcanceEmpresarial: 'empresa' } },
    })
    await expect(servicio.crear({ tipoCliente: 'individual', nombre: 'Persona' })).rejects.toMatchObject({
      name: 'ErrorAutorizacionCrm',
      api: { estado: 403 },
    })
    expect(solicitud).not.toHaveBeenCalled()
  })

  it('valida cada mutación autorizada y valida la respuesta antes de considerarla exitosa', async () => {
    const pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    const sesion = useAlmacenSesion(pinia)
    sesion.$patch({
      usuario: { id: 'usuario-prueba', permisos: ['crm.prueba.crear'], roles: [] },
      sesion: { autenticada: true, contextoEmpresarial: { empresaId: 'empresa-prueba' } },
      estado: 'autenticada',
    })
    establecerSesionSolicitud('usuario-prueba')
    sesion.confirmarContextoEmpresarial({
      contexto: { empresaId: 'empresa-prueba' }, permisos: ['crm.prueba.crear'], roles: [],
    })
    const solicitud = vi.spyOn(clienteApi, 'request').mockResolvedValue({
      status: 201,
      headers: {},
      data: { id: 'cliente-nuevo', tipoCliente: 'corporativo', razonSocial: 'Sociedad de prueba' },
    })
    const servicio = crearServicioCrm({
      ...RECURSOS_CRM.clientes,
      endpoint: 'ruta-configurada-solo-para-prueba',
      operaciones: ['crear'],
      requisitosPorOperacion: { crear: { permiso: 'crm.prueba.crear', alcanceEmpresarial: 'empresa' } },
    })
    await expect(servicio.crear({ tipoCliente: 'corporativo', razonSocial: 'Sociedad', campoNoPermitido: true }))
      .rejects.toMatchObject({ name: 'ErrorContratoCrm', api: { estado: 422 } })
    expect(solicitud).not.toHaveBeenCalled()

    const resultado = await servicio.crear({ tipoCliente: 'corporativo', razonSocial: 'Sociedad de prueba' })
    expect(resultado.datos).toEqual({ id: 'cliente-nuevo', tipoCliente: 'corporativo', razonSocial: 'Sociedad de prueba' })
    expect(solicitud).toHaveBeenCalledWith(expect.objectContaining({ method: 'post', data: { tipoCliente: 'corporativo', razonSocial: 'Sociedad de prueba' } }))
    solicitud.mockResolvedValue({ status: 204, headers: {}, data: null })
    await expect(servicio.crear({ tipoCliente: 'corporativo', razonSocial: 'Sociedad de prueba' }))
      .rejects.toMatchObject({ name: 'ErrorContratoCrm', operacion: 'crear' })
  })

  it('normaliza colección paginada y aplica el serializador configurado bajo permiso CRM de lectura', async () => {
    const pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    const sesion = useAlmacenSesion(pinia)
    sesion.$patch({
      usuario: { id: 'usuario-prueba', permisos: ['crm.consultar'], roles: [] },
      sesion: { autenticada: true, contextoEmpresarial: { empresaId: 'empresa-prueba' } },
      estado: 'autenticada',
    })
    establecerSesionSolicitud('usuario-prueba')
    expect(sesion.confirmarContextoEmpresarial({
      contexto: { empresaId: 'empresa-prueba' }, permisos: ['crm.consultar'], roles: [],
    })).toBe(true)

    const solicitud = vi.spyOn(clienteApi, 'request').mockResolvedValue({
      status: 200,
      headers: {},
      data: {
        data: [fixturesCrm.empresa],
        links: { next: null, prev: null },
        meta: { current_page: 1, per_page: 25, total: 1, last_page: 1 },
      },
    })
    const servicio = crearServicioCrm({
      ...RECURSOS_CRM.empresas,
      endpoint: 'ruta-configurada-solo-para-prueba',
      serializarFiltros: (filtros) => ({ texto: filtros.busqueda, pagina: filtros.pagina }),
    })
    const resultado = await servicio.listar({ busqueda: 'cuenta', pagina: 1 })
    expect(resultado.datos).toEqual([fixturesCrm.empresa])
    expect(resultado.paginacion).toMatchObject({ tipo: 'completa', total: 1, ultimaPagina: 1 })
    expect(solicitud).toHaveBeenCalledWith(expect.objectContaining({
      url: 'ruta-configurada-solo-para-prueba',
      method: 'get',
      params: { texto: 'cuenta', pagina: 1 },
    }))
  })

  it('valida y aplica un adaptador explícito de paginación', async () => {
    const config = {
      ...RECURSOS_CRM.empresas,
      endpoint: 'ruta-configurada-solo-para-prueba',
      paginacion: {
        modo: 'adaptador',
        adaptador: () => ({ tipo: 'completa', paginaActual: 2, porPagina: 10, total: 11, ultimaPagina: 2, tieneAnterior: true, tieneSiguiente: false }),
      },
    }
    expect(() => crearServicioCrm({ ...config, paginacion: { modo: 'adaptador', adaptador: null } }))
      .toThrow(/modo adaptador requiere/)
    const servicio = crearServicioCrm(config)
    const solicitud = vi.spyOn(clienteApi, 'request').mockResolvedValue({
      status: 200, headers: {}, data: { data: [fixturesCrm.empresa] },
    })
    const pinia = crearPiniaPrueba()
    setActivePinia(pinia)
    const sesion = useAlmacenSesion(pinia)
    sesion.$patch({
      usuario: { id: 'usuario-prueba', permisos: ['crm.consultar'], roles: [] },
      sesion: { autenticada: true, contextoEmpresarial: { empresaId: 'empresa-prueba' } },
      estado: 'autenticada',
    })
    establecerSesionSolicitud('usuario-prueba')
    sesion.confirmarContextoEmpresarial({ contexto: { empresaId: 'empresa-prueba' }, permisos: ['crm.consultar'], roles: [] })

    const resultado = await servicio.listar({})
    expect(resultado.paginacion).toMatchObject({ tipo: 'completa', paginaActual: 2, total: 11, tieneAnterior: true })
    expect(solicitud).toHaveBeenCalledTimes(1)
  })

  it('normaliza errores 422 de Laravel mediante el contrato API común', () => {
    const error = normalizarErrorApi({
      isAxiosError: true,
      config: { method: 'post' },
      response: { status: 422, data: { message: 'Validación', errors: { correo: ['Inválido'] } }, headers: {} },
    })
    expect(error).toMatchObject({
      tipo: 'validacion', estado: 422, claveMensaje: 'errores.api.validacion',
      erroresCampos: { correo: ['Inválido'] },
    })
  })

  it('expone consulta, búsqueda y filtros reutilizables sin cargar datos automáticamente', async () => {
    const solicitud = vi.spyOn(clienteApi, 'request')
    let recursos
    const consumidor = defineComponent({ setup() {
      recursos = [useEmpresas(), useClientes(), useContactos(), useProspectos(), useOportunidades()]
      return () => null
    } })
    await montarComponente(consumidor)
    expect(solicitud).not.toHaveBeenCalled()
    for (const recurso of recursos) {
      expect(recurso.busqueda).toBeDefined()
      expect(recurso.filtros).toBeDefined()
      expect(recurso.ordenamiento).toBeDefined()
      expect(recurso.paginacion).toBeDefined()
    }
  })

  it('expone los modos de registro, formulario y recurso sobre el mismo motor compartido', async () => {
    let recursos
    const consumidor = defineComponent({ setup() {
      recursos = [
        useEmpresas({ modo: 'registro' }),
        useClientes({ modo: 'formulario' }),
        useContactos({ modo: 'recurso' }),
      ]
      return () => null
    } })
    await montarComponente(consumidor)
    expect(typeof recursos[0].consultar).toBe('function')
    expect(typeof recursos[1].guardar).toBe('function')
    expect(recursos[2].coleccion).toBeDefined()
    expect(recursos[2].mutaciones).toBeDefined()
  })
})
