import { computed, getCurrentScope, onScopeDispose, readonly, shallowRef } from 'vue'
import { useFormulario } from './useFormulario'
import { useRegistro } from './useRegistro'
import { useMutacionesRecurso } from './useMutacionesRecurso'
import { compararValoresFormulario } from './useCambiosFormulario'
import { copiarValoresFormulario, esObjetoFormulario, rutasRelacionadas } from '../utilidades/valores-formulario'
import { registrarObservadorSolicitudes } from '@/servicios/api/gestor-solicitudes'

export function useFormularioRecurso(servicio, {
  valoresIniciales = {},
  adaptarRegistro,
  construirPayload,
  metodoEdicion = 'put',
  politicaLineaBase = 'enviada',
  opcionesSolicitud,
  alcanceSolicitud = 'contexto',
  requisitosAutorizacion,
  requisitosPorOperacion,
  ...opcionesFormulario
} = {}) {
  if (!['put', 'patch'].includes(metodoEdicion)) throw new TypeError('Método de edición inválido.')
  if (!['enviada', 'servidor', 'conservar'].includes(politicaLineaBase)) throw new TypeError('Política de línea base inválida.')
  if (politicaLineaBase === 'servidor' && typeof adaptarRegistro !== 'function') {
    throw new TypeError('La línea base del servidor requiere un adaptador de registro.')
  }
  const iniciales = copiarValoresFormulario(valoresIniciales)
  const formulario = useFormulario({ ...opcionesFormulario, valoresIniciales: iniciales })
  const consulta = useRegistro(servicio, { opcionesSolicitud, alcanceSolicitud })
  const mutaciones = useMutacionesRecurso(servicio, { opcionesSolicitud, requisitosAutorizacion, requisitosPorOperacion, alcanceSolicitud })
  const modo = shallowRef('crear')
  const listo = shallowRef(true)
  const errorAdaptacion = shallowRef(null)
  let sesion = 0
  let liberado = false

  function preparar(nuevoModo, valores) {
    const copia = copiarValoresFormulario(valores)
    formulario.establecerValoresIniciales(copia)
    consulta.restablecer()
    errorAdaptacion.value = null
    mutaciones.restablecer()
    modo.value = nuevoModo
    listo.value = nuevoModo === 'crear'
    return ++sesion
  }

  function iniciarCreacion(valores = iniciales) {
    if (!liberado) preparar('crear', valores)
  }

  async function iniciarConRegistro(nuevoModo, id, opciones) {
    if (liberado) return undefined
    const turno = preparar(nuevoModo, iniciales)
    const respuesta = await consulta.consultar(id, opciones)
    if (!respuesta || turno !== sesion || liberado) return undefined
    try {
      if (respuesta.datos == null) throw new TypeError('La consulta no devolvió un registro.')
      const valores = copiarValoresFormulario(respuesta.datos)
      const editables = adaptarRegistro ? adaptarRegistro(valores, nuevoModo) : valores
      if (!esObjetoFormulario(editables)) throw new TypeError('Los valores editables deben ser un objeto.')
      formulario.establecerValoresIniciales(editables)
    } catch {
      errorAdaptacion.value = { tipo: 'contrato', estado: respuesta.estado, claveMensaje: 'errores.api.inesperado' }
      return undefined
    }
    listo.value = true
    return respuesta
  }

  function guardar(opciones) {
    if (liberado || !listo.value || modo.value === 'consultar' || formulario.enviando.value || mutaciones.ocupado.value) {
      return Promise.resolve(undefined)
    }
    const actual = modo.value
    const id = consulta.identificador.value
    const operacion = actual === 'crear' ? 'crear' : metodoEdicion === 'patch' ? 'actualizarParcial' : 'actualizar'
    if (!mutaciones[operacion]) return Promise.resolve(undefined)
    if (actual === 'editar' && !construirPayload && (!adaptarRegistro || metodoEdicion === 'patch')) {
      throw new TypeError('La edición requiere adaptar el registro o definir el payload de manera explícita; PATCH requiere un constructor de payload.')
    }
    return formulario.enviar(async (datos, contexto) => {
      const payload = construirPayload ? construirPayload({ datos, original: contexto.original, cambios: contexto.cambios, modo: actual, identificador: id }) : datos
      if (!contexto.vigente() || !contexto.sinEdiciones()) return undefined
      formulario.limpiarErrores('servidor')
      const respuesta = actual === 'crear'
        ? await mutaciones.crear(payload, opciones)
        : await mutaciones[operacion](id, payload, opciones)
      if (!contexto.vigente()) return undefined
      if (!respuesta) {
        const error = mutaciones.error.value
        if (error?.estado === 422 && error.tipo !== 'contrato') {
          const cambios = compararValoresFormulario(contexto.original, formulario.valores.value)
          const erroresCampos = Object.fromEntries(Object.entries(mutaciones.erroresCampos.value)
            .filter(([campo]) => !cambios.some(({ ruta }) => rutasRelacionadas(ruta, campo))))
          formulario.aplicarErroresServidor({ ...error, erroresCampos })
        }
        return undefined
      }
      if (politicaLineaBase !== 'conservar') {
        const usarServidor = politicaLineaBase === 'servidor' && esObjetoFormulario(respuesta.datos)
        const base = usarServidor ? adaptarRegistro(copiarValoresFormulario(respuesta.datos), actual) : contexto.original
        formulario.establecerValoresIniciales(base, { conservarValores: true })
        if (usarServidor && contexto.sinEdiciones()) formulario.establecerValores(base)
      }
      return respuesta
    }, { validarAntes: true })
  }

  function cancelar() {
    sesion += 1
    formulario.cancelarEnvio()
    consulta.cancelar()
    mutaciones.cancelar()
  }

  const retirarObservadorContexto = registrarObservadorSolicitudes(() => {
    if (liberado) return
    cancelar()
    consulta.restablecer()
    formulario.establecerValoresIniciales(iniciales)
    errorAdaptacion.value = null
    modo.value = 'crear'
    listo.value = true
  })

  if (getCurrentScope()) onScopeDispose(() => {
    liberado = true
    sesion += 1
    retirarObservadorContexto()
  })

  const errorConsulta = computed(() => consulta.error.value ?? errorAdaptacion.value)
  const errorGuardado = computed(() => formulario.errorValidacion.value ?? mutaciones.error.value)
  return {
    listo: readonly(listo),
    estadoConsulta: consulta.estado,
    errorConsulta,
    errorGuardado,
    limpiarErrorGuardado: mutaciones.limpiarError,
    modo: readonly(modo),
    formulario,
    registro: consulta.registro,
    identificador: consulta.identificador,
    cargando: consulta.cargando,
    guardando: formulario.enviando,
    error: computed(() => errorGuardado.value ?? errorConsulta.value),
    erroresCampos: formulario.errores,
    resultado: mutaciones.resultado,
    incertidumbre: mutaciones.incertidumbre,
    iniciarCreacion,
    iniciarEdicion: (id, opciones) => iniciarConRegistro('editar', id, opciones),
    iniciarConsulta: (id, opciones) => iniciarConRegistro('consultar', id, opciones),
    guardar,
    cancelar,
    restablecer: () => iniciarCreacion(),
  }
}
