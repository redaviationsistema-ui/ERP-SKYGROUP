// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { obtenerModulos } from '@/modulos'
import enrutador from '@/rutas'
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
    const desconocida = enrutador.resolve('/ruta-no-registrada/subruta')
    expect(desconocida.name).toBe('pagina-no-encontrada')
    expect(desconocida.params.rutaNoEncontrada).toEqual(['ruta-no-registrada', 'subruta'])
    expect(enrutador.resolve('/pdf').name).toBe('pagina-no-encontrada')
  })

  it('resuelve los nombres y las URL existentes bajo layouts independientes', async () => {
    const inicio = enrutador.resolve({ name: 'inicio' })
    const empresarial = inicio.matched[0]
    expect(inicio.path).toBe('/')
    for (const modulo of rutasModulos) {
      const porNombre = enrutador.resolve({ name: modulo.name })
      expect(porNombre.path).toBe(modulo.path)
      const directa = enrutador.resolve(modulo.path)
      expect(directa.name).toBe(modulo.name)
      expect(directa.meta).toMatchObject(modulo.meta)
      expect(directa.matched[0] === empresarial).toBe(modulo.name !== 'autenticacion')
    }
    const autenticacion = enrutador.resolve({ name: 'autenticacion' }).matched[0]
    const publico = enrutador.resolve('/ruta-no-registrada').matched[0]
    expect(new Set([empresarial, autenticacion, publico]).size).toBe(3)
    for (const [registro, nombre] of [
      [empresarial, 'LayoutEmpresarial'],
      [autenticacion, 'LayoutAutenticacion'],
      [publico, 'LayoutPublico'],
    ]) {
      const cargar = registro.components.default
      expect(typeof cargar).toBe('function')
      expect((await cargar()).default.__name).toBe(nombre)
    }
  })

  it('mantiene el componente de módulo como importación diferida', async () => {
    const rutaVentas = rutasModulos.find(({ name }) => name === 'ventas')
    expect(typeof rutaVentas.component).toBe('function')
    const vista = await rutaVentas.component()
    expect(vista.default).toBeDefined()
  })
})
