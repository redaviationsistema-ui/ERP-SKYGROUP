export const prospectosListado = Object.freeze({
  columnas: Object.freeze([
    { identificador: 'lineaNegocio', campo: 'lineaNegocioId', claveTitulo: 'crm.clasificacion.linea' },
    { identificador: 'id', campo: 'id', claveTitulo: 'crm.prospectos.campos.id', ordenable: true },
    { identificador: 'nombre', campo: 'nombre', claveTitulo: 'crm.prospectos.campos.nombre', ordenable: true },
    { identificador: 'empresa', campo: 'empresaComercial.nombre', claveTitulo: 'crm.prospectos.campos.empresa' },
    { identificador: 'correo', campo: 'datosContacto.correoElectronico', claveTitulo: 'crm.prospectos.campos.correo' },
    { identificador: 'telefono', campo: 'datosContacto.telefono', claveTitulo: 'crm.prospectos.campos.telefono' },
    { identificador: 'origen', campo: 'origenComercial', claveTitulo: 'crm.prospectos.campos.origen' },
    { identificador: 'categoria', campo: 'categoriaInteres', claveTitulo: 'crm.prospectos.campos.categoria' },
    { identificador: 'producto', campo: 'productoServicioSolicitado', claveTitulo: 'crm.prospectos.campos.producto' },
    { identificador: 'presupuesto', campo: 'presupuestoEstimado.valor', claveTitulo: 'crm.prospectos.campos.presupuesto' },
    { identificador: 'calificacion', campo: 'calificacionComercial', claveTitulo: 'crm.prospectos.campos.calificacion' },
    { identificador: 'estado', campo: 'estado', claveTitulo: 'crm.prospectos.campos.estado' },
    { identificador: 'ejecutivo', campo: 'ejecutivoAsignado.nombre', claveTitulo: 'crm.prospectos.campos.ejecutivo' },
    { identificador: 'seguimiento', campo: 'fechaProximoSeguimiento', claveTitulo: 'crm.prospectos.campos.seguimiento' },
  ]),
})
