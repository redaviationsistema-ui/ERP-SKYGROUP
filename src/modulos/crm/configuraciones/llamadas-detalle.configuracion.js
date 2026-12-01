const campos = [
  ['id', 'id', 'general'], ['asunto', 'asunto', 'general'], ['direccion', 'direccion', 'general'], ['telefono', 'telefono', 'general'], ['fechaHoraProgramada', 'programada', 'general'],
  ['empresa', 'empresa', 'relaciones'], ['cliente', 'cliente', 'relaciones'], ['contacto', 'contacto', 'relaciones'], ['prospecto', 'prospecto', 'relaciones'], ['oportunidad', 'oportunidad', 'relaciones'],
  ['cotizacion.folio', 'cotizacion', 'relaciones'], ['cotizacion.origen.sistema', 'sistemaCotizacion', 'relaciones'],
  ['cotizacion.lineaNegocio', 'lineaNegocio', 'relaciones'],
  ['autorRegistro.nombre', 'autorRegistro', 'gestion'], ['ejecutorLlamada.nombre', 'ejecutorLlamada', 'gestion'],
  ['responsableComercial', 'responsable', 'gestion'], ['estado', 'estado', 'gestion'], ['resultado', 'resultado', 'gestion'], ['fechaHoraInicioReal', 'inicioReal', 'gestion'], ['fechaHoraFinReal', 'finReal', 'gestion'], ['duracionConfirmadaSegundos', 'duracion', 'gestion'], ['observaciones', 'observaciones', 'gestion'], ['metadatos.creadoEn', 'creadoEn', 'gestion'], ['metadatos.actualizadoEn', 'actualizadoEn', 'gestion'],
]
export const llamadasDetalle = Object.freeze({
  columnas: 2,
  secciones: Object.freeze(['general', 'relaciones', 'gestion'].map((id, indice) => ({ id, claveTitulo: `crm.llamadas.formulario.${id}`, orden: (indice + 1) * 10 }))),
  campos: Object.freeze(campos.map(([campo, etiqueta, seccion]) => ({ id: campo, campo, claveEtiqueta: `crm.llamadas.campos.${etiqueta}`, seccion }))),
})
