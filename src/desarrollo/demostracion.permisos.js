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
  return Object.freeze([...permisos, 'modulos.consultar'])
}

export const permisosDemostracion = recopilarPermisos()
export const rolesDemostracion = Object.freeze(['Administrador de demostración'])
