import { PERMISOS_LLAMADAS_COTIZACION } from '@/modulos/crm/configuraciones/llamadas.configuracion'
import { PERMISOS_ASIGNACIONES_COTIZACION } from '@/modulos/crm/configuraciones/asignaciones-cotizacion.configuracion'
import { PERMISOS_COTIZACIONES } from '@/modulos/crm/configuraciones/cotizaciones-crm.configuracion'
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
    ...Object.values(PERMISOS_LLAMADAS_COTIZACION),
    ...Object.values(PERMISOS_COTIZACIONES),
    ...Object.values(PERMISOS_ASIGNACIONES_COTIZACION),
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
