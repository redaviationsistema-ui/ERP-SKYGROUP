import { moduloCrm } from '../modulo'
import {
  LineaNegocioActualizacionParcialSchema,
  LineaNegocioActualizacionSchema,
  LineaNegocioCreacionSchema,
  LineaNegocioDesactivacionSchema,
  LineaNegocioLecturaSchema,
} from '../contratos/lineas-negocio.contratos'

export const PERMISOS_LINEAS_NEGOCIO = Object.freeze({
  consultar: 'crm.lineas-negocio.consultar',
  crear: 'crm.lineas-negocio.crear',
  editar: 'crm.lineas-negocio.editar',
  desactivar: 'crm.lineas-negocio.desactivar',
})

const requisito = (permiso) => Object.freeze({ permiso, alcanceEmpresarial: 'empresa', requiereContextoEmpresarial: true })
const operaciones = Object.freeze(['listar', 'consultar', 'crear', 'actualizarParcial'])

export const RECURSO_LINEAS_NEGOCIO = Object.freeze({
  id: 'lineas-negocio',
  endpoint: null,
  operaciones,
  respuestas: Object.freeze({ listar: 'automatica', consultar: 'automatica', crear: 'automatica', actualizarParcial: 'automatica' }),
  requisitosLectura: requisito(PERMISOS_LINEAS_NEGOCIO.consultar),
  requisitosPorOperacion: Object.freeze({
    crear: requisito(PERMISOS_LINEAS_NEGOCIO.crear),
    actualizarParcial: requisito(PERMISOS_LINEAS_NEGOCIO.editar),
  }),
  esquemas: Object.freeze({
    registro: LineaNegocioLecturaSchema,
    crear: LineaNegocioCreacionSchema,
    actualizar: LineaNegocioActualizacionSchema,
    actualizarParcial: LineaNegocioActualizacionParcialSchema,
  }),
  serializarFiltros: null,
  paginacion: Object.freeze({ modo: 'contratoCompartido', adaptador: null }),
})

export const RECURSO_DESACTIVACION_LINEA_NEGOCIO = Object.freeze({
  ...RECURSO_LINEAS_NEGOCIO,
  id: 'lineas-negocio.desactivar',
  operaciones: Object.freeze(['actualizarParcial']),
  requisitosPorOperacion: Object.freeze({ actualizarParcial: requisito(PERMISOS_LINEAS_NEGOCIO.desactivar) }),
  esquemas: Object.freeze({
    ...RECURSO_LINEAS_NEGOCIO.esquemas,
    actualizarParcial: LineaNegocioDesactivacionSchema,
  }),
})

export const lineasNegocioFiltros = Object.freeze([
  { identificador: 'grupo', campo: 'grupo', tipo: 'texto', operador: 'igual' },
  { identificador: 'activo', campo: 'activo', tipo: 'booleano', operador: 'igual' },
])

export const lineasNegocioListado = Object.freeze({
  columnas: Object.freeze([
    { identificador: 'codigo', campo: 'codigo', claveTitulo: 'crm.lineasNegocio.campos.codigo', ordenable: true },
    { identificador: 'nombre', campo: 'nombre', claveTitulo: 'crm.lineasNegocio.campos.nombre', ordenable: true },
    { identificador: 'grupo', campo: 'grupo', claveTitulo: 'crm.lineasNegocio.campos.grupo', ordenable: true },
    { identificador: 'orden', campo: 'orden', claveTitulo: 'crm.lineasNegocio.campos.orden', ordenable: true },
    { identificador: 'activo', campo: 'activo', claveTitulo: 'crm.lineasNegocio.campos.activo' },
  ]),
})

export const lineasNegocioFormulario = Object.freeze({
  columnas: 2,
  secciones: Object.freeze([
    { id: 'general', claveTitulo: 'crm.lineasNegocio.formulario.general', orden: 10, columnas: 2 },
  ]),
  campos: Object.freeze([
    { id: 'codigo', ruta: 'codigo', claveEtiqueta: 'crm.lineasNegocio.campos.codigo', tipo: 'texto', seccion: 'general', obligatorio: true },
    { id: 'nombre', ruta: 'nombre', claveEtiqueta: 'crm.lineasNegocio.campos.nombre', tipo: 'texto', seccion: 'general', obligatorio: true },
    { id: 'grupo', ruta: 'grupo', claveEtiqueta: 'crm.lineasNegocio.campos.grupo', tipo: 'texto', seccion: 'general', obligatorio: true },
    { id: 'orden', ruta: 'orden', claveEtiqueta: 'crm.lineasNegocio.campos.orden', tipo: 'numero', seccion: 'general', obligatorio: true, propiedades: { minimo: 0, maximo: 100000, paso: 1, decimalesMinimos: 0, decimalesMaximos: 0 } },
    { id: 'descripcion', ruta: 'descripcion', claveEtiqueta: 'crm.lineasNegocio.campos.descripcion', tipo: 'areaTexto', seccion: 'general', propiedades: { filas: 3, longitudMaxima: 600 } },
  ]),
})

export const lineasNegocioDetalle = Object.freeze({
  columnas: 2,
  secciones: Object.freeze([
    { id: 'general', claveTitulo: 'crm.lineasNegocio.formulario.general', orden: 10 },
    { id: 'contexto', claveTitulo: 'crm.lineasNegocio.formulario.contexto', orden: 20 },
  ]),
  campos: Object.freeze([
    ['id', 'id', 'contexto'], ['empresaId', 'empresa', 'contexto'],
    ['codigo', 'codigo', 'general'], ['nombre', 'nombre', 'general'],
    ['descripcion', 'descripcion', 'general'], ['grupo', 'grupo', 'general'],
    ['orden', 'orden', 'general'], ['activo', 'activo', 'general'],
    ['metadatos.creadoEn', 'creadoEn', 'contexto'], ['metadatos.actualizadoEn', 'actualizadoEn', 'contexto'],
  ].map(([id, campo, seccion]) => ({ id, campo, claveEtiqueta: `crm.lineasNegocio.campos.${campo}`, seccion }))),
})

export const requisitoModuloLineasNegocio = Object.freeze({
  ...requisito(PERMISOS_LINEAS_NEGOCIO.consultar),
  moduloId: moduloCrm.id,
})
