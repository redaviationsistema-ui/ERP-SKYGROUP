// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import mensajesIngles from '@/idiomas/en-US.json'
import mensajesEspanol from '@/idiomas/es-MX.json'
import { CATALOGO_ICONOS } from '@/compartido/constantes/iconos'
import { useModulos } from '@/compartido/composables/useModulos'
import {
  existeModulo,
  obtenerModuloPorId,
  obtenerModulos,
  obtenerModulosNavegables,
  obtenerModulosPorEstado,
  obtenerModulosPorGrupo,
  obtenerModulosPorTipo,
  validarRegistroModulos,
} from '@/modulos'
import { REGISTRO_MODULOS } from '@/modulos/registro'

const detenerAplicacionPrueba = []

afterEach(() => {
  detenerAplicacionPrueba.splice(0).forEach((desmontar) => desmontar())
})

describe('registro centralizado de módulos', () => {
  it('contiene los 17 módulos requeridos', () => {
    expect(obtenerModulos()).toHaveLength(17)
  })

  it('mantiene identificadores y rutas base únicos', () => {
    const modulos = obtenerModulos()
    const ids = modulos.map(({ id }) => id)
    const rutas = modulos.filter(({ rutaBase }) => rutaBase).map(({ rutaBase }) => rutaBase)
    expect(new Set(ids).size).toBe(17)
    expect(new Set(rutas).size).toBe(rutas.length)
  })

  it('satisface el contrato y marca disponible únicamente el panel frontend', () => {
    expect(validarRegistroModulos()).toEqual([])
    expect(obtenerModulosPorEstado('pendiente')).toHaveLength(14)
    expect(obtenerModulosPorEstado('desarrollo').map(({ id }) => id)).toEqual(['crm', 'inventario'])
    expect(obtenerModulosPorEstado('disponible').map(({ id }) => id)).toEqual(['panel'])
    expect(obtenerModuloPorId('panel').requiereAutenticacion).toBe(true)
    expect(obtenerModuloPorId('panel').requiereEmpresa).toBe(true)
  })

  it('usa iconos reales del catálogo y títulos existentes en ambos idiomas', () => {
    for (const modulo of obtenerModulos()) {
      expect(Object.hasOwn(CATALOGO_ICONOS.modulos, modulo.icono)).toBe(true)
      expect(modulo.claveTitulo.split('.').reduce((valor, clave) => valor?.[clave], mensajesEspanol)).toEqual(expect.any(String))
      expect(modulo.claveTitulo.split('.').reduce((valor, clave) => valor?.[clave], mensajesIngles)).toEqual(expect.any(String))
    }
  })

  it('devuelve módulos en orden ascendente y una copia independiente del arreglo', () => {
    const modulos = obtenerModulos()
    expect(modulos.map(({ orden }) => orden)).toEqual([...modulos.map(({ orden }) => orden)].sort((a, b) => a - b))
    expect(modulos).not.toBe(REGISTRO_MODULOS)
    expect(Object.isFrozen(REGISTRO_MODULOS)).toBe(true)
    expect(modulos.every(Object.isFrozen)).toBe(true)
  })

  it('busca módulos existentes y maneja identificadores desconocidos', () => {
    expect(obtenerModuloPorId('ventas').claveTitulo).toBe('modulos.ventas')
    expect(obtenerModuloPorId('no-existe')).toBeUndefined()
    expect(obtenerModuloPorId(null)).toBeUndefined()
    expect(existeModulo('panel')).toBe(true)
    expect(existeModulo('no-existe')).toBe(false)
  })

  it('filtra por grupo y devuelve vacío para grupos desconocidos', () => {
    expect(obtenerModulosPorGrupo('general').map(({ id }) => id)).toEqual(['panel', 'autenticacion'])
    expect(obtenerModulosPorGrupo('comercial').map(({ id }) => id)).toEqual(['crm', 'ventas'])
    expect(obtenerModulosPorGrupo('otro')).toEqual([])
  })

  it('filtra por tipo y devuelve vacío para tipos desconocidos', () => {
    expect(obtenerModulosPorTipo('publico').map(({ id }) => id)).toEqual(['autenticacion'])
    expect(obtenerModulosPorTipo('transversal').map(({ id }) => id)).toEqual(['pdf'])
    expect(obtenerModulosPorTipo('otro')).toEqual([])
  })

  it('limita los módulos previstos para menú y excluye autenticación y PDF', () => {
    const navegables = obtenerModulosNavegables()
    expect(navegables).toHaveLength(15)
    expect(navegables.every(({ mostrarEnMenu, rutaBase }) => mostrarEnMenu && typeof rutaBase === 'string')).toBe(true)
    expect(navegables.map(({ id }) => id)).not.toContain('autenticacion')
    expect(navegables.map(({ id }) => id)).not.toContain('pdf')
  })

  it('valida metadatos inválidos y no usa el icono de respaldo como comprobación', () => {
    const moduloInvalido = {
      ...obtenerModuloPorId('panel'),
      id: 'ventas',
      claveTitulo: 'modulos.inexistente',
      icono: 'desconocido',
      rutaBase: '/ventas',
      grupo: 'otro',
      orden: -1,
      mostrarEnMenu: 'sí',
      tipo: 'otro',
      requiereAutenticacion: null,
      requiereEmpresa: 1,
      alcanceEmpresarial: 'desconocido',
      estadoImplementacion: 'completo',
    }
    const errores = validarRegistroModulos([moduloInvalido, obtenerModuloPorId('ventas')])
    expect(errores.join(' ')).toContain('Identificador duplicado')
    expect(errores.join(' ')).toContain('Ruta base duplicada')
    expect(errores.join(' ')).toContain('icono semántico inexistente')
    expect(errores.join(' ')).toContain('grupo inexistente')
    expect(errores.join(' ')).toContain('tipo inválido')
    expect(errores.join(' ')).toContain('estado de implementación inválido')
  })

  it('no modifica el registro al filtrar ni exponer copias ordenadas', () => {
    const originales = REGISTRO_MODULOS.map(({ id, orden }) => [id, orden])
    obtenerModulos().reverse()
    obtenerModulosPorGrupo('comercial').push({ id: 'externo' })
    expect(REGISTRO_MODULOS.map(({ id, orden }) => [id, orden])).toEqual(originales)
    expect(obtenerModulos()).toHaveLength(17)
  })
})

