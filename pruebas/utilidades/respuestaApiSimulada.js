const MARCADOR_RESPUESTA = Symbol('respuesta-api-simulada')
const MARCADOR_ERROR = Symbol('error-api-simulado')

/** Construye una respuesta de prueba sin añadir datos ficticios a producción. */
export function crearRespuestaApiSimulada({ estado = 200, cuerpo = null, cabeceras = {}, estadoTexto } = {}) {
  return Object.freeze({
    [MARCADOR_RESPUESTA]: true,
    estado,
    cuerpo,
    cabeceras: { ...cabeceras },
    estadoTexto: estadoTexto || '',
  })
}

/** Describe fallos de red controlados para el adaptador de pruebas. */
export function crearErrorApiSimulado(tipo, opciones = {}) {
  if (!['red', 'tiempo', 'cancelacion'].includes(tipo)) {
    throw new RangeError(`Tipo de error HTTP simulado no admitido: ${tipo}.`)
  }
  return Object.freeze({ [MARCADOR_ERROR]: true, tipo, ...opciones })
}

export function esRespuestaApiSimulada(valor) {
  return valor?.[MARCADOR_RESPUESTA] === true
}

export function esErrorApiSimulado(valor) {
  return valor?.[MARCADOR_ERROR] === true
}
