import { afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

const componentesMontados = new Set()

export function desmontarComponentesPrueba() {
  for (const wrapper of componentesMontados) wrapper.unmount()
  componentesMontados.clear()
}

afterEach(desmontarComponentesPrueba)

/** Monta con complementos opcionales y limpia el wrapper automáticamente tras la prueba. */
export async function montarComponente(componente, opciones = {}) {
  const {
    pinia,
    internacionalizacion,
    enrutador,
    complementos = [],
    global = {},
    ...opcionesMontaje
  } = opciones
  if (enrutador) await enrutador.isReady()

  const complementosGlobales = [
    ...complementos,
    ...(pinia ? [pinia] : []),
    ...(internacionalizacion ? [internacionalizacion] : []),
    ...(enrutador ? [enrutador] : []),
  ]
  const wrapper = mount(componente, {
    ...opcionesMontaje,
    global: {
      ...global,
      plugins: [...(global.plugins || []), ...complementosGlobales],
    },
  })
  componentesMontados.add(wrapper)
  return {
    wrapper,
    desmontar() {
      wrapper.unmount()
      componentesMontados.delete(wrapper)
    },
  }
}
