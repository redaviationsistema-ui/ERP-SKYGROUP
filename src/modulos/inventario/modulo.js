import { REQUISITOS_INVENTARIO } from './configuraciones/inventario.configuracion'

export const moduloInventario = Object.freeze({
  id: 'inventario',
  claveTitulo: 'modulos.inventario',
  icono: 'inventario',
  rutaBase: '/inventario',
  grupo: 'operaciones',
  orden: 40,
  mostrarEnMenu: true,
  tipo: 'empresarial',
  requiereAutenticacion: true,
  requiereEmpresa: true,
  alcanceEmpresarial: 'sucursal',
  requisitosAutorizacion: REQUISITOS_INVENTARIO,
  estadoImplementacion: 'desarrollo',
})
