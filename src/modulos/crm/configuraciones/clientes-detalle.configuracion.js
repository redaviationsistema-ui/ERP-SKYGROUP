export const clientesDetalle = Object.freeze({
  columnas: 2,
  secciones: Object.freeze([
    { id: 'general', claveTitulo: 'crm.clientes.formulario.general', orden: 10 },
    { id: 'contacto', claveTitulo: 'crm.clientes.formulario.contacto', orden: 20 },
    { id: 'comercial', claveTitulo: 'crm.clientes.formulario.comercial', orden: 30 },
  ]),
  campos: Object.freeze([
    ['id', 'id', 'general'], ['tipoCliente', 'tipo', 'general'], ['nombre', 'nombre', 'general'], ['razonSocial', 'razonSocial', 'general'],
    ['empresaComercial', 'empresa', 'general'], ['categoriaComercial', 'categoria', 'general'], ['estado', 'estado', 'general'],
    ['datosContacto.correoElectronico', 'correo', 'contacto'], ['datosContacto.telefono', 'telefono', 'contacto'], ['pais', 'pais', 'contacto'], ['direccion.linea1', 'direccion', 'contacto'],
    ['identificacionFiscal', 'identificacionFiscal', 'comercial'], ['monedaPreferida', 'monedaPreferida', 'comercial'], ['ejecutivoResponsable', 'ejecutivo', 'comercial'], ['observaciones', 'observaciones', 'comercial'],
    ['metadatos.creadoEn', 'creadoEn', 'comercial'], ['metadatos.actualizadoEn', 'actualizadoEn', 'comercial'],
  ].map(([id, campo, seccion]) => ({ id, campo, claveEtiqueta: `crm.clientes.campos.${campo}`, seccion }))),
})
