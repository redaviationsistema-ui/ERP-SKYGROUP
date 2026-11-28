// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { createMemoryHistory, createRouter, isNavigationFailure, NavigationFailureType, RouterView } from 'vue-router'
import { useProteccionFormulario } from '@/compartido/composables/useProteccionFormulario'
import { useFormulario } from '@/compartido/composables/useFormulario'
import { montarComponente } from '../utilidades/montarComponente'

async function montar({ protegerIdentificador = false } = {}) {
  let proteccion
  let formulario
  const formularioPrueba = defineComponent({
    setup() {
      formulario = useFormulario({ valoresIniciales: { nombre: '' } })
      proteccion = useProteccionFormulario(formulario, {
        identificarBorrador: protegerIdentificador ? (ruta) => ruta.params.id : undefined,
      })
      return () => h('div', 'Crear')
    },
  })
  const destino = defineComponent({ render: () => h('div', 'Destino') })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/crear/:id?', component: formularioPrueba },
      { path: '/listado', component: destino },
      { path: '/alterno', component: destino },
    ],
  })
  await router.push('/crear')
  const montaje = await montarComponente(RouterView, { enrutador: router })
  return { ...montaje, formulario, proteccion, router }
}

describe('protección de la vista de creación', () => {
  it('sale directamente cuando la línea base está intacta', async () => {
    const { router, proteccion } = await montar()
    expect(await router.push('/listado')).toBeUndefined()
    expect(proteccion.motivo.value).toBeNull()
  })

  it('conserva el borrador al rechazar el descarte y permite salir al confirmarlo', async () => {
    const { formulario, router, proteccion } = await montar()
    formulario.establecerValor('nombre', 'Borrador')
    const salida = router.push('/listado')
    await expect.poll(() => proteccion.motivo.value).toBe('salir')
    proteccion.resolverConfirmacion(false)
    expect(isNavigationFailure(await salida, NavigationFailureType.aborted)).toBe(true)
    expect(formulario.obtenerValor('nombre')).toBe('Borrador')

    const nuevaSalida = router.push('/listado')
    await expect.poll(() => proteccion.motivo.value).toBe('salir')
    proteccion.resolverConfirmacion(true)
    expect(await nuevaSalida).toBeUndefined()
    expect(router.currentRoute.value.path).toBe('/listado')
  })

  it('comparte una confirmación cuando el router sustituye una salida pendiente', async () => {
    const { formulario, router, proteccion } = await montar()
    formulario.establecerValor('nombre', 'Borrador')
    const primera = router.push('/listado')
    await expect.poll(() => proteccion.motivo.value).toBe('salir')
    const segunda = router.push('/alterno')
    // La segunda navegación debe llegar a la guardia antes de aceptar el descarte.
    await new Promise((resolver) => setTimeout(resolver, 0))
    proteccion.resolverConfirmacion(true)
    expect(isNavigationFailure(await primera, NavigationFailureType.cancelled)).toBe(true)
    expect(await segunda).toBeUndefined()
    expect(router.currentRoute.value.path).toBe('/alterno')
  })

  it('bloquea las salidas y el restablecimiento durante el guardado', async () => {
    const { formulario, router, proteccion } = await montar()
    const escritura = formulario.enviar(() => new Promise((resolver) => setTimeout(resolver, 100)))
    expect(isNavigationFailure(await router.push('/listado'), NavigationFailureType.aborted)).toBe(true)
    expect(proteccion.solicitarRestablecimiento()).toBe(false)
    expect(proteccion.motivo.value).toBeNull()
    await escritura
  })

  it('resuelve la confirmación y retira la guardia al desmontar', async () => {
    const { desmontar, formulario, router, proteccion } = await montar()
    formulario.establecerValor('nombre', 'Borrador')
    const salida = router.push('/listado')
    await expect.poll(() => proteccion.motivo.value).toBe('salir')
    desmontar()
    expect(isNavigationFailure(await salida, NavigationFailureType.aborted)).toBe(true)
    expect(proteccion.motivo.value).toBeNull()
    expect(await router.push('/alterno')).toBeUndefined()
  })

  it('distingue el restablecimiento de la navegación', async () => {
    const { formulario, router, proteccion } = await montar()
    formulario.establecerValor('nombre', 'Borrador')
    const restablecer = proteccion.solicitarRestablecimiento()
    expect(proteccion.motivo.value).toBe('restablecer')
    expect(isNavigationFailure(await router.push('/listado'), NavigationFailureType.aborted)).toBe(true)
    proteccion.resolverConfirmacion(true)
    expect(await restablecer).toBe(true)
    expect(router.currentRoute.value.path).toBe('/crear')
  })

  it('distingue el cambio de identificador de los cambios de query', async () => {
    const { formulario, router, proteccion } = await montar({ protegerIdentificador: true })
    await router.push('/crear/0')
    formulario.establecerValor('nombre', 'Borrador')
    expect(await router.push('/crear/0?vista=compacta')).toBeUndefined()
    const actualizacion = router.push('/crear/ABC-01')
    await expect.poll(() => proteccion.motivo.value).toBe('salir')
    proteccion.resolverConfirmacion(false)
    expect(isNavigationFailure(await actualizacion, NavigationFailureType.aborted)).toBe(true)
    expect(router.currentRoute.value.params.id).toBe('0')
    expect(formulario.obtenerValor('nombre')).toBe('Borrador')
  })

  it('solicita un descarte explícito antes de recargar un borrador', async () => {
    const { formulario, proteccion } = await montar()
    formulario.establecerValor('nombre', 'Borrador')
    const recarga = proteccion.solicitarRecarga()
    expect(proteccion.motivo.value).toBe('recargar')
    proteccion.resolverConfirmacion(false)
    expect(await recarga).toBe(false)
    expect(formulario.obtenerValor('nombre')).toBe('Borrador')
  })

})
