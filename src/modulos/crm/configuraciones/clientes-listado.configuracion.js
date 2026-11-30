export const clientesListado = Object.freeze({
  columnas: Object.freeze([
    { identificador: 'tipo', campo: 'tipoCliente', claveTitulo: 'crm.clientes.campos.tipo', ordenable: true },
    { identificador: 'nombre', campo: 'nombre', claveTitulo: 'crm.clientes.campos.nombre', ordenable: true },
    { identificador: 'razon-social', campo: 'razonSocial', claveTitulo: 'crm.clientes.campos.razonSocial', ordenable: true },
    { identificador: 'empresa', campo: 'empresaComercial.nombre', claveTitulo: 'crm.clientes.campos.empresa' },
    { identificador: 'correo', campo: 'datosContacto.correoElectronico', claveTitulo: 'crm.clientes.campos.correo' },
    { identificador: 'telefono', campo: 'datosContacto.telefono', claveTitulo: 'crm.clientes.campos.telefono' },
    { identificador: 'pais', campo: 'pais', claveTitulo: 'crm.clientes.campos.pais', ordenable: true },
    { identificador: 'categoria', campo: 'categoriaComercial', claveTitulo: 'crm.clientes.campos.categoria' },
    { identificador: 'ejecutivo', campo: 'ejecutivoResponsable.nombre', claveTitulo: 'crm.clientes.campos.ejecutivo' },
    { identificador: 'estado', campo: 'estado', claveTitulo: 'crm.clientes.campos.estado' },
  ]),
})
