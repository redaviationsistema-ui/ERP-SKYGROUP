import { describe, expect, it } from 'vitest'
import { defineStore } from 'pinia'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'
import { useAlmacenInterfaz } from '@/almacenes/interfaz.almacen'

describe('almacén de interfaz', () => {
  it('inicia con menús cerrados y el lateral expandido', () => {
    const interfaz = useAlmacenInterfaz(crearPiniaPrueba())
    expect(interfaz.$state).toEqual({ menuLateralColapsado: false, menuMovilAbierto: false })
  })

  it('alterna el colapso del menú lateral', () => {
    const interfaz = useAlmacenInterfaz(crearPiniaPrueba())
    interfaz.alternarMenuLateral()
    expect(interfaz.menuLateralColapsado).toBe(true)
    interfaz.alternarMenuLateral()
    expect(interfaz.menuLateralColapsado).toBe(false)
  })

  it('abre, cierra y alterna el menú móvil', () => {
    const interfaz = useAlmacenInterfaz(crearPiniaPrueba())
    interfaz.abrirMenuMovil()
    expect(interfaz.menuMovilAbierto).toBe(true)
    interfaz.cerrarMenuMovil()
    expect(interfaz.menuMovilAbierto).toBe(false)
    interfaz.alternarMenuMovil()
    expect(interfaz.menuMovilAbierto).toBe(true)
    interfaz.alternarMenuMovil()
    expect(interfaz.menuMovilAbierto).toBe(false)
  })

  it('restablece los dos estados de interfaz', () => {
    const interfaz = useAlmacenInterfaz(crearPiniaPrueba())
    interfaz.alternarMenuLateral()
    interfaz.abrirMenuMovil()
    interfaz.restablecerInterfaz()
    expect(interfaz.$state).toEqual({ menuLateralColapsado: false, menuMovilAbierto: false })
  })

  it('aísla almacenes reales y aplica estado inicial controlado por prueba', () => {
    const primero = useAlmacenInterfaz(crearPiniaPrueba({
      estadosIniciales: { interfaz: { menuLateralColapsado: true, menuMovilAbierto: false } },
    }))
    const segundo = useAlmacenInterfaz(crearPiniaPrueba())
    expect(primero.menuLateralColapsado).toBe(true)
    expect(segundo.menuLateralColapsado).toBe(false)
    primero.abrirMenuMovil()
    expect(segundo.menuMovilAbierto).toBe(false)
  })

  it('aplica estados iniciales a almacenes Pinia de prueba sin acoplarse a un almacén concreto', () => {
    const useAlmacenTemporal = defineStore('temporal-inicial', { state: () => ({ contador: 0 }) })
    const pinia = crearPiniaPrueba({ estadosIniciales: { 'temporal-inicial': { contador: 8 } } })
    expect(useAlmacenTemporal(pinia).contador).toBe(8)
  })
})
