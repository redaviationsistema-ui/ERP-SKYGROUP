const secciones = Object.freeze([
  { id: 'general', claveTitulo: 'crm.oportunidades.formulario.general', orden: 10, columnas: 2 },
  { id: 'relaciones', claveTitulo: 'crm.oportunidades.formulario.relaciones', orden: 20, columnas: 2 },
  { id: 'economica', claveTitulo: 'crm.oportunidades.formulario.economica', orden: 30, columnas: 2 },
  { id: 'gestion', claveTitulo: 'crm.oportunidades.formulario.gestion', orden: 40, columnas: 2 },
])
const campo = (id, ruta, clave, seccion = 'general', opciones = {}) => ({ id, ruta, claveEtiqueta: `crm.oportunidades.campos.${clave}`, tipo: 'texto', seccion, ...opciones })

export function crearConfiguracionFormularioOportunidad(relaciones, etapas = [], estados = [], traducir = (clave) => clave) {
  return {
    columnas: 2,
    secciones,
    campos: [
      campo('titulo', 'titulo', 'titulo', 'general', { obligatorio: true, columnas: 2 }),
      campo('categoria', 'categoriaComercial', 'categoria'),
      campo('producto', 'productoServicio', 'producto', 'general', { columnas: 2 }),
      campo('observaciones', 'observaciones', 'observaciones', 'general', { tipo: 'areaTexto', columnas: 2, propiedades: { filas: 3 } }),
      { id: 'empresa', ruta: 'empresa', claveEtiqueta: 'crm.oportunidades.campos.empresa', tipo: 'selector', seccion: 'relaciones', opciones: () => relaciones.opcionesEmpresas.value, deshabilitado: () => !relaciones.disponibleEmpresas.value, propiedades: { permitirLimpiar: true, filtrable: true } },
      { id: 'cliente', ruta: 'cliente', claveEtiqueta: 'crm.oportunidades.campos.cliente', tipo: 'selector', seccion: 'relaciones', opciones: () => relaciones.opcionesClientes.value, deshabilitado: () => !relaciones.disponibleClientes.value, propiedades: { permitirLimpiar: true, filtrable: true } },
      { id: 'prospecto', ruta: 'prospecto', claveEtiqueta: 'crm.oportunidades.campos.prospecto', tipo: 'selector', seccion: 'relaciones', opciones: () => relaciones.opcionesProspectos.value, deshabilitado: () => !relaciones.disponibleProspectos.value, propiedades: { permitirLimpiar: true, filtrable: true } },
      campo('importe', 'importeEstimado', 'importe', 'economica', { tipo: 'personalizado', columnas: 2 }),
      campo('probabilidad', 'probabilidad', 'probabilidad', 'economica', { tipo: 'numero', propiedades: { minimo: 0, maximo: 100, paso: 1, decimalesMinimos: 0, decimalesMaximos: 2, sufijo: '%' } }),
      { id: 'etapa', ruta: 'etapaComercial', claveEtiqueta: 'crm.oportunidades.campos.etapa', tipo: 'selector', valorInicial: etapas[0]?.id, seccion: 'gestion', opciones: etapas.map(({ id, claveNombre }) => ({ valor: id, etiqueta: traducir(claveNombre) })), deshabilitado: etapas.length === 0, propiedades: { filtrable: true } },
      { id: 'estado', ruta: 'estado', claveEtiqueta: 'crm.oportunidades.campos.estado', tipo: 'selector', seccion: 'gestion', opciones: estados, deshabilitado: estados.length === 0, propiedades: { permitirLimpiar: true, filtrable: true } },
      { id: 'ejecutivo', ruta: 'ejecutivoResponsable', claveEtiqueta: 'crm.oportunidades.campos.ejecutivo', tipo: 'selector', seccion: 'gestion', opciones: [], deshabilitado: true },
      campo('cierre', 'fechaEstimadaCierre', 'cierre', 'gestion', { tipo: 'fecha' }),
      campo('seguimiento', 'fechaProximoSeguimiento', 'seguimiento', 'gestion', { tipo: 'fecha' }),
    ],
  }
}
