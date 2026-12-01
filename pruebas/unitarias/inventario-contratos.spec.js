// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { effectScope } from 'vue'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { evaluarPermisos } from '@/compartido/utilidades/evaluarPermisos'
import { establecerSesionSolicitud, invalidarSesionSolicitud } from '@/servicios/api/gestor-solicitudes'
import { RECURSOS_INVENTARIO } from '@/modulos/inventario/configuraciones/recursos-inventario.configuracion'
import { useRecursoInventario } from '@/modulos/inventario/composables/useRecursoInventario'
import { crearServicioInventario } from '@/modulos/inventario/servicios/inventario.servicio'
import { normalizarColeccionInventarioHeredado, normalizarRegistroInventarioHeredado } from '@/modulos/inventario/utilidades/normalizarInventarioHeredado'

const crearHttp = vi.hoisted(() => vi.fn())
vi.mock('@/servicios/recursos', async (importar) => ({
  ...await importar(),
  crearServicioRecurso: crearHttp,
}))

const contexto = { empresaId: 'empresa-prueba', sucursalId: 'sucursal-prueba' }
const permisos = ['inventario.consultar', 'inventario.partes.consultar']
const pendienteDeServicio = 'inventario.servicioNoDisponible'

describe('Contratos internos y normalización heredada candidata', () => {
  it('valida los 15 recursos con esquemas independientes de la fuente heredada', () => {
    const referencia = { codigo: 'REF', nombre: 'Referencia de prueba' }
    const articulo = { numeroParte: 'PN-PRUEBA' }
    const ejemplos = {
      partes: articulo, motores: { ...articulo, modeloMotorId: 'modelo-prueba' }, componentes: articulo,
      'partes-alternativas': { parteId: 'parte-prueba', numeroParteAlternativo: 'ALT-PRUEBA' },
      fabricantes: referencia, 'modelos-aeronaves': referencia, 'modelos-motores': referencia,
      compatibilidad: { parteId: 'parte-prueba', modeloAeronaveId: 'modelo-prueba' },
      condiciones: referencia, certificaciones: referencia,
      precios: { parteId: 'parte-prueba', moneda: null, precio: '12345678901234567890.0001', or: null, ex: '0.00', valorNucleo: '1.11' },
      'modalidades-comerciales': referencia,
      existencias: { parteId: 'parte-prueba', cantidad: '0', disponibilidadConfirmada: null },
      almacenes: referencia, ubicaciones: { ...referencia, almacenId: 'almacen-prueba' },
    }
    expect(Object.keys(RECURSOS_INVENTARIO).sort()).toEqual(Object.keys(ejemplos).sort())
    for (const [id, campos] of Object.entries(ejemplos)) {
      const configuracion = RECURSOS_INVENTARIO[id]
      const registro = { id: 'registro-prueba', ...contexto, ...campos }
      expect(configuracion.esquemaRegistro.parse(registro)).toEqual(registro)
      expect(configuracion.esquemaRegistro.safeParse({ ...registro, sucursalId: null }).success).toBe(false)
      expect(configuracion.endpoint).toBeNull()
      expect(configuracion.operaciones).toEqual(['listar', 'consultar'])
    }
    const precio = { id: 0, ...contexto, ...ejemplos.precios }
    expect(RECURSOS_INVENTARIO.precios.esquemaRegistro.safeParse({ ...precio, precio: 0.1 }).success).toBe(false)
    expect(RECURSOS_INVENTARIO.precios.esquemaRegistro.safeParse({ ...precio, moneda: undefined }).success).toBe(false)
    expect(RECURSOS_INVENTARIO.existencias.esquemaRegistro.safeParse({ ...contexto, id: 1, ...articulo }).success).toBe(false)
  })

  it('retiene Part Numbers repetidos, orden, identificadores originales y columnas no reconocidas', () => {
    const filas = [
      { id: '001', PartNumber: ' PN-01 ', Quantity: '1.20', codigofolio: 'F-01', otraColumna: { referencia: 'original' } },
      { id: 1, PartNumber: 'PN-01', Quantity: 0, codigofolio: null },
      { id: 0, PartNumber: 'PN-01', Description: 'Motor de prueba' },
    ]
    const resultado = normalizarColeccionInventarioHeredado(filas)
    expect(resultado.map(({ origen }) => origen.identificador)).toEqual(['001', 1, 0])
    expect(resultado.map(({ catalogoTecnico }) => catalogoTecnico.numeroParte.valor)).toEqual(['PN-01', 'PN-01', 'PN-01'])
    expect(resultado.map(({ original }) => original)).toStrictEqual(filas)
    expect(resultado[0].origen.estado).toBe('pendienteVerificacion')
    expect(resultado[0].metadatos.folio).toEqual({ estado: 'valido', valor: 'F-01' })
    expect(() => normalizarRegistroInventarioHeredado({ PartNumber: 'PN-01' })).toThrow()
    expect(() => normalizarRegistroInventarioHeredado({ id: 9007199254740992 })).toThrow()
  })

  it.each([
    [{}, 'ausente'],
    [{ PRICE: null }, 'nulo'],
    [{ PRICE: '  ' }, 'vacio'],
    [{ PRICE: ' n/a ' }, 'noAplica'],
    [{ PRICE: undefined }, 'invalido'],
    [{ PRICE: '1,234.50' }, 'invalido'],
    [{ PRICE: '1e7000' }, 'invalido'],
    [{ PRICE: 0.1 }, 'invalido'],
    [{ PRICE: 0 }, 'valido'],
  ])('distingue la observación %o como %s', (campos, estado) => {
    const entrada = { id: 'reg-prueba', ...campos }
    const registro = normalizarRegistroInventarioHeredado(entrada)
    expect(registro.informacionComercial.precio).toStrictEqual(estado === 'valido' ? { estado, valor: '0' } : { estado })
    expect(registro.original).toStrictEqual(entrada)
  })

  it('conserva la precisión y los importes independientes sin asignar moneda ni confirmar afirmaciones técnicas', () => {
    const registro = normalizarRegistroInventarioHeredado({
      id: 'reg-prueba', PRICE: '1234567890123456789012345678.00000000100',
      OR: '2.50e-2', EX: '-0.0004', 'CORE VALUE': '+5e3',
      'CERT TYPE': 'CERT-PRUEBA', AlternatePartNumber: 'ALT-PRUEBA', Quantity: '9',
      created_at: 'fecha original',
    })
    expect(registro.informacionComercial).toEqual({
      precio: { estado: 'valido', valor: '1234567890123456789012345678.00000000100' },
      or: { estado: 'valido', valor: '0.0250' },
      ex: { estado: 'valido', valor: '-0.0004' },
      valorNucleo: { estado: 'valido', valor: '5000' }, moneda: null,
    })
    expect(registro.certificacion).toEqual({
      tipo: { estado: 'valido', valor: 'CERT-PRUEBA' },
      verificacion: 'noVerificada', aeronavegabilidadConfirmada: null,
    })
    expect(registro.catalogoTecnico.intercambiabilidadConfirmada).toBeNull()
    expect(registro.existenciasFisicas).toMatchObject({
      cantidad: { estado: 'valido', valor: '9' },
      numeroSerie: null, lote: null, almacen: null, ubicacion: null, disponibilidadConfirmada: null,
    })
    expect(registro.metadatos.creadoEn).toEqual({ estado: 'valido', valor: 'fecha original' })
  })
})

