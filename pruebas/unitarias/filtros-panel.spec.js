// @vitest-environment jsdom
import { defineComponent } from 'vue'
import { setActivePinia } from 'pinia'
import { afterEach, describe, expect, it } from 'vitest'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { useFiltrosPanel } from '@/modulos/panel/composables/useFiltrosPanel'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { montarComponente } from '../utilidades/montarComponente'
import { crearPiniaPrueba } from '../utilidades/crearPiniaPrueba'

let piniaActivo
let filtros

function crearComponente() {
  return defineComponent({
    setup() {
      filtros = useFiltrosPanel()
      return () => null
    },
  })
}

function establecerContexto(zonaHoraria = 'America/Mexico_City') {
  piniaActivo = crearPiniaPrueba()
  setActivePinia(piniaActivo)
  const sesion = useAlmacenSesion(piniaActivo)
  sesion.$patch({
    usuario: { id: 'usuario-filtros', permisos: [], roles: [] },
    sesion: { autenticada: true, contextoEmpresarial: { empresaId: 'empresa-filtros', sucursalId: 'sucursal-filtros', zonaHoraria } },
    estado: 'autenticada',
  })
  return piniaActivo
}

afterEach(() => {
  setActivePinia(undefined)
  piniaActivo = null
  filtros = null
})

describe('filtros del panel', () => {
  it('mantiene cambios provisionales separados hasta aplicar y devuelve un solo periodo', async () => {
    const pinia = establecerContexto()
    await montarComponente(crearComponente(), { pinia, internacionalizacion: crearI18nPrueba() })
    expect(filtros.borrador.value.periodoId).toBe('mes-actual')
    expect(filtros.hayCambiosPendientes.value).toBe(false)

    filtros.seleccionarPeriodo('personalizado')
    filtros.cambiarRango({ fechaInicial: '2026-11-01', fechaFinal: '2026-11-15' })
    filtros.seleccionarComparativa('sin-comparativa')
    expect(filtros.hayCambiosPendientes.value).toBe(true)
    const aplicado = filtros.aplicarFiltros()
    expect(aplicado).toMatchObject({ success: true, data: { fechaInicial: '2026-11-01', fechaFinal: '2026-11-15', periodoComparativo: null } })
    expect(filtros.hayCambiosPendientes.value).toBe(false)
  })

  it('rechaza rangos invertidos y permite restablecer los valores predeterminados', async () => {
    const pinia = establecerContexto()
    await montarComponente(crearComponente(), { pinia, internacionalizacion: crearI18nPrueba() })
    filtros.seleccionarPeriodo('personalizado')
    filtros.cambiarRango({ fechaInicial: '2026-11-20', fechaFinal: '2026-11-10' })
    expect(filtros.validarFiltros().success).toBe(false)
    expect(filtros.restablecerFiltros()).toMatchObject({ success: true, data: { periodoId: 'mes-actual' } })
    expect(filtros.hayCambiosPendientes.value).toBe(false)
  })

  it('reinicia el periodo aplicado al cambiar la zona horaria confirmada', async () => {
    const pinia = establecerContexto('America/Mexico_City')
    await montarComponente(crearComponente(), { pinia, internacionalizacion: crearI18nPrueba() })
    filtros.seleccionarPeriodo('ayer')
    filtros.aplicarFiltros()
    const sesion = useAlmacenSesion(pinia)
    sesion.sesion = {
      ...sesion.sesion,
      contextoEmpresarial: { empresaId: 'empresa-filtros', sucursalId: 'sucursal-filtros', zonaHoraria: 'America/Los_Angeles' },
    }
    expect(filtros.zonaHoraria.value).toBe('America/Los_Angeles')
    expect(filtros.aplicados.value.periodoId).toBe('mes-actual')
  })
})
