const espacios = Object.freeze({
  prospectosOrigen: 'crm.dashboard.origenes',
  llamadasEstado: 'crm.llamadas.estados',
  seguimientosEstado: 'crm.seguimientos.estados',
  tareasEstado: 'crm.tareas.estados',
  etapas: 'crm.pipeline.etapas',
})

export function etiquetarDatosGraficoCrm(tipo, elementos, { t, te }) {
  const espacio = espacios[tipo]
  const etiquetas = elementos.map(({ id, nombre, claveNombre }) => {
    const clave = claveNombre || (espacio ? `${espacio}.${id}` : null)
    if (clave && te(clave)) return t(clave)
    return nombre && nombre.trim() !== String(id) ? nombre : null
  })
  const desconocidas = etiquetas.filter((etiqueta) => etiqueta === null).length
  let indice = 0
  return elementos.map((elemento, posicion) => ({
    ...elemento,
    nombre: etiquetas[posicion] ?? (desconocidas > 1
      ? t('crm.dashboard.etiquetaSinCatalogoNumero', { numero: ++indice })
      : t('crm.dashboard.etiquetaSinCatalogo')),
  }))
}
