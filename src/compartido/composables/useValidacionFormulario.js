import { computed, getCurrentScope, onScopeDispose, readonly, ref } from 'vue'
import { copiarValoresFormulario, rutasRelacionadas, segmentosCampo } from '../utilidades/valores-formulario'

export function useValidacionFormulario(esquema) {
  if (esquema != null && typeof esquema.safeParseAsync !== 'function') throw new TypeError('Se requiere un esquema Zod.')
  const validando = ref(false)
  const validez = ref(null)
  let version = 0
  let liberada = false

  function invalidar() {
    version += 1
    validando.value = false
    validez.value = null
  }

  async function evaluar(valores, campo) {
    if (liberada) return { obsoleta: true }
    const turno = ++version
    validando.value = true
    try {
      const copia = copiarValoresFormulario(valores)
      const resultado = esquema ? await esquema.safeParseAsync(copia) : { success: true, data: copia }
      if (turno !== version) return { obsoleta: true }
      const errores = new Map()
      for (const incidencia of resultado.error?.issues ?? []) {
        const ruta = incidencia.path.join('.')
        if (campo && ruta && !rutasRelacionadas(campo, ruta)) continue
        errores.set(ruta, [...(errores.get(ruta) ?? []), incidencia.message])
      }
      if (!campo) validez.value = resultado.success
      return {
        valido: campo ? errores.size === 0 : resultado.success,
        errores: Object.fromEntries(errores),
        datos: !campo && resultado.success ? resultado.data : undefined,
      }
    } catch {
      if (turno !== version) return { obsoleta: true }
      if (!campo) validez.value = false
      return { valido: false, errores: {}, error: { tipo: 'validacion', claveMensaje: 'errores.api.inesperado' } }
    } finally {
      if (turno === version) validando.value = false
    }
  }

  if (getCurrentScope()) onScopeDispose(() => {
    liberada = true
    invalidar()
  })

  return {
    valido: computed(() => validez.value === true),
    validando: readonly(validando),
    invalidar,
    validar: (valores) => evaluar(valores),
    validarCampo: (valores, campo) => {
      segmentosCampo(campo)
      return evaluar(valores, campo)
    },
  }
}
