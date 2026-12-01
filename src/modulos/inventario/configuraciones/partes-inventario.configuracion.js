import { RECURSOS_INVENTARIO } from './recursos-inventario.configuracion'

const clave = 'inventario.partes'
const campos = (campo) => `${clave}.campos.${campo}`
export const REQUISITOS_PARTES = RECURSOS_INVENTARIO.partes.requisitosPorOperacion
export const REFERENCIAS_PARTES = Object.freeze({
  fabricanteId: 'fabricantes',
  modeloAeronaveId: 'modelos-aeronaves',
  modeloMotorId: 'modelos-motores',
})
export const CAMPOS_ORDEN_PARTES = Object.freeze(['numeroParte', 'descripcion', 'unidadMedida', 'activo'])
export const COLUMNAS_PARTES = CAMPOS_ORDEN_PARTES.map((campo) => ({
  identificador: campo, campo, claveTitulo: campos(campo), ordenable: true,
}))

export const valoresParte = (parte = {}) => ({
  numeroParte: parte.numeroParte ?? '',
  descripcion: parte.descripcion ?? null,
  unidadMedida: parte.unidadMedida ?? null,
  ...Object.fromEntries(Object.keys(REFERENCIAS_PARTES).map((campo) => [campo, parte[campo] ?? null])),
})

export const filtrosPartes = [
  { identificador: 'activo', campo: 'activo', tipo: 'booleano', operador: 'igual' },
  ...Object.keys(REFERENCIAS_PARTES).map((campo) => ({ identificador: campo, campo, tipo: 'seleccion', operador: 'igual' })),
]

export const configurarFormularioParte = (referencias, formulario) => ({
  columnas: 2,
  secciones: ['tecnica', 'referencias'].map((id, orden) => ({ id, orden, claveTitulo: `${clave}.secciones.${id}` })),
  campos: [
    { id: 'numeroParte', tipo: 'texto', obligatorio: true },
    { id: 'unidadMedida', tipo: 'texto' },
    { id: 'descripcion', tipo: 'areaTexto', propiedades: { filas: 3 } },
  ].map((campo) => ({ ...campo, ruta: campo.id, seccion: 'tecnica', claveEtiqueta: campos(campo.id) })).concat(
    Object.keys(REFERENCIAS_PARTES).map((id) => ({
      id, ruta: id, tipo: 'selector', seccion: 'referencias', claveEtiqueta: campos(id),
      deshabilitado: () => !referencias[id].disponible.value,
      opciones: () => {
        const opciones = referencias[id].opciones.value
        const historico = formulario.valores.value[id]
        return historico == null || opciones.some(({ valor }) => valor === historico)
          ? opciones : [...opciones, { valor: historico, etiqueta: String(historico), deshabilitado: true }]
      },
      propiedades: { filtrable: true, permitirLimpiar: true },
    })),
  ),
})

export const detalleParte = {
  columnas: 2,
  secciones: ['tecnica', 'referencias', 'origen', 'contexto'].map((id, orden) => ({
    id, orden, claveTitulo: `${clave}.secciones.${id}`,
  })),
  campos: Object.entries({
    tecnica: ['numeroParte', 'descripcion', 'unidadMedida', 'activo'],
    referencias: [...Object.keys(REFERENCIAS_PARTES), 'referenciasAlternativas'],
    origen: ['origen.sistema', 'origen.identificador', 'origen.folio'],
    contexto: ['id', 'empresaId', 'sucursalId', 'creadoEn', 'actualizadoEn'],
  }).flatMap(([seccion, lista]) => lista.map((campo) => ({
    id: campo, campo, claveEtiqueta: campos(campo.replace('origen.', '')), seccion,
  }))),
}
