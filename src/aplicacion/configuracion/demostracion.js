const HOSTS_LOOPBACK = new Set(['localhost', '127.0.0.1', '::1'])

export function esHostLoopback(hostname) {
  return HOSTS_LOOPBACK.has(String(hostname ?? '').replace(/^\[|\]$/g, '').toLowerCase())
}

export function evaluarModoDemostracion(entorno, hostname = globalThis.location?.hostname) {
  return entorno?.DEV === true
    && entorno?.PROD === false
    && entorno?.MODE === 'development'
    && entorno?.VITE_MODO_DEMOSTRACION === 'true'
    && esHostLoopback(hostname)
}

export const modoDemostracionDisponible = evaluarModoDemostracion(import.meta.env)
