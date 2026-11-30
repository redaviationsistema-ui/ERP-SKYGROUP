export const empresasDetalle = Object.freeze({
  columnas: 2,
  secciones: Object.freeze([
    { id: 'general', claveTitulo: 'crm.empresas.formulario.general', orden: 10 },
    { id: 'contacto', claveTitulo: 'crm.empresas.formulario.contacto', orden: 20 },
    { id: 'direccion', claveTitulo: 'crm.empresas.formulario.direccion', orden: 30 },
    { id: 'gestion', claveTitulo: 'crm.empresas.formulario.gestion', orden: 40 },
    { id: 'relaciones', claveTitulo: 'crm.empresas.relaciones.titulo', orden: 50 },
  ]),
  campos: Object.freeze([
    ['id', 'id', 'general'], ['razonSocial', 'razonSocial', 'general'], ['nombreComercial', 'nombreComercial', 'general'],
    ['identificacionFiscal', 'identificacionFiscal', 'general'], ['pais', 'pais', 'general'],
    ['sectorEmpresarial', 'sector', 'general'], ['estado', 'estado', 'general'],
    ['correoElectronico', 'correo', 'contacto'], ['telefono', 'telefono', 'contacto'], ['sitioWeb', 'sitioWeb', 'contacto'],
    ['direccion.linea1', 'calle', 'direccion'], ['direccion.region', 'region', 'direccion'],
    ['direccion.localidad', 'ciudad', 'direccion'], ['direccion.codigoPostal', 'codigoPostal', 'direccion'],
    ['responsableComercial', 'responsable', 'gestion'], ['observaciones', 'observaciones', 'gestion'],
    ['metadatos.creadoEn', 'creadoEn', 'gestion'], ['metadatos.actualizadoEn', 'actualizadoEn', 'gestion'],
  ].map(([id, campo, seccion]) => ({ id, campo, claveEtiqueta: `crm.empresas.campos.${campo}`, seccion }))),
  relacionesPendientes: Object.freeze(['contactos', 'clientes', 'oportunidades', 'seguimientos', 'historial']),
})
