import { AREAS_PANEL } from '../contratos/panel.contratos'

function crearWidget({ id, area, titulo, descripcion, tipo, orden, columnas, icono }) {
  return Object.freeze({
    id,
    area,
    claveTitulo: `panel.widgets.${titulo}.titulo`,
    claveDescripcion: `panel.widgets.${descripcion}`,
    tipo,
    orden,
    dimensiones: Object.freeze({ columnas, filas: 1 }),
    visible: true,
    icono,
    requisitosAutorizacion: null,
    requiereContextoEmpresarial: true,
    disponibilidad: 'pendiente',
  })
}

export const widgetsPanel = Object.freeze([
  crearWidget({ id: 'indicador-ventas', area: 'indicadores', titulo: 'ventas', descripcion: 'disponibilidadPendiente', tipo: 'indicador', orden: 10, columnas: 2, icono: 'modulos.ventas' }),
  crearWidget({ id: 'indicador-compras', area: 'indicadores', titulo: 'compras', descripcion: 'disponibilidadPendiente', tipo: 'indicador', orden: 20, columnas: 2, icono: 'modulos.compras' }),
  crearWidget({ id: 'indicador-clientes', area: 'indicadores', titulo: 'clientes', descripcion: 'disponibilidadPendiente', tipo: 'indicador', orden: 30, columnas: 2, icono: 'modulos.crm' }),
  crearWidget({ id: 'indicador-inventario', area: 'indicadores', titulo: 'inventario', descripcion: 'disponibilidadPendiente', tipo: 'indicador', orden: 40, columnas: 2, icono: 'modulos.inventario' }),
  crearWidget({ id: 'indicador-cuentas-por-cobrar', area: 'indicadores', titulo: 'cuentasPorCobrar', descripcion: 'disponibilidadPendiente', tipo: 'indicador', orden: 50, columnas: 2, icono: 'modulos.finanzas' }),
  crearWidget({ id: 'indicador-cuentas-por-pagar', area: 'indicadores', titulo: 'cuentasPorPagar', descripcion: 'disponibilidadPendiente', tipo: 'indicador', orden: 60, columnas: 2, icono: 'modulos.finanzas' }),
  crearWidget({ id: 'resumen-modulos', area: 'resumenes', titulo: 'resumenesModulos', descripcion: 'resumenesDescripcion', tipo: 'resumen', orden: 10, columnas: 12, icono: 'modulos.panel' }),
  crearWidget({ id: 'grafico-resumen-ventas', area: 'graficos', titulo: 'resumenVentas', descripcion: 'disponibilidadPendiente', tipo: 'grafico', orden: 10, columnas: 6, icono: 'modulos.ventas' }),
  crearWidget({ id: 'grafico-ingresos-egresos', area: 'graficos', titulo: 'ingresosEgresos', descripcion: 'disponibilidadPendiente', tipo: 'grafico', orden: 20, columnas: 6, icono: 'modulos.finanzas' }),
  crearWidget({ id: 'grafico-actividad-comercial', area: 'graficos', titulo: 'actividadComercial', descripcion: 'disponibilidadPendiente', tipo: 'grafico', orden: 30, columnas: 12, icono: 'modulos.crm' }),
  crearWidget({ id: 'operacion-actividad-reciente', area: 'operaciones', titulo: 'actividadReciente', descripcion: 'disponibilidadPendiente', tipo: 'actividad', orden: 10, columnas: 3, icono: 'estados.informacion' }),
  crearWidget({ id: 'operacion-tareas', area: 'operaciones', titulo: 'tareas', descripcion: 'disponibilidadPendiente', tipo: 'tarea', orden: 20, columnas: 3, icono: 'estados.pendiente' }),
  crearWidget({ id: 'operacion-alertas', area: 'operaciones', titulo: 'alertasEmpresariales', descripcion: 'disponibilidadPendiente', tipo: 'alerta', orden: 30, columnas: 3, icono: 'estados.advertencia' }),
  crearWidget({ id: 'operacion-accesos-rapidos', area: 'accesos', titulo: 'accesosRapidos', descripcion: 'disponibilidadPendiente', tipo: 'accesoRapido', orden: 10, columnas: 12, icono: 'acciones.siguiente' }),
])

export const seccionesPanel = Object.freeze([
  Object.freeze({ id: 'indicadores', claveTitulo: 'panel.secciones.indicadores', claveDescripcion: 'panel.secciones.descripcionIndicadores' }),
  Object.freeze({ id: 'accesos', claveTitulo: 'panel.secciones.accesos', claveDescripcion: 'panel.secciones.descripcionAccesos' }),
  Object.freeze({ id: 'graficos', claveTitulo: 'panel.secciones.graficos', claveDescripcion: 'panel.secciones.descripcionGraficos' }),
  Object.freeze({ id: 'operaciones', claveTitulo: 'panel.secciones.operaciones', claveDescripcion: 'panel.secciones.descripcionOperaciones' }),
  Object.freeze({ id: 'resumenes', claveTitulo: 'panel.secciones.resumenes', claveDescripcion: 'panel.secciones.descripcionResumenes' }),
].filter(({ id }) => AREAS_PANEL.includes(id)))

export function obtenerWidgetsPanel(area) {
  return widgetsPanel
    .filter((widget) => widget.visible && widget.area === area)
    .slice()
    .sort((primero, segundo) => primero.orden - segundo.orden)
}
