import { copiarValoresFormulario, esObjetoFormulario, segmentosCampo } from '../utilidades/valores-formulario'
import { validarCodigoMoneda } from './formularios.contratos'

const opciones = ['campoEtiqueta', 'campoValor', 'campoDeshabilitado']
export const PROPIEDADES_POR_TIPO = Object.freeze({
  texto: ['placeholder', 'tipo', 'longitudMaxima', 'autocomplete', 'icono'],
  numero: ['minimo', 'maximo', 'paso', 'decimalesMinimos', 'decimalesMaximos', 'agrupacion', 'prefijo', 'sufijo'],
  moneda: ['placeholder', 'moneda', 'minimo', 'maximo', 'precision'],
  fecha: ['fechaMinima', 'fechaMaxima', 'permitirLimpiar'],
  hora: ['paso'],
  contrasena: ['placeholder', 'mostrarContrasena', 'indicadorFortaleza', 'autocomplete'],
  areaTexto: ['placeholder', 'filas', 'longitudMaxima', 'autoRedimensionar', 'contador'],
  selector: [...opciones, 'placeholder', 'filtrable', 'permitirLimpiar', 'cargando'],
  selectorMultiple: [...opciones, 'placeholder', 'filtrable', 'limiteSeleccion', 'cargando'],
  casilla: [],
  interruptor: [],
  radio: [...opciones, 'orientacion'],
  personalizado: [],
})
export const TIPOS_CON_OPCIONES = ['selector', 'selectorMultiple', 'radio']
export const MODOS_FORMULARIO_DINAMICO = ['crear', 'editar', 'consultar']

const idValido = (id) => typeof id === 'string' && /^[a-zA-Z][\w-]*$/.test(id)
const columnasValidas = (valor) => Number.isInteger(valor) && valor >= 1 && valor <= 4
const ordenValido = (valor) => valor === undefined || Number.isFinite(valor)
const reglaValida = (valor) => valor === undefined || ['boolean', 'function'].includes(typeof valor)
const porOrden = (a, b) => (a.orden ?? 0) - (b.orden ?? 0)

export function prepararConfiguracionFormulario(configuracion) {
  if (!esObjetoFormulario(configuracion) || !Array.isArray(configuracion.campos)) {
    throw new TypeError('La configuración debe incluir un arreglo de campos.')
  }
  const { secciones = [], columnas = 1 } = configuracion
  if (!Array.isArray(secciones) || !columnasValidas(columnas)) throw new TypeError('Distribución del formulario inválida.')

  const sinSeccion = { id: '', columnas, campos: [] }
  const grupos = new Map([['', sinSeccion]])
  for (const seccion of secciones) {
    if (!idValido(seccion?.id) || grupos.has(seccion.id) || !ordenValido(seccion.orden)
      || !columnasValidas(seccion.columnas ?? columnas)) throw new TypeError('Sección de formulario inválida.')
    grupos.set(seccion.id, { ...seccion, columnas: seccion.columnas ?? columnas, campos: [] })
  }

  const identificadores = new Set()
  const rutas = new Set()
  for (const campo of configuracion.campos) {
    if (!idValido(campo?.id) || identificadores.has(campo.id) || !Object.hasOwn(PROPIEDADES_POR_TIPO, campo.tipo)) {
      throw new TypeError('Identificador o tipo de campo inválido.')
    }
    segmentosCampo(campo.ruta)
    const grupo = grupos.get(campo.seccion ?? '')
    const distribucion = campo.columnas ?? 1
    if (rutas.has(campo.ruta) || !grupo || !ordenValido(campo.orden) || !columnasValidas(distribucion)
      || distribucion > grupo.columnas || ![campo.visible, campo.deshabilitado, campo.soloLectura].every(reglaValida)
      || (campo.opciones !== undefined && !Array.isArray(campo.opciones) && typeof campo.opciones !== 'function')) {
      throw new TypeError(`Configuración inválida para el campo "${campo.id}".`)
    }
    const permitidas = PROPIEDADES_POR_TIPO[campo.tipo]
    const propiedades = Object.fromEntries(Object.entries(campo.propiedades ?? {})
      .filter(([clave]) => clave === 'tamano' || permitidas.includes(clave)))
    if (campo.tipo === 'moneda' && !validarCodigoMoneda(propiedades.moneda)) {
      throw new TypeError(`El campo "${campo.id}" requiere un código de moneda válido.`)
    }
    identificadores.add(campo.id)
    rutas.add(campo.ruta)
    grupo.campos.push({ ...campo, columnas: distribucion, propiedades })
  }

  const ordenados = [...grupos.values()].slice(1).sort(porOrden)
  return [sinSeccion, ...ordenados].map((grupo) => ({ ...grupo, campos: grupo.campos.sort(porOrden) }))
}

/** Construye la línea base que el consumidor entrega a useFormulario. Los valores suministrados tienen prioridad. */
export function crearValoresInicialesFormulario(configuracion, valores = {}) {
  if (!esObjetoFormulario(valores)) throw new TypeError('Se requieren valores iniciales de formulario.')
  const resultado = copiarValoresFormulario(valores)
  const grupos = prepararConfiguracionFormulario(configuracion)
  for (const campo of grupos.flatMap((grupo) => grupo.campos)) {
    if (!Object.hasOwn(campo, 'valorInicial')) continue
    const partes = segmentosCampo(campo.ruta)
    let destino = resultado
    for (const [indice, clave] of partes.entries()) {
      if (Array.isArray(destino) ? !/^(0|[1-9]\d*)$/.test(clave) || Number(clave) >= 2 ** 32 - 1 : !esObjetoFormulario(destino)) {
        throw new TypeError(`La ruta "${campo.ruta}" no admite un valor inicial en la estructura suministrada.`)
      }
      const siguiente = partes[indice + 1]
      if (!Object.hasOwn(destino, clave)) {
        destino[clave] = siguiente === undefined
          ? copiarValoresFormulario(campo.valorInicial)
          : /^(0|[1-9]\d*)$/.test(siguiente) ? [] : {}
      }
      destino = destino[clave]
    }
  }
  return resultado
}
