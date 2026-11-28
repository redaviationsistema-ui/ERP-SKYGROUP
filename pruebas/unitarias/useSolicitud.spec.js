import { describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { useSolicitud } from '@/compartido/composables/useSolicitud'

function crearSolicitud(operacion, opciones) {
  const ambito = effectScope()
  const solicitud = ambito.run(() => useSolicitud(operacion, opciones))
  return { ambito, solicitud }
}

function diferida() {
  let resolver
  let rechazar
  const promesa = new Promise((resuelve, rechaza) => {
    resolver = resuelve
    rechazar = rechaza
  })
  return { promesa, resolver, rechazar }
}

describe('useSolicitud', () => {
  it('no ejecuta automáticamente y publica datos al completar', async () => {
    const operacion = vi.fn(async (id, { signal }) => ({ id, cancelable: signal instanceof AbortSignal }))
    const { ambito, solicitud } = crearSolicitud(operacion)
    expect(operacion).not.toHaveBeenCalled()
    expect(solicitud.estado.value).toBe('inactivo')

    const resultado = await solicitud.ejecutar(7)
    expect(resultado).toEqual({ id: 7, cancelable: true })
    expect(solicitud.datos.value).toEqual(resultado)
    expect(solicitud.estado.value).toBe('exitoso')
    expect(solicitud.cargando.value).toBe(false)
    expect(solicitud.exitosa.value).toBe(true)
    ambito.stop()
  })

  it('mantiene solamente el resultado más reciente de ejecuciones concurrentes', async () => {
    const pendientes = []
    const operacion = vi.fn((etiqueta) => {
      const diferidaActual = diferida()
      pendientes.push({ etiqueta, ...diferidaActual })
      return diferidaActual.promesa
    })
    const { ambito, solicitud } = crearSolicitud(operacion)
    const primera = solicitud.ejecutar('anterior')
    const segunda = solicitud.ejecutar('reciente')

    pendientes[1].resolver({ id: 2 })
    await segunda
    pendientes[0].resolver({ id: 1 })
    await primera

    expect(solicitud.datos.value).toEqual({ id: 2 })
    expect(solicitud.estado.value).toBe('exitoso')
    expect(solicitud.cargando.value).toBe(false)
    ambito.stop()
  })

  it('cancela una operación esperada sin exponerla como error', async () => {
    const operacion = vi.fn((_, { signal }) => new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(Object.assign(new Error('cancelado'), { name: 'AbortError' })), { once: true })
    }))
    const { ambito, solicitud } = crearSolicitud(operacion)
    const resultado = solicitud.ejecutar('petición')
    solicitud.cancelar()
    await resultado
    expect(solicitud.estado.value).toBe('cancelado')
    expect(solicitud.error.value).toBeNull()
    expect(solicitud.cargando.value).toBe(false)
    ambito.stop()
  })

  it('normaliza errores de operación y permite restablecer sus datos', async () => {
    const { ambito, solicitud } = crearSolicitud(async () => {
      throw { response: { status: 503, data: {}, headers: {} } }
    })
    await solicitud.ejecutar()
    expect(solicitud.estado.value).toBe('error')
    expect(solicitud.error.value).toMatchObject({ tipo: 'disponibilidad', estado: 503 })
    solicitud.restablecer()
    expect(solicitud.estado.value).toBe('inactivo')
    expect(solicitud.error.value).toBeNull()
    expect(solicitud.datos.value).toBeNull()
    ambito.stop()
  })

  it('cancela trabajo al terminar su ámbito Vue y admite señal AbortController externa', async () => {
    let senalInterna
    const operacion = vi.fn((_, { signal }) => {
      senalInterna = signal
      return new Promise(() => {})
    })
    const { ambito, solicitud } = crearSolicitud(operacion)
    solicitud.ejecutar('pendiente')
    ambito.stop()
    expect(senalInterna.aborted).toBe(true)
    expect(solicitud.estado.value).toBe('cancelado')

    const controladorExterno = new AbortController()
    const segunda = crearSolicitud(() => new Promise(() => {}), { signal: controladorExterno.signal })
    segunda.solicitud.ejecutar()
    controladorExterno.abort()
    expect(segunda.solicitud.estado.value).toBe('cancelado')
    expect(segunda.solicitud.cargando.value).toBe(false)
    segunda.ambito.stop()
  })
})
