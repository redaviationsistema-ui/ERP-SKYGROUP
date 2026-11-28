import { createMemoryHistory, createRouter } from 'vue-router'

/** Crea un router en memoria aislado, espera su navegación inicial y devuelve la instancia lista. */
export async function crearRouterPrueba({ rutas, ubicacion = '/' } = {}) {
  if (!Array.isArray(rutas)) throw new TypeError('crearRouterPrueba requiere un arreglo de rutas.')
  const enrutador = createRouter({ history: createMemoryHistory(), routes: rutas })
  await enrutador.push(ubicacion)
  await enrutador.isReady()
  return enrutador
}
