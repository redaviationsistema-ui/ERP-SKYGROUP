export const contactosDetalle = Object.freeze({
  columnas: 2,
  secciones: Object.freeze([
    { id: 'personal', claveTitulo: 'crm.contactos.formulario.personal', orden: 10 },
    { id: 'relaciones', claveTitulo: 'crm.contactos.formulario.relaciones', orden: 20 },
    { id: 'comunicacion', claveTitulo: 'crm.contactos.formulario.comunicacion', orden: 30 },
    { id: 'gestion', claveTitulo: 'crm.contactos.formulario.gestion', orden: 40 },
  ]),
  campos: Object.freeze([
    ['id', 'id', 'personal'], ['nombre', 'nombre', 'personal'], ['apellidos', 'apellidos', 'personal'], ['cargo', 'cargo', 'personal'],
    ['empresa', 'empresa', 'relaciones'], ['cliente', 'cliente', 'relaciones'], ['contactoPrincipal', 'principal', 'relaciones'],
    ['correoElectronico', 'correo', 'comunicacion'], ['telefono', 'telefono', 'comunicacion'], ['canalContactoPreferido', 'canal', 'comunicacion'],
    ['estado', 'estado', 'gestion'], ['observaciones', 'observaciones', 'gestion'], ['metadatos.creadoEn', 'creadoEn', 'gestion'], ['metadatos.actualizadoEn', 'actualizadoEn', 'gestion'],
  ].map(([id, campo, seccion]) => ({ id, campo, claveEtiqueta: `crm.contactos.campos.${campo}`, seccion }))),
})
