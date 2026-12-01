import { crearRutaModulo } from '@/rutas/crearRutaModulo'
import { moduloInventario } from './modulo'
import { SECCIONES_INVENTARIO } from './configuraciones/inventario.configuracion'
import { REQUISITOS_PARTES } from './configuraciones/partes-inventario.configuracion'

const vistas = {
  partes: () => import('./vistas/VistaPartesInventario.vue'),
  motores: () => import('./vistas/VistaMotoresInventario.vue'),
  componentes: () => import('./vistas/VistaComponentesInventario.vue'),
  'partes-alternativas': () => import('./vistas/VistaPartesAlternativasInventario.vue'),
  fabricantes: () => import('./vistas/VistaFabricantesInventario.vue'),
  'modelos-aeronaves': () => import('./vistas/VistaModelosAeronavesInventario.vue'),
  'modelos-motores': () => import('./vistas/VistaModelosMotoresInventario.vue'),
  compatibilidad: () => import('./vistas/VistaCompatibilidadInventario.vue'),
  condiciones: () => import('./vistas/VistaCondicionesInventario.vue'),
  certificaciones: () => import('./vistas/VistaCertificacionesInventario.vue'),
  'documentacion-tecnica': () => import('./vistas/VistaDocumentacionTecnicaInventario.vue'),
  precios: () => import('./vistas/VistaPreciosInventario.vue'),
  'modalidades-comerciales': () => import('./vistas/VistaModalidadesComercialesInventario.vue'),
  'core-value': () => import('./vistas/VistaValorNucleoInventario.vue'),
  almacenes: () => import('./vistas/VistaAlmacenesInventario.vue'),
  ubicaciones: () => import('./vistas/VistaUbicacionesInventario.vue'),
  existencias: () => import('./vistas/VistaExistenciasInventario.vue'),
  reservas: () => import('./vistas/VistaReservasInventario.vue'),
  entradas: () => import('./vistas/VistaEntradasInventario.vue'),
  salidas: () => import('./vistas/VistaSalidasInventario.vue'),
  transferencias: () => import('./vistas/VistaTransferenciasInventario.vue'),
  ajustes: () => import('./vistas/VistaAjustesInventario.vue'),
  historial: () => import('./vistas/VistaHistorialInventario.vue'),
  trazabilidad: () => import('./vistas/VistaTrazabilidadInventario.vue'),
  reportes: () => import('./vistas/VistaReportesInventario.vue'),
}

const rutaBase = crearRutaModulo(moduloInventario)
const rutasPartes = [
  ['nueva', 'crear', 'crear', () => import('./vistas/partes/VistaCrearParte.vue')],
  [':id', 'detalle', 'consultar', () => import('./vistas/partes/VistaDetalleParte.vue')],
  [':id/editar', 'editar', 'editar', () => import('./vistas/partes/VistaEditarParte.vue')],
].map(([path, vista, operacion, component]) => ({
  path: `partes/${path}`,
  name: `inventario-parte-${vista}`,
  component,
  meta: {
    ...rutaBase.meta,
    claveTitulo: `inventario.partes.${vista}`,
    requisitosAutorizacion: {
      ...REQUISITOS_PARTES[operacion],
      permisos: [...new Set([...REQUISITOS_PARTES.consultar.permisos, ...REQUISITOS_PARTES[operacion].permisos])],
    },
  },
}))

export const rutaInventario = Object.freeze({
  ...rutaBase,
  component: () => import('./vistas/VistaInventario.vue'),
  props: false,
  children: [...SECCIONES_INVENTARIO.map((seccion) => ({
    path: seccion.id,
    name: seccion.nombreRuta,
    component: vistas[seccion.id],
    meta: {
      ...rutaBase.meta,
      claveTitulo: seccion.claveTitulo,
      estadoImplementacion: seccion.id === 'partes' ? 'desarrollo' : 'pendiente',
      requisitosAutorizacion: {
        permiso: seccion.permisos.consultar,
        alcanceEmpresarial: 'sucursal',
      },
    },
  })), ...rutasPartes],
})
