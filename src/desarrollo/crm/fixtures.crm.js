/** Registros mínimos y deterministas de prueba; nunca se importan desde el grafo de producción. */
export const fixturesCrm = Object.freeze({
  empresa: Object.freeze({ id: 'prueba-empresa-1', razonSocial: 'Cuenta de prueba', pais: 'MX' }),
  clienteIndividual: Object.freeze({ id: 'prueba-cliente-1', tipoCliente: 'individual', nombre: 'Contacto de prueba' }),
  clienteCorporativo: Object.freeze({ id: 'prueba-cliente-2', tipoCliente: 'corporativo', razonSocial: 'Cliente de prueba' }),
  contacto: Object.freeze({ id: 'prueba-contacto-1', nombre: 'Contacto', cliente: 'prueba-cliente-2' }),
  prospecto: Object.freeze({ id: 'prueba-prospecto-1', nombre: 'Prospecto de prueba', presupuestoEstimado: { valor: '125000.000001', moneda: 'USD' } }),
  oportunidad: Object.freeze({
    id: 'prueba-oportunidad-1',
    titulo: 'Oportunidad de prueba',
    cliente: 'prueba-cliente-2',
    etapaComercial: 'etapa-configurable',
    importeEstimado: { valor: '125000.000001', moneda: 'USD' },
    fechaEstimadaCierre: '2026-12-31',
  }),
})
