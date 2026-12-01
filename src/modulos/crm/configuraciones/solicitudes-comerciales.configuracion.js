import {
  SolicitudComercialActualizacionParcialSchema,
  SolicitudComercialActualizacionSchema,
  SolicitudComercialCreacionSchema,
  SolicitudComercialLecturaSchema,
} from '../contratos/solicitudes-comerciales.contratos'

export const PERMISOS_SOLICITUDES_COMERCIALES = Object.freeze({
  consultar: 'crm.solicitudes-comerciales.consultar',
  crear: 'crm.solicitudes-comerciales.crear',
  editar: 'crm.solicitudes-comerciales.editar',
})
const requisito = (permiso) => Object.freeze({ permiso, alcanceEmpresarial: 'empresa', requiereContextoEmpresarial: true })

export const RECURSO_SOLICITUDES_COMERCIALES = Object.freeze({
  id: 'solicitudes-comerciales', endpoint: null,
  operaciones: Object.freeze(['listar', 'consultar', 'crear', 'actualizarParcial']),
  respuestas: Object.freeze({ listar: 'automatica', consultar: 'automatica', crear: 'automatica', actualizarParcial: 'automatica' }),
  requisitosLectura: requisito(PERMISOS_SOLICITUDES_COMERCIALES.consultar),
  requisitosPorOperacion: Object.freeze({
    crear: requisito(PERMISOS_SOLICITUDES_COMERCIALES.crear),
    actualizarParcial: requisito(PERMISOS_SOLICITUDES_COMERCIALES.editar),
  }),
  esquemas: Object.freeze({ registro: SolicitudComercialLecturaSchema, crear: SolicitudComercialCreacionSchema, actualizar: SolicitudComercialActualizacionSchema, actualizarParcial: SolicitudComercialActualizacionParcialSchema }),
  serializarFiltros: null,
  paginacion: Object.freeze({ modo: 'contratoCompartido', adaptador: null }),
})

export const PERMISOS_SOLICITUDES_WEB = Object.freeze({ consultar: PERMISOS_SOLICITUDES_COMERCIALES.consultar })

export const solicitudesComercialesFiltros = Object.freeze([
  { identificador: 'canal', campo: 'canal', tipo: 'seleccion', operador: 'igual' },
  { identificador: 'estadoAtencion', campo: 'estadoAtencion', tipo: 'seleccion', operador: 'igual' },
  { identificador: 'prioridad', campo: 'prioridad', tipo: 'seleccion', operador: 'igual' },
  { identificador: 'lineaNegocioId', campo: 'lineaNegocioId', tipo: 'seleccion', operador: 'igual' },
])

export const solicitudesComercialesListado = Object.freeze({ columnas: Object.freeze([
  { identificador: 'folio', campo: 'folio', claveTitulo: 'crm.solicitudesComerciales.campos.folio', ordenable: true },
  { identificador: 'asunto', campo: 'asunto', claveTitulo: 'crm.solicitudesComerciales.campos.asunto', ordenable: true },
  { identificador: 'interesado', campo: 'interesado.nombre', claveTitulo: 'crm.solicitudesComerciales.campos.interesado', ordenable: true },
  { identificador: 'canal', campo: 'canal', claveTitulo: 'crm.solicitudesComerciales.campos.canal', ordenable: true },
  { identificador: 'estado', campo: 'estadoAtencion', claveTitulo: 'crm.solicitudesComerciales.campos.estadoAtencion', ordenable: true },
  { identificador: 'prioridad', campo: 'prioridad', claveTitulo: 'crm.solicitudesComerciales.campos.prioridad', ordenable: true },
]) })

export const solicitudesComercialesFormulario = Object.freeze({
  columnas: 2,
  secciones: Object.freeze([
    { id: 'solicitud', claveTitulo: 'crm.solicitudesComerciales.formulario.solicitud', orden: 10, columnas: 2 },
    { id: 'interesado', claveTitulo: 'crm.solicitudesComerciales.formulario.interesado', orden: 20, columnas: 2 },
    { id: 'atencion', claveTitulo: 'crm.solicitudesComerciales.formulario.atencion', orden: 30, columnas: 2 },
    { id: 'relaciones', claveTitulo: 'crm.solicitudesComerciales.formulario.relaciones', orden: 40, columnas: 2 },
  ]),
})

