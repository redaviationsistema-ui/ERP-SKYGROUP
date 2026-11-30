export const contactosListado = Object.freeze({
  columnas: Object.freeze([
    { identificador: 'nombre', campo: 'nombre', claveTitulo: 'crm.contactos.campos.nombre', ordenable: true },
    { identificador: 'apellidos', campo: 'apellidos', claveTitulo: 'crm.contactos.campos.apellidos', ordenable: true },
    { identificador: 'cargo', campo: 'cargo', claveTitulo: 'crm.contactos.campos.cargo' },
    { identificador: 'empresa', campo: 'empresa.nombre', claveTitulo: 'crm.contactos.campos.empresa' },
    { identificador: 'cliente', campo: 'cliente.nombre', claveTitulo: 'crm.contactos.campos.cliente' },
    { identificador: 'correo', campo: 'correoElectronico', claveTitulo: 'crm.contactos.campos.correo' },
    { identificador: 'telefono', campo: 'telefono', claveTitulo: 'crm.contactos.campos.telefono' },
    { identificador: 'canal', campo: 'canalContactoPreferido', claveTitulo: 'crm.contactos.campos.canal' },
    { identificador: 'principal', campo: 'contactoPrincipal', claveTitulo: 'crm.contactos.campos.principal', tipo: 'booleano' },
    { identificador: 'estado', campo: 'estado', claveTitulo: 'crm.contactos.campos.estado' },
  ]),
})
