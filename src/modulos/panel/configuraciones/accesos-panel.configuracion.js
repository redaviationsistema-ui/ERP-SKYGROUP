import { obtenerModuloPorId } from '@/modulos'

const idsModulosPrioritarios = Object.freeze([
  'crm',
  'ventas',
  'inventario',
  'compras',
  'finanzas',
  'facturacion',
])

export const accesosModulosPanel = Object.freeze(idsModulosPrioritarios.map((moduloId, indice) => {
  const modulo = obtenerModuloPorId(moduloId)
  if (!modulo) throw new Error(`No existe el módulo configurado para acceso rápido: ${moduloId}.`)
  return Object.freeze({
    identificador: `modulo-${modulo.id}`,
    tipo: 'modulo',
    moduloId: modulo.id,
    nombreRuta: modulo.id,
    icono: modulo.icono,
    requisitosAutorizacion: modulo.requisitosAutorizacion ?? null,
    requiereContextoEmpresarial: modulo.requiereEmpresa,
    orden: (indice + 1) * 10,
    estadoImplementacion: modulo.estadoImplementacion,
  })
}))

/** Operaciones futuras sin destino real permanecen ocultas hasta disponer de rutas funcionales. */
export const operacionesCandidatasPanel = Object.freeze([
  ['nuevo-cliente', 'crm', 'modulos.crm', 'acciones.agregar'],
  ['nueva-cotizacion', 'ventas', 'modulos.ventas', 'acciones.agregar'],
  ['nuevo-producto', 'inventario', 'modulos.inventario', 'acciones.agregar'],
  ['nueva-orden-compra', 'compras', 'modulos.compras', 'acciones.agregar'],
  ['nueva-factura', 'facturacion', 'modulos.facturacion', 'acciones.agregar'],
  ['nueva-tarea', 'proyectos', 'modulos.proyectos', 'acciones.agregar'],
].map(([identificador, moduloId, claveTitulo, icono], indice) => Object.freeze({
  identificador,
  tipo: 'operacion',
  claveTitulo,
  icono,
  moduloId,
  nombreRuta: null,
  requisitosAutorizacion: null,
  requiereContextoEmpresarial: true,
  orden: 100 + indice * 10,
  estadoImplementacion: 'pendiente',
})))

export const accesosPanel = Object.freeze([...accesosModulosPanel, ...operacionesCandidatasPanel]
  .sort((primero, segundo) => primero.orden - segundo.orden))
