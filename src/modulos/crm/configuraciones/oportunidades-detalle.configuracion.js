const campos = [
  ['id', 'id', 'general'], ['titulo', 'titulo', 'general'], ['categoriaComercial', 'categoria', 'general'], ['productoServicio', 'producto', 'general'], ['observaciones', 'observaciones', 'general'],
  ['empresa', 'empresa', 'relaciones'], ['cliente', 'cliente', 'relaciones'], ['prospecto', 'prospecto', 'relaciones'],
  ['importeEstimado', 'importe', 'economica'], ['probabilidad', 'probabilidad', 'economica'],
  ['etapaComercial', 'etapa', 'gestion'], ['estado', 'estado', 'gestion'], ['ejecutivoResponsable', 'ejecutivo', 'gestion'],
  ['fechaEstimadaCierre', 'cierre', 'gestion'], ['fechaProximoSeguimiento', 'seguimiento', 'gestion'],
  ['metadatos.creadoEn', 'creadoEn', 'gestion'], ['metadatos.actualizadoEn', 'actualizadoEn', 'gestion'],
]
export const oportunidadesDetalle = Object.freeze({
  columnas: 2,
  secciones: Object.freeze([
    { id: 'general', claveTitulo: 'crm.oportunidades.formulario.general', orden: 10 },
    { id: 'relaciones', claveTitulo: 'crm.oportunidades.formulario.relaciones', orden: 20 },
    { id: 'economica', claveTitulo: 'crm.oportunidades.formulario.economica', orden: 30 },
    { id: 'gestion', claveTitulo: 'crm.oportunidades.formulario.gestion', orden: 40 },
  ]),
  campos: Object.freeze([
    { id: 'lineaNegocioId', campo: 'lineaNegocioId', claveEtiqueta: 'crm.clasificacion.linea', seccion: 'relaciones' },
    { id: 'solicitudComercialId', campo: 'solicitudComercialId', claveEtiqueta: 'crm.clasificacion.solicitud', seccion: 'relaciones' },
    ...campos.map(([id, campo, seccion]) => ({ id, campo, claveEtiqueta: `crm.oportunidades.campos.${campo}`, seccion })),
  ]),
})
