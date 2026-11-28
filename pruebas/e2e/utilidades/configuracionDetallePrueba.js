export const configuracionDetalle = {
  columnas: 2,
  secciones: [
    { id: 'general', claveTitulo: 'formulario.datosGenerales', columnas: 2 },
    { id: 'comercial', claveTitulo: 'formulario.informacionAdicional', columnas: 2 },
  ],
  campos: [
    { id: 'nombre', campo: 'nombre', claveEtiqueta: 'formulario.nombre', tipo: 'texto', seccion: 'general', orden: 1 },
    { id: 'cantidad', campo: 'cantidad', claveEtiqueta: 'tabla.cantidad', tipo: 'numero', seccion: 'general', orden: 2 },
    { id: 'activo', campo: 'activo', claveEtiqueta: 'formulario.estado', tipo: 'booleano', seccion: 'general', orden: 3 },
    { id: 'importe', campo: 'importe', claveEtiqueta: 'tabla.importe', tipo: 'moneda', seccion: 'comercial', orden: 4, formato: { moneda: 'MXN' } },
    { id: 'fecha', campo: 'fecha', claveEtiqueta: 'tabla.fecha', tipo: 'fecha', seccion: 'comercial', orden: 5 },
    { id: 'interno', campo: 'interno', etiqueta: 'Dato interno', tipo: 'texto', seccion: 'comercial', orden: 6, sensible: true },
  ],
}
