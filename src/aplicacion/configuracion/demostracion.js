/** La bandera pública solo surte efecto en el servidor local de desarrollo. */
export function evaluarModoDemostracion(entorno) {
  return entorno?.DEV === true
    && entorno?.PROD === false
    && entorno?.MODE === 'development'
    && entorno?.VITE_MODO_DEMOSTRACION === 'true'
}

export const modoDemostracionDisponible = evaluarModoDemostracion(import.meta.env)
