import { computed, getCurrentScope, onScopeDispose, readonly, ref } from 'vue'
import { compararValoresFormulario, useCambiosFormulario } from './useCambiosFormulario'
import { useErroresFormulario } from './useErroresFormulario'
import { useValidacionFormulario } from './useValidacionFormulario'
import { copiarValoresFormulario, escribirCampo, leerCampo, segmentosCampo, esObjetoFormulario } from '../utilidades/valores-formulario'

export function useFormulario({
  valoresIniciales = {},
  esquema,
  politicaValidacion = 'alEnviar',
  limpiarServidorAlCambiar = true,
} = {}) {
  if (!['manual', 'alEnviar', 'alSalir', 'alCambiar'].includes(politicaValidacion)) throw new TypeError('Política de validación inválida.')
  function copiarFormulario(datos) {
    if (!esObjetoFormulario(datos)) throw new TypeError('Los valores del formulario deben ser un objeto.')
    return copiarValoresFormulario(datos)
  }

  const valores = ref(copiarFormulario(valoresIniciales))
  const iniciales = ref(copiarFormulario(valoresIniciales))
  const camposTocados = ref([])
  const enviando = ref(false)
  const errorValidacion = ref(null)
  const cambios = useCambiosFormulario(valores, iniciales.value)
  const errores = useErroresFormulario()
  const validacion = useValidacionFormulario(esquema)
  let revision = 0
  let turnoEnvio = 0
  let liberado = false

  function invalidar() {
    revision += 1
    validacion.invalidar()
    errorValidacion.value = null
  }

  async function validar() {
    const version = revision
    const resultado = await validacion.validar(valores.value)
    if (liberado || version !== revision || resultado.obsoleta) return { obsoleta: true }
    errorValidacion.value = resultado.error ?? null
    errores.establecerErrores(resultado.errores)
    return resultado
  }

  async function validarCampo(ruta) {
    const version = revision
    const resultado = await validacion.validarCampo(valores.value, ruta)
    if (liberado || version !== revision || resultado.obsoleta) return { obsoleta: true }
    errorValidacion.value = resultado.error ?? null
    errores.limpiarErrorCampo(ruta, 'local', true)
    errores.limpiarErrorCampo('', 'local')
    for (const [campo, mensajes] of Object.entries(resultado.errores)) errores.establecerErrorCampo(campo, mensajes)
    return resultado
  }

  function establecerValor(ruta, valor) {
    if (liberado) return
    escribirCampo(valores.value, ruta, valor)
    invalidar()
    errores.limpiarErrorCampo(ruta, 'local', true)
    if (limpiarServidorAlCambiar) errores.limpiarErrorCampo(ruta, 'servidor', true)
    if (politicaValidacion === 'alCambiar') return validarCampo(ruta)
  }

  function establecerValores(datos) {
    if (liberado) return
    const copia = copiarFormulario(datos)
    const anteriores = compararValoresFormulario(valores.value, copia).map(({ ruta }) => ruta)
    valores.value = copia
    invalidar()
    for (const ruta of anteriores) {
      errores.limpiarErrorCampo(ruta, 'local', true)
      if (limpiarServidorAlCambiar) errores.limpiarErrorCampo(ruta, 'servidor', true)
    }
    if (politicaValidacion === 'alCambiar') return validar()
  }

  function tocarCampo(ruta) {
    segmentosCampo(ruta)
    if (liberado) return
    if (!camposTocados.value.includes(ruta)) camposTocados.value = [...camposTocados.value, ruta]
    if (politicaValidacion === 'alSalir') return validarCampo(ruta)
  }

  function establecerValoresIniciales(datos, { conservarValores = false } = {}) {
    const copia = copiarFormulario(datos)
    iniciales.value = copia
    cambios.establecerLineaBase(copia)
    if (!conservarValores) restablecer()
  }

  function cancelarEnvio() {
    turnoEnvio += 1
    invalidar()
  }

  function restablecer() {
    cancelarEnvio()
    valores.value = copiarFormulario(iniciales.value)
    camposTocados.value = []
    errores.limpiarErrores()
  }

  async function enviar(operacion, { validarAntes = politicaValidacion !== 'manual' } = {}) {
    if (enviando.value || liberado) return undefined
    const original = copiarFormulario(valores.value)
    const version = revision
    const turno = ++turnoEnvio
    const vigente = () => !liberado && turno === turnoEnvio
    enviando.value = true
    try {
      const validado = validarAntes ? await validar() : { valido: true, datos: copiarFormulario(original) }
      if (!vigente() || version !== revision || !validado.valido || validado.obsoleta) return undefined
      const resultado = await operacion(validado.datos, { original, cambios: cambios.obtenerCambios(), vigente, sinEdiciones: () => version === revision })
      return vigente() ? resultado : undefined
    } finally {
      if (!liberado) enviando.value = false
    }
  }

  if (getCurrentScope()) onScopeDispose(() => {
    liberado = true
    cancelarEnvio()
    enviando.value = false
  })

  return {
    valores: readonly(valores),
    valoresIniciales: readonly(iniciales),
    camposTocados: readonly(camposTocados),
    modificado: cambios.modificado,
    camposModificados: cambios.camposModificados,
    obtenerCambios: cambios.obtenerCambios,
    valido: computed(() => validacion.valido.value && !Object.keys(errores.errores.value).length),
    validando: validacion.validando,
    errorValidacion: readonly(errorValidacion),
    enviando: readonly(enviando),
    ...errores,
    establecerValor,
    establecerValores,
    obtenerValor: (ruta) => copiarValoresFormulario(leerCampo(valores.value, ruta)),
    tocarCampo,
    validar,
    validarCampo,
    restablecer,
    establecerValoresIniciales,
    obtenerDatos: () => copiarFormulario(valores.value),
    enviar,
    cancelarEnvio,
  }
}
