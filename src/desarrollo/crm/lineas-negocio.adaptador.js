import {
  LineaNegocioActualizacionParcialSchema,
  LineaNegocioCreacionSchema,
  LineaNegocioDesactivacionSchema,
  LineaNegocioLecturaSchema,
} from '@/modulos/crm/contratos/lineas-negocio.contratos'

const instanteDemo = '2026-01-15T12:00:00.000Z'
const catalogoInicial = Object.freeze([
  ['renta-aviones', 'Renta de aviones', 'Servicios aéreos', 10],
  ['renta-helicopteros', 'Renta de helicópteros', 'Servicios aéreos', 20],
  ['carga-aerea', 'Carga aérea', 'Servicios aéreos', 30],
  ['venta-aviones', 'Venta de aviones', 'Venta de aeronaves', 40],
  ['venta-helicopteros', 'Venta de helicópteros', 'Venta de aeronaves', 50],
  ['venta-partes-aviacion', 'Venta de partes de aviación', 'Partes y motores', 60],
  ['venta-motores', 'Venta de motores', 'Partes y motores', 70],
  ['renta-motores', 'Renta de motores', 'Partes y motores', 80],
  ['villas-lujo', 'Villas de lujo', 'Servicios de lujo', 90],
  ['yates', 'Yates', 'Servicios de lujo', 100],
  ['concierge', 'Concierge', 'Servicios de lujo', 110],
])
const almacenes = new Map()
const secuencias = new Map()

function revisar(contexto, signal) {
  if (!contexto?.empresaId || !contexto?.sucursalId) throw new Error('Se requiere empresa y sucursal activas para el catálogo local.')
  if (signal?.aborted) {
    const error = new Error('Consulta local cancelada.')
    error.name = 'AbortError'
    throw error
  }
}

function obtener(contexto) {
  const empresaId = String(contexto.empresaId)
  if (!almacenes.has(empresaId)) {
    const registros = catalogoInicial.map(([codigo, nombre, grupo, orden], indice) => LineaNegocioLecturaSchema.parse({
      id: `demo-linea-negocio-${indice + 1}`,
      empresaId: contexto.empresaId,
      codigo,
      nombre,
      descripcion: null,
      grupo,
      activo: true,
      orden,
      metadatos: { creadoEn: instanteDemo, actualizadoEn: instanteDemo },
    }))
    almacenes.set(empresaId, registros)
    secuencias.set(empresaId, registros.length)
  }
  return almacenes.get(empresaId)
}

function noEncontrado() {
  return Object.assign(new Error('La línea de negocio no existe en este contexto empresarial.'), {
    api: { tipo: 'noEncontrado', estado: 404, claveMensaje: 'errores.api.recursoNoEncontrado', erroresCampos: {} },
  })
}

function coincidirFiltro(registro, filtros = {}) {
  return Object.entries(filtros).every(([campo, valor]) => {
    if (campo === 'activo') return registro.activo === Boolean(valor)
    return String(registro[campo] ?? '').toLocaleLowerCase() === String(valor ?? '').toLocaleLowerCase()
  })
}

export const lineasNegocioDemostracionAdaptador = Object.freeze({
  async listar(contexto, parametros = {}, { signal } = {}) {
    revisar(contexto, signal)
    let registros = obtener(contexto).filter((registro) => {
      const busqueda = String(parametros.search ?? '').trim().toLocaleLowerCase()
      const texto = `${registro.codigo} ${registro.nombre} ${registro.descripcion ?? ''} ${registro.grupo}`.toLocaleLowerCase()
      return (!busqueda || texto.includes(busqueda)) && coincidirFiltro(registro, parametros.filter)
    })
    for (const parte of String(parametros.sort ?? '').split(',').filter(Boolean).reverse()) {
      const descendente = parte.startsWith('-')
      const campo = descendente ? parte.slice(1) : parte
      if (!['codigo', 'nombre', 'grupo', 'orden'].includes(campo)) continue
      registros = [...registros].sort((a, b) => {
        const comparacion = typeof a[campo] === 'number' ? a[campo] - b[campo]
          : String(a[campo] ?? '').localeCompare(String(b[campo] ?? ''), 'es', { sensitivity: 'base' })
        return comparacion * (descendente ? -1 : 1)
      })
    }
    const total = registros.length
    const porPagina = Math.max(1, Math.min(Number(parametros.per_page) || 25, 100))
    const ultimaPagina = Math.max(1, Math.ceil(total / porPagina))
    const paginaActual = Math.min(Math.max(1, Number(parametros.page) || 1), ultimaPagina)
    const datos = registros.slice((paginaActual - 1) * porPagina, paginaActual * porPagina).map((registro) => structuredClone(registro))
    revisar(contexto, signal)
    return { datos, estado: 200, paginacion: { tipo: 'completa', paginaActual, porPagina, total, ultimaPagina, tieneAnterior: paginaActual > 1, tieneSiguiente: paginaActual < ultimaPagina, desde: total ? (paginaActual - 1) * porPagina + 1 : 0, hasta: Math.min(paginaActual * porPagina, total) } }
  },
  async consultar(contexto, id, { signal } = {}) {
    revisar(contexto, signal)
    const registro = obtener(contexto).find((elemento) => String(elemento.id) === String(id))
    if (!registro) throw noEncontrado()
    return { datos: structuredClone(registro), estado: 200 }
  },
  async crear(contexto, valores, { signal } = {}) {
    revisar(contexto, signal)
    const datos = LineaNegocioCreacionSchema.parse(valores)
    const empresaId = String(contexto.empresaId)
    const secuencia = (secuencias.get(empresaId) ?? catalogoInicial.length) + 1
    secuencias.set(empresaId, secuencia)
    const registro = LineaNegocioLecturaSchema.parse({
      ...datos,
      id: `demo-linea-negocio-${secuencia}`,
      empresaId: contexto.empresaId,
      metadatos: { creadoEn: instanteDemo, actualizadoEn: instanteDemo },
    })
    obtener(contexto).push(registro)
    return { datos: structuredClone(registro), estado: 201 }
  },
  async actualizar(contexto, id, valores, { signal } = {}) {
    revisar(contexto, signal)
    const cambios = LineaNegocioActualizacionParcialSchema.parse(valores)
    const registros = obtener(contexto)
    const indice = registros.findIndex((elemento) => String(elemento.id) === String(id))
    if (indice < 0) throw noEncontrado()
    const actual = registros[indice]
    const registro = LineaNegocioLecturaSchema.parse({
      ...actual,
      ...cambios,
      activo: actual.activo,
      empresaId: actual.empresaId,
      id: actual.id,
      metadatos: { ...actual.metadatos, actualizadoEn: instanteDemo },
    })
    registros[indice] = registro
    return { datos: structuredClone(registro), estado: 200 }
  },
  async desactivar(contexto, id, opciones = {}) {
    revisar(contexto, opciones.signal)
    const cambios = LineaNegocioDesactivacionSchema.parse({ activo: false })
    const registros = obtener(contexto)
    const indice = registros.findIndex((elemento) => String(elemento.id) === String(id))
    if (indice < 0) throw noEncontrado()
    const actual = registros[indice]
    const registro = LineaNegocioLecturaSchema.parse({
      ...actual,
      ...cambios,
      metadatos: { ...actual.metadatos, actualizadoEn: instanteDemo },
    })
    registros[indice] = registro
    return { datos: structuredClone(registro), estado: 200 }
  },
})

export function leerLineasParaReportes(contexto) {
  revisar(contexto)
  return [...obtener(contexto)].map(({ id, nombre }) => ({ id: String(id), nombre }))
}
