import { onScopeDispose, shallowRef, watch } from 'vue'
import { duracionMovimiento, useMovimientoReducido } from './useMovimientoReducido'

const decimal = /^(-?)(\d+)(?:\.(\d+))?$/

export function interpolarDecimal(origen, destino, avance) {
  const inicio = decimal.exec(String(origen))
  const fin = decimal.exec(String(destino))
  if (!inicio || !fin || !Number.isFinite(avance) || avance >= 1) return destino
  const decimales = Math.max(inicio[3]?.length ?? 0, fin[3]?.length ?? 0)
  const entero = ([, signo, parte, fraccion = '']) => BigInt(signo + parte + fraccion.padEnd(decimales, '0'))
  const base = entero(inicio)
  const escala = 10000n
  const valor = base + (entero(fin) - base) * BigInt(Math.round(Math.max(0, avance) * Number(escala))) / escala
  const digitos = (valor < 0n ? -valor : valor).toString().padStart(decimales + 1, '0')
  return (valor < 0n ? '-' : '') + (decimales ? `${digitos.slice(0, -decimales)}.${digitos.slice(-decimales)}` : digitos)
}

export function useContadorAnimado(leerValor, leerFormato, habilitado) {
  const reducido = useMovimientoReducido()
  const visible = shallowRef(leerValor())
  let marco = 0
  function detener() {
    if (marco) cancelAnimationFrame(marco)
    marco = 0
  }

  watch([leerValor, leerFormato, habilitado, reducido], ([destino, formato, activo, limitar], [anterior, formatoAnterior]) => {
    detener()
    const origen = visible.value
    const duracion = activo && !limitar ? duracionMovimiento('--movimiento-contador') : 0
    if (!duracion || !decimal.test(String(origen)) || !decimal.test(String(destino)) || formatoAnterior !== formato || anterior === destino) {
      visible.value = destino
      return
    }
    const inicio = performance.now()
    function pintar(instante) {
      const avance = Math.min(1, Math.max(0, (instante - inicio) / duracion))
      visible.value = interpolarDecimal(origen, destino, 1 - (1 - avance) ** 3)
      marco = avance < 1 ? requestAnimationFrame(pintar) : 0
    }
    marco = requestAnimationFrame(pintar)
  }, { flush: 'sync' })
  onScopeDispose(detener)
  return visible
}
