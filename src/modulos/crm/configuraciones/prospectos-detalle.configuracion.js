const campos = [
  ['id', 'id', 'general'], ['nombre', 'nombre', 'general'], ['empresaComercial', 'empresa', 'general'],
  ['datosContacto.correoElectronico', 'correo', 'general'], ['datosContacto.telefono', 'telefono', 'general'],
  ['categoriaInteres', 'categoria', 'interes'], ['productoServicioSolicitado', 'producto', 'interes'], ['origenComercial', 'origen', 'interes'],
  ['presupuestoEstimado', 'presupuesto', 'presupuesto'],
  ['estado', 'estado', 'gestion'], ['calificacionComercial', 'calificacion', 'gestion'], ['ejecutivoAsignado', 'ejecutivo', 'gestion'], ['fechaProximoSeguimiento', 'seguimiento', 'gestion'], ['observaciones', 'observaciones', 'gestion'],
  ['metadatos.creadoEn', 'creadoEn', 'gestion'], ['metadatos.actualizadoEn', 'actualizadoEn', 'gestion'],
]
export const prospectosDetalle = Object.freeze({
  columnas: 2,
  secciones: Object.freeze([
    { id: 'general', claveTitulo: 'crm.prospectos.formulario.general', orden: 10 },
    { id: 'interes', claveTitulo: 'crm.prospectos.formulario.interes', orden: 20 },
    { id: 'presupuesto', claveTitulo: 'crm.prospectos.formulario.presupuesto', orden: 30 },
    { id: 'gestion', claveTitulo: 'crm.prospectos.formulario.gestion', orden: 40 },
  ]),
  campos: Object.freeze([
    { id: 'lineaNegocioId', campo: 'lineaNegocioId', claveEtiqueta: 'crm.clasificacion.linea', seccion: 'interes' },
    { id: 'solicitudComercialId', campo: 'solicitudComercialId', claveEtiqueta: 'crm.clasificacion.solicitud', seccion: 'interes' },
    ...campos.map(([id, campo, seccion]) => ({ id, campo, claveEtiqueta: `crm.prospectos.campos.${campo}`, seccion })),
  ]),
})
