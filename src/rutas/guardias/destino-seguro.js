import { START_LOCATION } from 'vue-router'

const DESTINO_PREDETERMINADO = 'panel'

function esDestinoPrivado(router, nombre) {
  if (typeof nombre !== 'string' || !nombre || !router.hasRoute(nombre)) return false

  try {
    const ruta = router.resolve({ name: nombre }, START_LOCATION)
    return ruta.path.startsWith('/') && ruta.matched.some(({ meta }) => (
      meta.zonaEmpresarial === true || meta.requiereAutenticacion === true
    ))
  } catch {
    // Un destino con parámetros obligatorios no puede recuperarse solo por nombre.
    return false
  }
}

/** Devuelve únicamente ubicaciones nombradas, internas y privadas. */
export function obtenerDestinoSeguro(router, destino, predeterminado = DESTINO_PREDETERMINADO) {
  if (esDestinoPrivado(router, destino)) return { name: destino }
  if (esDestinoPrivado(router, predeterminado)) return { name: predeterminado }
  return { name: 'inicio' }
}

/** Conserva solo el nombre de una ruta privada, descartando consultas y parámetros. */
export function obtenerNombreDestinoSeguro(router, destino, predeterminado = DESTINO_PREDETERMINADO) {
  return obtenerDestinoSeguro(router, destino, predeterminado).name
}
