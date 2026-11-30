// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import enrutador from '@/rutas'
import { ClienteCreacionSchema, ClienteActualizacionParcialSchema, ClienteFormularioCreacionSchema } from '@/modulos/crm/contratos/clientes.contratos'
import { ContactoCreacionSchema, ContactoActualizacionParcialSchema, ContactoFormularioCreacionSchema } from '@/modulos/crm/contratos/contactos.contratos'
import { clientesDemostracionAdaptador, contactosDemostracionAdaptador } from '@/desarrollo/crm/clientes-contactos.adaptador'
import { empresasDemostracionAdaptador } from '@/desarrollo/crm/empresas.adaptador'
import { servicioClientes } from '@/modulos/crm/servicios/clientes.servicio'
import { servicioContactos } from '@/modulos/crm/servicios/contactos.servicio'

describe('CRUD de clientes y contactos CRM', () => {
  it('registra las ocho rutas independientes, diferidas y con rutas estáticas antes del identificador', () => {
    const rutas = [
      ['/crm/clientes', 'crm-clientes'], ['/crm/clientes/nuevo', 'crm-cliente-crear'],
      ['/crm/clientes/cliente-demo/editar', 'crm-cliente-editar'], ['/crm/clientes/cliente-demo', 'crm-cliente-detalle'],
      ['/crm/contactos', 'crm-contactos'], ['/crm/contactos/nuevo', 'crm-contacto-crear'],
      ['/crm/contactos/contacto-demo/editar', 'crm-contacto-editar'], ['/crm/contactos/contacto-demo', 'crm-contacto-detalle'],
    ]
    for (const [path, name] of rutas) {
      const resuelta = enrutador.resolve(path)
      expect(resuelta.name).toBe(name)
      const definida = resuelta.matched.at(-1)
      expect(typeof definida.components.default).toBe('function')
      if (name.endsWith('-crear') || name.endsWith('-editar')) expect(definida.beforeEnter).toBeTypeOf('function')
    }
    expect(enrutador.resolve('/crm/clientes/nuevo').params).toEqual({})
    expect(enrutador.resolve('/crm/contactos/nuevo').params).toEqual({})
  })

  it('valida clientes individuales y corporativos, admite opcionales vacíos y no acepta identificadores en actualizaciones parciales', () => {
    expect(ClienteCreacionSchema.safeParse({ tipoCliente: 'individual', nombre: 'Alex' }).success).toBe(true)
    expect(ClienteCreacionSchema.safeParse({ tipoCliente: 'corporativo', razonSocial: 'Cuenta Modelo' }).success).toBe(true)
    expect(ClienteCreacionSchema.safeParse({ tipoCliente: 'individual', razonSocial: 'Cuenta sin nombre personal' }).success).toBe(false)
    expect(ClienteFormularioCreacionSchema.parse({ tipoCliente: 'individual', nombre: 'Alex', empresaComercial: '', datosContacto: { correoElectronico: '', telefono: '' } }))
      .toMatchObject({ empresaComercial: null, datosContacto: { correoElectronico: null, telefono: null } })
    expect(ClienteActualizacionParcialSchema.safeParse({ id: 'no-permitido' }).success).toBe(false)
  })

  it('valida contactos y conserva opcionales sin exigir una relación ni unicidad de contacto principal', () => {
    expect(ContactoCreacionSchema.safeParse({ nombre: 'Patricia' }).success).toBe(true)
    expect(ContactoFormularioCreacionSchema.parse({ nombre: 'Patricia', empresa: '', cliente: '', correoElectronico: '' }))
      .toMatchObject({ empresa: null, cliente: null, correoElectronico: null })
    expect(ContactoCreacionSchema.safeParse({ nombre: '' }).success).toBe(false)
    expect(ContactoActualizacionParcialSchema.safeParse({ id: 'no-permitido' }).success).toBe(false)
  })

  it('aísla las relaciones por contexto y soporta búsqueda, filtros, paginación, alta y edición', async () => {
    const contexto = 'crm-clientes-contactos-contexto-prueba'
    await empresasDemostracionAdaptador.listar(contexto)
    const pagina = await clientesDemostracionAdaptador.listar(contexto, { search: 'Valle', page: 1, per_page: 1 })
    expect(pagina.datos).toHaveLength(1)
    expect(pagina.paginacion.total).toBe(1)
    const cliente = await clientesDemostracionAdaptador.crear(contexto, { tipoCliente: 'corporativo', razonSocial: 'Cuenta de prueba local', empresaComercial: 'demo-empresa-1' })
    expect(cliente.datos.id).toBe('demo-cliente-4')
    const contacto = await contactosDemostracionAdaptador.crear(contexto, { nombre: 'Contacto de prueba', empresa: 'demo-empresa-1', cliente: cliente.datos.id, contactoPrincipal: true })
    expect(contacto.datos).toMatchObject({ empresa: 'demo-empresa-1', cliente: 'demo-cliente-4', contactoPrincipal: true })
    await clientesDemostracionAdaptador.actualizar(contexto, cliente.datos.id, { tipoCliente: 'corporativo', razonSocial: 'Cuenta local editada', empresaComercial: 'demo-empresa-1' })
    await expect(clientesDemostracionAdaptador.consultar(contexto, cliente.datos.id)).resolves.toMatchObject({ datos: { razonSocial: 'Cuenta local editada' } })
    const otroContexto = 'crm-clientes-contactos-otro-contexto'
    await empresasDemostracionAdaptador.listar(otroContexto)
    await clientesDemostracionAdaptador.crear(otroContexto, { tipoCliente: 'individual', nombre: 'Cuenta aislada inicial' })
    const clienteAjeno = await clientesDemostracionAdaptador.crear(otroContexto, { tipoCliente: 'individual', nombre: 'Cuenta aislada adicional' })
    await expect(contactosDemostracionAdaptador.crear(contexto, { nombre: 'Relación ajena', cliente: clienteAjeno.datos.id }))
      .rejects.toMatchObject({ api: { estado: 422 } })
  })

  it('conserva endpoints productivos sin configurar y servicios no disponibles', () => {
    expect(servicioClientes.disponible).toBe(false)
    expect(servicioContactos.disponible).toBe(false)
  })
})
