export function crearConfiguracionFormularioLlamada(relaciones, traducir = (clave) => clave) {
  const secciones = Object.freeze([
    { id: 'general', claveTitulo: 'crm.llamadas.formulario.general', orden: 10, columnas: 2 },
    { id: 'relaciones', claveTitulo: 'crm.llamadas.formulario.relaciones', orden: 20, columnas: 2 },
    { id: 'gestion', claveTitulo: 'crm.llamadas.formulario.gestion', orden: 30, columnas: 2 },
  ])
  const selector = (id, ruta, clave, opciones, disponible) => ({ id, ruta, claveEtiqueta: `crm.llamadas.campos.${clave}`, tipo: 'selector', seccion: 'relaciones', opciones, deshabilitado: () => !disponible.value, propiedades: { filtrable: true, permitirLimpiar: true } })
  return {
    columnas: 2,
    secciones,
    campos: [
      { id: 'asunto', ruta: 'asunto', claveEtiqueta: 'crm.llamadas.campos.asunto', tipo: 'texto', obligatorio: true, columnas: 2, seccion: 'general' },
      { id: 'direccion', ruta: 'direccion', claveEtiqueta: 'crm.llamadas.campos.direccion', tipo: 'selector', obligatorio: true, seccion: 'general', opciones: ['entrante', 'saliente'].map((valor) => ({ valor, etiqueta: traducir(`crm.llamadas.direcciones.${valor}`) })) },
      { id: 'telefono', ruta: 'telefono', claveEtiqueta: 'crm.llamadas.campos.telefono', tipo: 'texto', seccion: 'general', propiedades: { tipo: 'telefono', autocomplete: 'tel' } },
      { id: 'fechaHoraProgramada', ruta: 'fechaHoraProgramada', claveEtiqueta: 'crm.llamadas.campos.programada', tipo: 'personalizado', seccion: 'general' },
      selector('empresa', 'empresa', 'empresa', () => relaciones.opcionesEmpresas.value, relaciones.disponibleEmpresas),
      selector('cliente', 'cliente', 'cliente', () => relaciones.opcionesClientes.value, relaciones.disponibleClientes),
      selector('contacto', 'contacto', 'contacto', () => relaciones.opcionesContactos.value, relaciones.disponibleContactos),
      selector('prospecto', 'prospecto', 'prospecto', () => relaciones.opcionesProspectos.value, relaciones.disponibleProspectos),
      selector('oportunidad', 'oportunidad', 'oportunidad', () => relaciones.opcionesOportunidades.value, relaciones.disponibleOportunidades),
      { id: 'responsable', ruta: 'responsableComercial', claveEtiqueta: 'crm.llamadas.campos.responsable', tipo: 'selector', seccion: 'gestion', opciones: [], deshabilitado: true },
      { id: 'observaciones', ruta: 'observaciones', claveEtiqueta: 'crm.llamadas.campos.observaciones', tipo: 'areaTexto', columnas: 2, seccion: 'gestion', propiedades: { filas: 4 } },
    ],
  }
}
