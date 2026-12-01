import { ParteInventarioSchema } from '@/modulos/inventario/contratos/inventario.contratos'
import { CAMPOS_ORDEN_PARTES, REFERENCIAS_PARTES } from '@/modulos/inventario/configuraciones/partes-inventario.configuracion'
import { IDENTIFICADOR_EMPRESA_DEMOSTRACION, IDENTIFICADOR_SUCURSAL_DEMOSTRACION } from '../demostracion.configuracion'

const semillas = [
  {
    id: 'demo-parte-1', numeroParte: 'SG-DEMO-PN-001', descripcion: 'Panel sintético de demostración',
    fabricanteId: 'demo-fabricante-historico', referenciasAlternativas: ['SG-DEMO-ALT-001'],
    origen: { sistema: 'demostracion-sintetica', identificador: 'DEMO-ORIGEN-01', folio: 'DEMO-FOLIO-01' },
  },
  { id: 'demo-parte-2', numeroParte: 'SG-DEMO-PN-001', descripcion: 'Registro sintético independiente' },
  { id: 'demo-parte-3', numeroParte: 'SG-DEMO-PN-002', descripcion: 'Registro sintético inactivo', activo: false },
]
const instanteSemilla = '2026-11-30T12:00:00Z'
const almacenes = new Map()
let generacion

function obtener({ generacionSesion, empresaId, sucursalId }) {
  if (generacion !== generacionSesion) {
    almacenes.clear()
    generacion = generacionSesion
  }
  const clave = JSON.stringify([String(empresaId), String(sucursalId)])
  if (!almacenes.has(clave)) {
    const iniciales = empresaId === IDENTIFICADOR_EMPRESA_DEMOSTRACION && sucursalId === IDENTIFICADOR_SUCURSAL_DEMOSTRACION ? semillas : []
    almacenes.set(clave, iniciales.map((semilla) => ParteInventarioSchema.parse({
      empresaId, sucursalId, activo: true, creadoEn: instanteSemilla, actualizadoEn: instanteSemilla, ...semilla,
    })))
  }
  return almacenes.get(clave)
}

function buscar(registros, id) {
  const registro = registros.find((parte) => String(parte.id) === String(id))
  if (!registro) throw Object.assign(new Error('Parte ausente en este contexto.'), {
    api: { tipo: 'noEncontrado', estado: 404, claveMensaje: 'errores.api.recursoNoEncontrado' },
  })
  return registro
}

function revisarReferencias(datos, actual) {
  const invalidas = Object.keys(REFERENCIAS_PARTES).filter((campo) =>
    Object.hasOwn(datos, campo) && (datos[campo] ?? null) !== (actual?.[campo] ?? null))
  if (invalidas.length) throw Object.assign(new Error('La referencia no está autorizada.'), {
    api: {
      tipo: 'validacion', estado: 422, claveMensaje: 'inventario.partes.referenciasNoDisponibles',
      erroresCampos: Object.fromEntries(invalidas.map((campo) => [campo, ['inventario.partes.referenciasNoDisponibles']])),
    },
  })
}

const normalizar = (valor) => String(valor ?? '').trim().toLocaleLowerCase()
const copia = (datos, estado = 200) => ({ datos: structuredClone(datos), estado })

export const partesDemostracionAdaptador = Object.freeze({
  listar(contexto, parametros = {}) {
    const busqueda = normalizar(parametros.search)
    const registros = obtener(contexto).filter((registro) => {
      const texto = normalizar([registro.numeroParte, registro.descripcion, ...(registro.referenciasAlternativas ?? [])].join(' '))
      return texto.includes(busqueda) && Object.entries(parametros.filter ?? {}).every(([campo, valor]) => {
        if (campo === 'activo') return String(registro.activo) === String(valor)
        return Object.hasOwn(REFERENCIAS_PARTES, campo) && registro[campo] != null && String(registro[campo]) === String(valor)
      })
    })
    for (const orden of String(parametros.sort ?? '').split(',').reverse()) {
      const campo = orden.replace(/^-/, '')
      if (!CAMPOS_ORDEN_PARTES.includes(campo)) continue
      const direccion = orden.startsWith('-') ? -1 : 1
      registros.sort((a, b) => direccion * normalizar(a[campo]).localeCompare(normalizar(b[campo])))
    }
    const total = registros.length
    const porPagina = Math.min(100, Math.max(1, Math.trunc(Number(parametros.per_page)) || 10))
    const ultimaPagina = Math.max(1, Math.ceil(total / porPagina))
    const paginaActual = Math.min(ultimaPagina, Math.max(1, Math.trunc(Number(parametros.page)) || 1))
    const inicio = (paginaActual - 1) * porPagina
    return {
      ...copia(registros.slice(inicio, inicio + porPagina)),
      paginacion: {
        tipo: 'completa', paginaActual, porPagina, total, ultimaPagina,
        tieneAnterior: paginaActual > 1, tieneSiguiente: paginaActual < ultimaPagina,
        desde: total ? inicio + 1 : 0, hasta: Math.min(inicio + porPagina, total),
      },
    }
  },
  consultar(contexto, id) {
    const registros = obtener(contexto)
    const registro = buscar(registros, id)
    const coincidencias = registros.some((otra) => otra !== registro && normalizar(otra.numeroParte) === normalizar(registro.numeroParte))
    return { ...copia(registro), coincidencias }
  },
  crear(contexto, datos) {
    revisarReferencias(datos)
    const instante = new Date().toISOString()
    const registro = ParteInventarioSchema.parse({
      ...datos, id: crypto.randomUUID(), empresaId: contexto.empresaId, sucursalId: contexto.sucursalId,
      activo: true, creadoEn: instante, actualizadoEn: instante,
    })
    obtener(contexto).push(registro)
    return copia(registro, 201)
  },
  actualizarParcial(contexto, id, datos) {
    const registros = obtener(contexto)
    const actual = buscar(registros, id)
    revisarReferencias(datos, actual)
    const registro = ParteInventarioSchema.parse({ ...actual, ...datos, actualizadoEn: new Date().toISOString() })
    registros[registros.indexOf(actual)] = registro
    return copia(registro)
  },
  desactivar(contexto, id) {
    const registros = obtener(contexto)
    const actual = buscar(registros, id)
    if (actual.activo === false) return copia(actual)
    const registro = ParteInventarioSchema.parse({ ...actual, activo: false, actualizadoEn: new Date().toISOString() })
    registros[registros.indexOf(actual)] = registro
    return copia(registro)
  },
})
