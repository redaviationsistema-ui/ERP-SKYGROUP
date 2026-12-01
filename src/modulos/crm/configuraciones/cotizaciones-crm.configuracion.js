export const PERMISOS_COTIZACIONES = Object.freeze({
  consultar: 'crm.cotizaciones.consultar',
  partidas: 'crm.cotizaciones.partidas.consultar',
  vincular: 'crm.cotizaciones.vincular',
})

export const requisitosCotizacion = (permiso) => ({
  permiso, alcanceEmpresarial: 'empresa', requiereContextoEmpresarial: true,
})

export const RECURSO_COTIZACIONES = Object.freeze({
  id: 'cotizaciones', endpoint: null, operaciones: Object.freeze([]),
})

export const columnasCotizaciones = [
  { identificador: 'folio', campo: 'folio', claveTitulo: 'crm.cotizaciones.campos.folio', ordenable: true },
  { identificador: 'nombreCliente', campo: 'nombreCliente', claveTitulo: 'crm.cotizaciones.campos.nombreCliente', ordenable: true },
  { identificador: 'creadaEn', campo: 'creadaEn', claveTitulo: 'crm.cotizaciones.campos.creadaEn', ordenable: true },
  { identificador: 'estadoOriginal', campo: 'estadoOriginal', claveTitulo: 'crm.cotizaciones.campos.estadoOriginal' },
  { identificador: 'vinculos', campo: 'vinculos', claveTitulo: 'crm.cotizaciones.campos.vinculos' },
]

export const filtrosCotizaciones = [
  ['lineaNegocioId', 'seleccion'], ['estadoOriginal', 'texto'], ['vinculacion', 'seleccion'],
  ['desde', 'fecha'], ['hasta', 'fecha'],
].map(([campo, tipo]) => ({ identificador: campo, campo, tipo, operador: 'igual' }))

export const rutasVinculosCotizacion = Object.freeze({
  empresaComercialId: 'crm-empresa-detalle', clienteId: 'crm-cliente-detalle',
  contactoId: 'crm-contacto-detalle', prospectoId: 'crm-prospecto-detalle',
  solicitudComercialId: 'crm-solicitud-comercial-detalle', oportunidadId: 'crm-oportunidad-detalle',
  lineaNegocioId: 'crm-linea-negocio-detalle',
})
