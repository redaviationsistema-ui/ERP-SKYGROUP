import mensajesEspanol from '@/idiomas/es-MX.json'
import mensajesIngles from '@/idiomas/en-US.json'
import { CATALOGO_ICONOS } from '@/compartido/constantes/iconos'
import {
  ALCANCES_EMPRESARIALES,
  ESTADOS_IMPLEMENTACION,
  GRUPOS_MODULOS,
  TIPOS_MODULO,
} from '@/compartido/contratos/modulos.contratos'
import { moduloActivos } from './activos/modulo'
import { moduloAdministracion } from './administracion/modulo'
import { moduloAutenticacion } from './autenticacion/modulo'
import { moduloCompras } from './compras/modulo'
import { moduloConfiguracion } from './configuracion/modulo'
import { moduloCrm } from './crm/modulo'
import { moduloDocumentacion } from './documentacion/modulo'
import { moduloFacturacion } from './facturacion/modulo'
import { moduloFinanzas } from './finanzas/modulo'
import { moduloInventario } from './inventario/modulo'
import { moduloPanel } from './panel/modulo'
import { moduloPdf } from './pdf/modulo'
import { moduloPlataforma } from './plataforma/modulo'
import { moduloProyectos } from './proyectos/modulo'
import { moduloRecursosHumanos } from './recursos-humanos/modulo'
import { moduloReportes } from './reportes/modulo'
import { moduloVentas } from './ventas/modulo'

export const REGISTRO_MODULOS = Object.freeze([
  moduloAutenticacion,
  moduloPanel,
  moduloCrm,
  moduloVentas,
  moduloInventario,
  moduloCompras,
  moduloFinanzas,
  moduloFacturacion,
  moduloRecursosHumanos,
  moduloProyectos,
  moduloActivos,
  moduloDocumentacion,
  moduloReportes,
  moduloAdministracion,
  moduloConfiguracion,
  moduloPlataforma,
  moduloPdf,
])

function compararOrden(a, b) {
  return a.orden - b.orden
}

function obtenerValor(diccionario, ruta) {
  if (typeof ruta !== 'string' || !ruta) return undefined

  return ruta.split('.').reduce((valor, clave) => (
    valor && typeof valor === 'object' && Object.hasOwn(valor, clave)
      ? valor[clave]
      : undefined
  ), diccionario)
}

function existeIconoSemantico(icono) {
  return typeof icono === 'string' && Object.hasOwn(CATALOGO_ICONOS.modulos, icono)
}

function agregarErrorSi(condicion, errores, mensaje) {
  if (condicion) errores.push(mensaje)
}

/**
 * Comprueba metadatos, unicidad, enums, traducciones e iconos sin mutar el registro.
 * @param {Array<object>} modulos
 * @returns {string[]} Errores encontrados, vacío cuando el registro es válido.
 */
