import { createPinia } from 'pinia'

/** Crea una Pinia aislada con estado inicial opcional y complementos explícitos. */
export function crearPiniaPrueba({ estadosIniciales = {}, complementos = [] } = {}) {
  const pinia = createPinia()
  for (const complemento of complementos) pinia.use(complemento)
  for (const [identificador, estado] of Object.entries(estadosIniciales)) {
    pinia.state.value[identificador] = structuredClone(estado)
  }
  return pinia
}
