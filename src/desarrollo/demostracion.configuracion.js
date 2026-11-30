export const IDENTIFICADOR_USUARIO_DEMOSTRACION = 'demo:usuario-local'
export const IDENTIFICADOR_EMPRESA_DEMOSTRACION = 'demo:empresa-sky-group'
export const IDENTIFICADOR_SUCURSAL_DEMOSTRACION = 'demo:sucursal-oficina-central'

export const identidadDemostracion = Object.freeze({
  id: IDENTIFICADOR_USUARIO_DEMOSTRACION,
  nombre: 'Administrador ERP',
  correo: 'admin@erp.local',
  estado: 'activo',
})

export const contextoDemostracion = Object.freeze({
  empresaId: IDENTIFICADOR_EMPRESA_DEMOSTRACION,
  sucursalId: IDENTIFICADOR_SUCURSAL_DEMOSTRACION,
  moneda: 'MXN',
  zonaHoraria: 'America/Mexico_City',
  version: 'demo-local',
})
