const secciones = Object.freeze([
  { id: 'general', claveTitulo: 'crm.prospectos.formulario.general', orden: 10, columnas: 2 },
  { id: 'interes', claveTitulo: 'crm.prospectos.formulario.interes', orden: 20, columnas: 2 },
  { id: 'presupuesto', claveTitulo: 'crm.prospectos.formulario.presupuesto', orden: 30, columnas: 2 },
  { id: 'gestion', claveTitulo: 'crm.prospectos.formulario.gestion', orden: 40, columnas: 2 },
])
const campo = (id, ruta, clave, seccion = 'general', opciones = {}) => ({ id, ruta, claveEtiqueta: `crm.prospectos.campos.${clave}`, tipo: 'texto', seccion, ...opciones })

export function crearConfiguracionFormularioProspecto(relaciones) {
  return {
    columnas: 2,
    secciones,
    campos: [
      campo('nombre', 'nombre', 'nombre', 'general', { obligatorio: true }),
      { id: 'empresa', ruta: 'empresaComercial', claveEtiqueta: 'crm.prospectos.campos.empresa', tipo: 'selector', seccion: 'general', opciones: () => relaciones.opcionesEmpresas.value, deshabilitado: () => !relaciones.disponibleEmpresas.value, propiedades: { permitirLimpiar: true, filtrable: true } },
      campo('correo', 'datosContacto.correoElectronico', 'correo', 'general', { propiedades: { tipo: 'email', autocomplete: 'email' } }),
      campo('telefono', 'datosContacto.telefono', 'telefono', 'general', { propiedades: { tipo: 'tel', autocomplete: 'tel' } }),
      campo('categoria', 'categoriaInteres', 'categoria', 'interes'),
      campo('producto', 'productoServicioSolicitado', 'producto', 'interes'),
      campo('origen', 'origenComercial', 'origen', 'interes'),
      campo('presupuesto', 'presupuestoEstimado', 'presupuesto', 'presupuesto', { tipo: 'personalizado', columnas: 2 }),
      campo('estado', 'estado', 'estado', 'gestion'),
      campo('calificacion', 'calificacionComercial', 'calificacion', 'gestion'),
      { id: 'ejecutivo', ruta: 'ejecutivoAsignado', claveEtiqueta: 'crm.prospectos.campos.ejecutivo', tipo: 'selector', seccion: 'gestion', opciones: () => [], deshabilitado: true, propiedades: { permitirLimpiar: true } },
      campo('seguimiento', 'fechaProximoSeguimiento', 'seguimiento', 'gestion', { tipo: 'fecha' }),
      campo('observaciones', 'observaciones', 'observaciones', 'gestion', { tipo: 'areaTexto', columnas: 2, propiedades: { filas: 4 } }),
    ],
  }
}
