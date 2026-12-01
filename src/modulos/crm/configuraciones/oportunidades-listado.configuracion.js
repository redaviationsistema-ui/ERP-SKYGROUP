export const oportunidadesListado = Object.freeze({
  columnas: Object.freeze([
    { identificador: 'lineaNegocio', campo: 'lineaNegocioId', claveTitulo: 'crm.clasificacion.linea' },
    { identificador: 'titulo', campo: 'titulo', claveTitulo: 'crm.oportunidades.campos.titulo', ordenable: true },
    { identificador: 'empresa', campo: 'empresa.nombre', claveTitulo: 'crm.oportunidades.campos.empresa' },
    { identificador: 'cliente', campo: 'cliente.nombre', claveTitulo: 'crm.oportunidades.campos.cliente' },
    { identificador: 'prospecto', campo: 'prospecto.nombre', claveTitulo: 'crm.oportunidades.campos.prospecto' },
    { identificador: 'categoria', campo: 'categoriaComercial', claveTitulo: 'crm.oportunidades.campos.categoria' },
    { identificador: 'producto', campo: 'productoServicio', claveTitulo: 'crm.oportunidades.campos.producto' },
    { identificador: 'etapa', campo: 'etapaComercial', claveTitulo: 'crm.oportunidades.campos.etapa' },
    { identificador: 'estado', campo: 'estado', claveTitulo: 'crm.oportunidades.campos.estado' },
    { identificador: 'importe', campo: 'importeEstimado', claveTitulo: 'crm.oportunidades.campos.importe' },
    { identificador: 'probabilidad', campo: 'probabilidad', claveTitulo: 'crm.oportunidades.campos.probabilidad' },
    { identificador: 'cierre', campo: 'fechaEstimadaCierre', claveTitulo: 'crm.oportunidades.campos.cierre' },
    { identificador: 'ejecutivo', campo: 'ejecutivoResponsable', claveTitulo: 'crm.oportunidades.campos.ejecutivo' },
    { identificador: 'seguimiento', campo: 'fechaProximoSeguimiento', claveTitulo: 'crm.oportunidades.campos.seguimiento' },
  ]),
})
