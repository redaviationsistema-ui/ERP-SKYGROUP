// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { obtenerModulos } from '@/modulos'
import { rutas } from '@/rutas'
import { rutasModulos } from '@/rutas/modulos'

describe('rutas empresariales', () => {
  it('registra una ruta única para cada módulo con ruta base', () => {
    const modulosConRuta = obtenerModulos().filter(({ rutaBase }) => rutaBase)
    expect(rutasModulos).toHaveLength(16)
    expect(rutasModulos.map(({ name }) => new Set([name]).size)).toHaveLength(16)
    expect(new Set(rutasModulos.map(({ name }) => name)).size).toBe(16)
    expect(new Set(rutasModulos.map(({ path }) => path)).size).toBe(16)
    expect(rutasModulos.map(({ name }) => name).sort()).toEqual(modulosConRuta.map(({ id }) => id).sort())
  })

  it('conserva en las rutas todos los metadatos declarados en el registro', () => {
    for (const ruta of rutasModulos) {
      const modulo = obtenerModulos().find(({ id }) => id === ruta.meta.moduloId)
      expect(modulo).toBeDefined()
      expect(ruta.path).toBe(modulo.rutaBase)
      expect(ruta.name).toBe(modulo.id)
      expect(ruta.meta).toMatchObject({
        claveTitulo: modulo.claveTitulo,
        requiereAutenticacion: modulo.requiereAutenticacion,
        requiereEmpresa: modulo.requiereEmpresa,
        alcanceEmpresarial: modulo.alcanceEmpresarial,
        estadoImplementacion: modulo.estadoImplementacion,
      })
    }
  })

  it('mantiene autenticación fuera del menú, PDF transversal sin ruta y página 404 al final', () => {
    expect(rutasModulos.find(({ name }) => name === 'autenticacion')).toBeDefined()
    expect(rutasModulos.find(({ name }) => name === 'pdf')).toBeUndefined()
    expect(rutas.at(-1).name).toBe('pagina-no-encontrada')
    expect(rutas.at(-1).path).toContain('rutaNoEncontrada')
  })

  it('mantiene el componente de módulo como importación diferida', async () => {
    const rutaVentas = rutasModulos.find(({ name }) => name === 'ventas')
    expect(typeof rutaVentas.component).toBe('function')
    const vista = await rutaVentas.component()
    expect(vista.default).toBeDefined()
  })
})