export function crearCamposSolicitudComercial({ opcionesLineas, deshabilitarLinea, traducir }) {
  const campo = (id, ruta, clave, tipo, seccion, extras = {}) => ({ id, ruta, claveEtiqueta: `crm.solicitudesComerciales.campos.${clave}`, tipo, seccion, ...extras })
  return [
    campo('asunto', 'asunto', 'asunto', 'texto', 'solicitud', { obligatorio: true, columnas: 2 }),
    campo('descripcion', 'descripcion', 'descripcion', 'areaTexto', 'solicitud', { columnas: 2, propiedades: { filas: 4 } }),
    { ...campo('linea', 'lineaNegocioId', 'lineaNegocio', 'selector', 'solicitud', { obligatorio: true }), opciones: opcionesLineas, deshabilitado: deshabilitarLinea, propiedades: { filtrable: true } },
    campo('canal', 'canal', 'canal', 'selector', 'solicitud', { opciones: opcionesCanales.map((valor) => ({ valor, etiqueta: traducir(`crm.solicitudesComerciales.opciones.canal.${valor}`) })), obligatorio: true }),
    campo('fuente', 'fuenteOrigen', 'fuenteOrigen', 'texto', 'solicitud'),
    campo('fecha', 'fechaRecepcion', 'fechaRecepcion', 'fecha', 'solicitud', { obligatorio: true }),
    campo('nombre', 'interesado.nombre', 'nombreInteresado', 'texto', 'interesado', { obligatorio: true }),
    campo('empresa', 'interesado.empresa', 'empresaInteresado', 'texto', 'interesado'),
    campo('correo', 'interesado.correo', 'correo', 'texto', 'interesado', { propiedades: { tipo: 'email', autocomplete: 'email' } }),
    campo('telefono', 'interesado.telefono', 'telefono', 'texto', 'interesado', { propiedades: { tipo: 'tel', autocomplete: 'tel' } }),
    campo('estado', 'estadoAtencion', 'estadoAtencion', 'selector', 'atencion', { opciones: opcionesEstados.map((valor) => ({ valor, etiqueta: traducir(`crm.solicitudesComerciales.opciones.estado.${valor}`) })), obligatorio: true }),
    campo('prioridad', 'prioridad', 'prioridad', 'selector', 'atencion', { opciones: opcionesPrioridades.map((valor) => ({ valor, etiqueta: traducir(`crm.solicitudesComerciales.opciones.prioridad.${valor}`) })), obligatorio: true }),
    campo('referenciaExterna', 'referenciaExterna', 'referenciaExterna', 'texto', 'atencion'),
    campo('clienteId', 'clienteId', 'clienteId', 'texto', 'relaciones'),
    campo('prospectoId', 'prospectoId', 'prospectoId', 'texto', 'relaciones'),
    campo('oportunidadId', 'oportunidadId', 'oportunidadId', 'texto', 'relaciones'),
    { ...campo('ejecutivoId', 'ejecutivoId', 'ejecutivo', 'selector', 'relaciones'), opciones: [], deshabilitado: true, propiedades: { permitirLimpiar: true } },
    campo('observaciones', 'observaciones', 'observaciones', 'areaTexto', 'relaciones', { columnas: 2, propiedades: { filas: 3 } }),
  ]
}

export const solicitudesComercialesDetalle = Object.freeze({
  columnas: 2,
  secciones: Object.freeze([
    ...solicitudesComercialesFormulario.secciones,
    { id: 'contexto', claveTitulo: 'crm.solicitudesComerciales.formulario.contexto', orden: 50, columnas: 2 },
  ]),
  campos: Object.freeze([
    ['folio', 'folio', 'contexto'], ['empresaId', 'empresaId', 'contexto'],
    ['referenciaExterna', 'referenciaExterna', 'solicitud'], ['asunto', 'asunto', 'solicitud'],
    ['descripcion', 'descripcion', 'solicitud'], ['lineaNegocioId', 'lineaNegocio', 'solicitud'],
    ['canal', 'canal', 'solicitud'], ['fuenteOrigen', 'fuenteOrigen', 'solicitud'],
    ['fechaRecepcion', 'fechaRecepcion', 'solicitud'],
    ['interesado.nombre', 'nombreInteresado', 'interesado'], ['interesado.empresa', 'empresaInteresado', 'interesado'],
    ['interesado.correo', 'correo', 'interesado'], ['interesado.telefono', 'telefono', 'interesado'],
    ['estadoAtencion', 'estadoAtencion', 'atencion'], ['prioridad', 'prioridad', 'atencion'],
    ['clienteId', 'clienteId', 'relaciones'], ['prospectoId', 'prospectoId', 'relaciones'],
    ['oportunidadId', 'oportunidadId', 'relaciones'], ['ejecutivoId', 'ejecutivo', 'relaciones'],
    ['observaciones', 'observaciones', 'relaciones'], ['metadatos.creadoEn', 'creadoEn', 'contexto'],
    ['metadatos.actualizadoEn', 'actualizadoEn', 'contexto'],
  ].map(([id, campo, seccion]) => ({ id, campo, claveEtiqueta: `crm.solicitudesComerciales.campos.${campo}`, seccion }))),
})

const opcionesCanales = Object.freeze(['web', 'whatsapp', 'correo', 'llamada', 'capturaAdministrativa'])
const opcionesEstados = Object.freeze(['recibida', 'enRevision', 'atendida', 'descartada'])
const opcionesPrioridades = Object.freeze(['baja', 'normal', 'alta', 'urgente'])