describe('Servicios de Inventario', () => {
  let sesion
  let ambito

  function confirmar(nuevoContexto = contexto, permisosActuales = permisos) {
    expect(sesion.confirmarContextoEmpresarial({ contexto: nuevoContexto, permisos: permisosActuales })).toBe(true)
  }

  beforeEach(() => {
    crearHttp.mockReset()
    setActivePinia(createPinia())
    sesion = useAlmacenSesion()
    sesion.usuario = { id: 'usuario-prueba', permisos, roles: [] }
    sesion.estado = 'autenticada'
    sesion.sesion = { autenticada: true }
    establecerSesionSolicitud('usuario-prueba')
    confirmar()
    ambito = effectScope()
  })

  afterEach(() => {
    ambito.stop()
    invalidarSesionSolicitud()
  })

  it('resuelve el estado no disponible en todos los recursos sin crear un servicio HTTP', async () => {
    for (const { id, requisitosPorOperacion } of Object.values(RECURSOS_INVENTARIO)) {
      confirmar(contexto, requisitosPorOperacion.consultar.permisos)
      const servicio = crearServicioInventario(id)
      await expect(servicio.listar()).rejects.toMatchObject({ api: { estado: 503, claveMensaje: pendienteDeServicio } })
      await expect(servicio.consultar('registro-prueba')).rejects.toMatchObject({ api: { estado: 503 } })
      expect(servicio.crear).toBeUndefined()
    }
    confirmar()
    const consulta = ambito.run(() => useRecursoInventario('partes', { cargaAutomatica: true }))
    expect(consulta.disponibilidad.value).toBe('noConfigurado')
    await expect(consulta.coleccion.cargar()).resolves.toBeUndefined()
    expect(consulta.coleccion.coleccion.estado.value).toBe('error')
    expect(consulta.coleccion.coleccion.error.value.claveMensaje).toBe(pendienteDeServicio)
    expect(crearHttp).not.toHaveBeenCalled()
  })

  it('exige el permiso del recurso, permisos de escritura independientes y sucursal confirmada', async () => {
    const recurso = RECURSOS_INVENTARIO.partes
    expect(evaluarPermisos(recurso.requisitosPorOperacion.crear, {
      estaAutenticado: true, contextoEmpresarial: contexto, permisos,
    }).autorizado).toBe(false)

    const servicio = crearServicioInventario('partes')
    confirmar(contexto, ['inventario.consultar'])
    await expect(servicio.listar()).rejects.toMatchObject({ api: { estado: 403 } })
    confirmar({ empresaId: contexto.empresaId })
    await expect(servicio.consultar(0)).rejects.toMatchObject({ api: { estado: 403 } })
    expect(crearHttp).not.toHaveBeenCalled()
  })

  it('delimita el transporte compartido y solo devuelve datos del contexto e identificador solicitados', async () => {
    const consultar = vi.fn()
    const listar = vi.fn()
    crearHttp.mockReturnValue({ consultar, listar })
    expect(() => crearServicioInventario('partes', 'prueba/:empresaId')).toThrow(TypeError)
    const servicio = crearServicioInventario('partes', 'prueba/:empresaId/:sucursalId')
    const parte = { id: 'registro-prueba', ...contexto, numeroParte: 'PN-PRUEBA' }

    listar.mockResolvedValueOnce({ estado: 200, datos: [parte], cuerpo: { datosPrivados: true } })
    await expect(servicio.listar()).resolves.toEqual({ datos: [parte], paginacion: undefined })
    expect(listar).toHaveBeenCalledWith(undefined, expect.objectContaining({ segmentos: contexto }))

    listar.mockResolvedValueOnce({ estado: 200, datos: [{ ...parte, sucursalId: 'otra-sucursal' }] })
    await expect(servicio.listar()).rejects.toMatchObject({ parte: 'contexto' })

    consultar.mockResolvedValueOnce({ estado: 200, datos: parte })
    await expect(servicio.consultar('otra-parte')).rejects.toMatchObject({ parte: 'identificador' })

    confirmar(contexto, [])
    await expect(servicio.listar()).rejects.toMatchObject({ api: { estado: 403 } })
    expect(listar).toHaveBeenCalledTimes(2)
  })

  it('descarta y cancela una respuesta anterior incluso al volver al mismo contexto', async () => {
    let responder
    let signal
    const listar = vi.fn((_, opciones) => {
      signal = opciones.signal
      return new Promise((resolve) => { responder = resolve })
    })
    crearHttp.mockReturnValue({ listar })
    const servicio = crearServicioInventario('partes', 'prueba/:empresaId/:sucursalId')
    const pendiente = servicio.listar()
    confirmar({ ...contexto, sucursalId: 'otra-sucursal' })
    confirmar()
    expect(signal.aborted).toBe(true)
    responder({ estado: 200, datos: [{ id: 'anterior', ...contexto, numeroParte: 'ANTERIOR' }] })
    await expect(pendiente).rejects.toMatchObject({ name: 'RespuestaObsoletaError', api: { cancelado: true } })
  })
})
