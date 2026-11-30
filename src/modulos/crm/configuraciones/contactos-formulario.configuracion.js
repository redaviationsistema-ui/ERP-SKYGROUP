const secciones = Object.freeze([
  { id: 'personal', claveTitulo: 'crm.contactos.formulario.personal', orden: 10, columnas: 2 },
  { id: 'relaciones', claveTitulo: 'crm.contactos.formulario.relaciones', orden: 20, columnas: 2 },
  { id: 'comunicacion', claveTitulo: 'crm.contactos.formulario.comunicacion', orden: 30, columnas: 2 },
  { id: 'gestion', claveTitulo: 'crm.contactos.formulario.gestion', orden: 40, columnas: 2 },
])
const campo = (id, ruta, clave, seccion = 'personal', opciones = {}) => ({ id, ruta, claveEtiqueta: `crm.contactos.campos.${clave}`, tipo: 'texto', seccion, ...opciones })

export function crearConfiguracionFormularioContacto(relaciones) {
  return {
    columnas: 2, secciones,
    campos: [
      campo('nombre', 'nombre', 'nombre'), campo('apellidos', 'apellidos', 'apellidos'), campo('cargo', 'cargo', 'cargo'),
      { id: 'empresa', ruta: 'empresa', claveEtiqueta: 'crm.contactos.campos.empresa', tipo: 'selector', seccion: 'relaciones', opciones: () => relaciones.opcionesEmpresas.value, deshabilitado: () => !relaciones.disponibleEmpresas.value, propiedades: { permitirLimpiar: true, filtrable: true } },
      { id: 'cliente', ruta: 'cliente', claveEtiqueta: 'crm.contactos.campos.cliente', tipo: 'selector', seccion: 'relaciones', opciones: () => relaciones.opcionesClientes.value, deshabilitado: () => !relaciones.disponibleClientes.value, propiedades: { permitirLimpiar: true, filtrable: true } },
      { id: 'principal', ruta: 'contactoPrincipal', claveEtiqueta: 'crm.contactos.campos.principal', tipo: 'casilla', seccion: 'relaciones' },
      campo('correo', 'correoElectronico', 'correo', 'comunicacion', { propiedades: { tipo: 'email', autocomplete: 'email' } }),
      campo('telefono', 'telefono', 'telefono', 'comunicacion', { propiedades: { tipo: 'tel', autocomplete: 'tel' } }),
      campo('canal', 'canalContactoPreferido', 'canal', 'comunicacion'),
      campo('estado', 'estado', 'estado', 'gestion'), campo('observaciones', 'observaciones', 'observaciones', 'gestion', { tipo: 'areaTexto', columnas: 2, propiedades: { filas: 4 } }),
    ],
  }
}
