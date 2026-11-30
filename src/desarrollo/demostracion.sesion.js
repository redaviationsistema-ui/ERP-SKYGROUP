import { identidadDemostracion } from './demostracion.configuracion'
import { permisosDemostracion, rolesDemostracion } from './demostracion.permisos'

export function crearRespuestaSesionDemostracion() {
  return {
    usuario: {
      ...identidadDemostracion,
      roles: [...rolesDemostracion],
      permisos: [...permisosDemostracion],
    },
    sesion: { autenticada: true, expiraEn: null, contextoEmpresarial: null },
  }
}
