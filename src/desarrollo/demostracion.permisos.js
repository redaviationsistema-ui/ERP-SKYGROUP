import { PERMISO_REPORTES_ESPECIALIZADOS_CRM } from '@/modulos/crm/configuraciones/reportes-crm.configuracion'
import { PERMISO_HISTORIAL_COTIZACION } from '@/modulos/crm/configuraciones/historial-comercial.configuracion'
import { PERMISOS_COMPROMISOS_COTIZACION, PERMISO_TODOS_COMPROMISOS } from '@/modulos/crm/configuraciones/compromisos-cotizacion.configuracion'
import { PERMISOS_LLAMADAS_COTIZACION } from '@/modulos/crm/configuraciones/llamadas.configuracion'
import { PERMISOS_ASIGNACIONES_COTIZACION } from '@/modulos/crm/configuraciones/asignaciones-cotizacion.configuracion'
import { PERMISOS_COTIZACIONES } from '@/modulos/crm/configuraciones/cotizaciones-crm.configuracion'
import { SECCIONES_INVENTARIO } from '@/modulos/inventario/configuraciones/inventario.configuracion'
import { obtenerModulos } from '@/modulos'

/** Permisos explícitos tomados del registro y requisitos empresariales declarados. */
function recopilarPermisos() {
  const permisos = new Set()
  const agregar = (requisitos) => {
    if (!requisitos || typeof requisitos !== 'object') return
    if (typeof requisitos.permiso === 'string' && requisitos.permiso !== '*') permisos.add(requisitos.permiso)
    for (const permiso of requisitos.permisos ?? []) {
      if (typeof permiso === 'string' && permiso !== '*') permisos.add(permiso)
    }
  }
  for (const modulo of obtenerModulos()) agregar(modulo.requisitosAutorizacion ?? modulo.autorizacion)
  return Object.freeze([
    ...permisos,
    PERMISO_HISTORIAL_COTIZACION,
    PERMISO_REPORTES_ESPECIALIZADOS_CRM,
    ...Object.values(PERMISOS_COMPROMISOS_COTIZACION).flatMap(Object.values),
    PERMISO_TODOS_COMPROMISOS,
    ...Object.values(PERMISOS_LLAMADAS_COTIZACION),
    ...Object.values(PERMISOS_COTIZACIONES),
    ...Object.values(PERMISOS_ASIGNACIONES_COTIZACION),
    ...SECCIONES_INVENTARIO.map(({ permisos }) => permisos.consultar),
    'inventario.partes.crear',
    'inventario.partes.editar',
    'inventario.partes.desactivar',
    'modulos.consultar',
    'crm.lineas-negocio.consultar',
    'crm.lineas-negocio.crear',
    'crm.lineas-negocio.editar',
    'crm.lineas-negocio.desactivar',
    'crm.solicitudes-comerciales.consultar',
    'crm.solicitudes-comerciales.crear',
    'crm.solicitudes-comerciales.editar',
  ])
}

export const permisosDemostracion = recopilarPermisos()
export const rolesDemostracion = Object.freeze(['Administrador de demostración'])