export function validarRegistroModulos(modulos = REGISTRO_MODULOS) {
  const errores = []
  if (!Array.isArray(modulos)) return ['El registro de módulos debe ser un arreglo.']

  const identificadores = new Set()
  const rutas = new Set()
  const diccionarios = [
    ['es-MX', mensajesEspanol],
    ['en-US', mensajesIngles],
  ]

  modulos.forEach((modulo, indice) => {
    const prefijo = `Módulo ${indice + 1}`
    if (!modulo || typeof modulo !== 'object' || Array.isArray(modulo)) {
      errores.push(`${prefijo}: los metadatos deben ser un objeto.`)
      return
    }

    agregarErrorSi(typeof modulo.id !== 'string' || !modulo.id.trim(), errores, `${prefijo}: falta un identificador válido.`)
    if (typeof modulo.id === 'string' && modulo.id.trim()) {
      agregarErrorSi(identificadores.has(modulo.id), errores, `Identificador duplicado: ${modulo.id}.`)
      identificadores.add(modulo.id)
    }

    agregarErrorSi(typeof modulo.claveTitulo !== 'string' || !modulo.claveTitulo.trim(), errores, `${prefijo}: falta la clave de título.`)
    if (typeof modulo.claveTitulo === 'string' && modulo.claveTitulo.trim()) {
      diccionarios.forEach(([idioma, diccionario]) => {
        const titulo = obtenerValor(diccionario, modulo.claveTitulo)
        agregarErrorSi(typeof titulo !== 'string' || !titulo.trim(), errores, `${prefijo}: clave de traducción inválida para ${idioma}: ${modulo.claveTitulo}.`)
      })
    }

    agregarErrorSi(!existeIconoSemantico(modulo.icono), errores, `${prefijo}: icono semántico inexistente: ${String(modulo.icono)}.`)

    const rutaValida = modulo.rutaBase === null || (
      typeof modulo.rutaBase === 'string' &&
      modulo.rutaBase.startsWith('/') &&
      (modulo.rutaBase === '/' || !modulo.rutaBase.endsWith('/'))
    )
    agregarErrorSi(!rutaValida, errores, `${prefijo}: ruta base inválida.`)
    if (typeof modulo.rutaBase === 'string' && modulo.rutaBase) {
      agregarErrorSi(rutas.has(modulo.rutaBase), errores, `Ruta base duplicada: ${modulo.rutaBase}.`)
      rutas.add(modulo.rutaBase)
    }

    agregarErrorSi(!GRUPOS_MODULOS.includes(modulo.grupo), errores, `${prefijo}: grupo inexistente: ${String(modulo.grupo)}.`)
    agregarErrorSi(!TIPOS_MODULO.includes(modulo.tipo), errores, `${prefijo}: tipo inválido: ${String(modulo.tipo)}.`)
    agregarErrorSi(!ESTADOS_IMPLEMENTACION.includes(modulo.estadoImplementacion), errores, `${prefijo}: estado de implementación inválido: ${String(modulo.estadoImplementacion)}.`)
    agregarErrorSi(!ALCANCES_EMPRESARIALES.includes(modulo.alcanceEmpresarial), errores, `${prefijo}: alcance empresarial inválido.`)
    agregarErrorSi(!Number.isInteger(modulo.orden) || modulo.orden < 0, errores, `${prefijo}: el orden debe ser un entero no negativo.`)
    agregarErrorSi(typeof modulo.mostrarEnMenu !== 'boolean', errores, `${prefijo}: mostrarEnMenu debe ser booleano.`)
    agregarErrorSi(typeof modulo.requiereAutenticacion !== 'boolean', errores, `${prefijo}: requiereAutenticacion debe ser booleano.`)
    agregarErrorSi(typeof modulo.requiereEmpresa !== 'boolean', errores, `${prefijo}: requiereEmpresa debe ser booleano.`)
  })

  for (const [idioma, diccionario] of diccionarios) {
    GRUPOS_MODULOS.forEach((grupo) => {
      const clave = `modulos.grupos.${grupo}`
      const titulo = obtenerValor(diccionario, clave)
      agregarErrorSi(typeof titulo !== 'string' || !titulo.trim(), errores, `Falta la traducción ${idioma}: ${clave}.`)
    })
    ESTADOS_IMPLEMENTACION.forEach((estado) => {
      const clave = `modulos.estadosImplementacion.${estado}`
      const titulo = obtenerValor(diccionario, clave)
      agregarErrorSi(typeof titulo !== 'string' || !titulo.trim(), errores, `Falta la traducción ${idioma}: ${clave}.`)
    })
  }

  return errores
}

/** Devuelve una copia ordenada del registro; sus objetos de metadatos son inmutables. */
export function obtenerModulos() {
  return [...REGISTRO_MODULOS].sort(compararOrden)
}

/** Devuelve los metadatos inmutables del identificador o undefined si no existe. */
export function obtenerModuloPorId(id) {
  if (typeof id !== 'string') return undefined
  return REGISTRO_MODULOS.find((modulo) => modulo.id === id)
}

/** Filtra por grupo de navegación sin modificar el registro original. */
export function obtenerModulosPorGrupo(grupo) {
  if (!GRUPOS_MODULOS.includes(grupo)) return []
  return obtenerModulos().filter((modulo) => modulo.grupo === grupo)
}

/** Filtra por tipo declarado de módulo. */
export function obtenerModulosPorTipo(tipo) {
  if (!TIPOS_MODULO.includes(tipo)) return []
  return obtenerModulos().filter((modulo) => modulo.tipo === tipo)
}

/** Filtra por estado de implementación declarado. */
export function obtenerModulosPorEstado(estado) {
  if (!ESTADOS_IMPLEMENTACION.includes(estado)) return []
  return obtenerModulos().filter((modulo) => modulo.estadoImplementacion === estado)
}

/**
 * Devuelve módulos previstos para el menú futuro; no indica disponibilidad ni autorización.
 */
export function obtenerModulosNavegables() {
  return obtenerModulos().filter((modulo) => modulo.mostrarEnMenu && typeof modulo.rutaBase === 'string')
}

/** Indica si el identificador está declarado en el registro. */
export function existeModulo(id) {
  return obtenerModuloPorId(id) !== undefined
}
