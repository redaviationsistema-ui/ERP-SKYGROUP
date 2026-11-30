const secciones = Object.freeze([
  { id: 'informacion-general', claveTitulo: 'crm.empresas.formulario.general', orden: 10, columnas: 2 },
  { id: 'contacto', claveTitulo: 'crm.empresas.formulario.contacto', orden: 20, columnas: 2 },
  { id: 'direccion', claveTitulo: 'crm.empresas.formulario.direccion', orden: 30, columnas: 2 },
  { id: 'gestion-comercial', claveTitulo: 'crm.empresas.formulario.gestion', orden: 40, columnas: 2 },
])
const campo = (id, ruta, claveEtiqueta, tipo = 'texto', seccion = 'informacion-general', extra = {}) => ({ id, ruta, claveEtiqueta: `crm.empresas.campos.${claveEtiqueta}`, tipo, seccion, ...extra })

export const empresasFormulario = Object.freeze({
  columnas: 2,
  secciones,
  campos: Object.freeze([
    campo('razon-social', 'razonSocial', 'razonSocial', 'texto', 'informacion-general', { columnas: 2, propiedades: { autocomplete: 'organization' } }),
    campo('nombre-comercial', 'nombreComercial', 'nombreComercial', 'texto'),
    campo('identificacion-fiscal', 'identificacionFiscal', 'identificacionFiscal', 'texto'),
    campo('sector', 'sectorEmpresarial', 'sector', 'texto'),
    campo('estado', 'estado', 'estado', 'texto'),
    campo('correo', 'correoElectronico', 'correo', 'texto', 'contacto', { propiedades: { tipo: 'email', autocomplete: 'email' } }),
    campo('telefono', 'telefono', 'telefono', 'texto', 'contacto', { propiedades: { tipo: 'tel', autocomplete: 'tel' } }),
    campo('sitio-web', 'sitioWeb', 'sitioWeb', 'texto', 'contacto', { columnas: 2, propiedades: { tipo: 'url' } }),
    campo('pais', 'pais', 'pais', 'texto', 'direccion'),
    campo('region', 'direccion.region', 'region', 'texto', 'direccion'),
    campo('ciudad', 'direccion.localidad', 'ciudad', 'texto', 'direccion'),
    campo('codigo-postal', 'direccion.codigoPostal', 'codigoPostal', 'texto', 'direccion'),
    campo('calle', 'direccion.linea1', 'calle', 'texto', 'direccion', { columnas: 2 }),
    campo('responsable', 'responsableComercial', 'responsable', 'texto', 'gestion-comercial'),
    campo('observaciones', 'observaciones', 'observaciones', 'areaTexto', 'gestion-comercial', { columnas: 2, propiedades: { filas: 4 } }),
  ]),
})
