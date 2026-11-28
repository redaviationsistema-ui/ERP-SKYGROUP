// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { useAlmacenPreferencias } from '@/almacenes/preferencias.almacen'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { crearAlmacenamientoSimulado } from '../utilidades/almacenamientoSimulado'

let almacenamientoActivo

afterEach(() => {
  almacenamientoActivo?.restaurar()
  almacenamientoActivo = null
})

function preparar({ iniciales, bloqueado = false } = {}) {
  almacenamientoActivo = crearAlmacenamientoSimulado({ iniciales, bloqueado })
  almacenamientoActivo.instalar()
  const pinia = crearPiniaPrueba()
  return { pinia, preferencias: useAlmacenPreferencias(pinia), almacenamiento: almacenamientoActivo }
}

describe('almacén de preferencias', () => {
  it('inicia con idioma, tema y densidad predeterminados', () => {
    const { preferencias } = preparar()
    expect(preferencias.$state).toMatchObject({ tema: 'claro', idioma: 'es-MX', densidad: 'compacta' })
  })

  it('cambia tema, idioma y densidad y persiste los valores permitidos', () => {
    const { preferencias, almacenamiento } = preparar()
    preferencias.cambiarTema('oscuro')
    preferencias.cambiarIdioma('en-US')
    preferencias.cambiarDensidad('amplia')

    expect(preferencias.$state).toMatchObject({ tema: 'oscuro', idioma: 'en-US', densidad: 'amplia' })
    expect(JSON.parse(almacenamiento.almacenamiento.getItem('erp:preferencias'))).toEqual({
      tema: 'oscuro', idioma: 'en-US', densidad: 'amplia',
    })
  })

  it('recupera un conjunto persistido que satisface el contrato', () => {
    const { preferencias } = preparar({
      iniciales: { 'erp:preferencias': JSON.stringify({ tema: 'automatico', idioma: 'en-US', densidad: 'normal' }) },
    })
    expect(preferencias.$state).toMatchObject({ tema: 'automatico', idioma: 'en-US', densidad: 'normal' })
  })

  it('normaliza preferencias persistidas inválidas o JSON dañado a los valores predeterminados', () => {
    const { preferencias } = preparar({
      iniciales: { 'erp:preferencias': JSON.stringify({ tema: 'neon', idioma: 'fr-FR', densidad: 'gigante' }) },
    })
    expect(preferencias.$state).toMatchObject({ tema: 'claro', idioma: 'es-MX', densidad: 'compacta' })
    preferencias.$dispose()

    almacenamientoActivo.restaurar()
    almacenamientoActivo = crearAlmacenamientoSimulado({ iniciales: { 'erp:preferencias': '{json-dañado' } })
    almacenamientoActivo.instalar()
    const almacenNuevo = useAlmacenPreferencias(crearPiniaPrueba())
    expect(almacenNuevo.$state).toMatchObject({ tema: 'claro', idioma: 'es-MX', densidad: 'compacta' })
  })

  it('restablece valores y elimina la preferencia persistida', () => {
    const { preferencias, almacenamiento } = preparar()
    preferencias.cambiarTema('oscuro')
    preferencias.cambiarIdioma('en-US')
    preferencias.cambiarDensidad('amplia')
    preferencias.restablecerPreferencias()
    expect(preferencias.$state).toMatchObject({ tema: 'claro', idioma: 'es-MX', densidad: 'compacta' })
    expect(almacenamiento.almacenamiento.getItem('erp:preferencias')).toBeNull()
  })

  it('usa valores predeterminados y sigue operable cuando acceder a localStorage lanza SecurityError', () => {
    const { preferencias } = preparar({ bloqueado: true })
    expect(preferencias.$state).toMatchObject({ tema: 'claro', idioma: 'es-MX', densidad: 'compacta' })
    preferencias.cambiarTema('oscuro')
    expect(preferencias.tema).toBe('oscuro')
  })
})