describe('useModulos', () => {
  it('traduce títulos y actualiza reactivamente al cambiar el idioma', async () => {
    const internacionalizacionPrueba = createI18n({
      legacy: false,
      locale: 'es-MX',
      fallbackLocale: 'es-MX',
      messages: { 'es-MX': mensajesEspanol, 'en-US': mensajesIngles },
    })
    const componente = defineComponent({
      setup() {
        const { modulos } = useModulos()
        return { modulos }
      },
      template: '<ul><li v-for="modulo in modulos" :key="modulo.id" :data-modulo-id="modulo.id"><h2>{{ modulo.titulo }}</h2><span>{{ modulo.tituloGrupo }}</span><span>{{ modulo.tituloEstado }}</span></li></ul>',
    })
    const wrapper = mount(componente, { global: { plugins: [internacionalizacionPrueba] } })
    detenerAplicacionPrueba.push(() => wrapper.unmount())

    expect(wrapper.get('[data-modulo-id="ventas"] h2').text()).toBe('Ventas')
    expect(wrapper.get('[data-modulo-id="ventas"]').text()).toContain('Comercial')
    expect(wrapper.get('[data-modulo-id="ventas"]').text()).toContain('Pendiente')

    internacionalizacionPrueba.global.locale.value = 'en-US'
    await nextTick()

    expect(wrapper.get('[data-modulo-id="ventas"] h2').text()).toBe('Sales')
    expect(wrapper.get('[data-modulo-id="ventas"]').text()).toContain('Commercial')
    expect(wrapper.get('[data-modulo-id="ventas"]').text()).toContain('Pending')
  })
})
