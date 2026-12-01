import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { establecerSesionSolicitud } from '@/servicios/api/gestor-solicitudes'
import { REQUISITOS_INVENTARIO } from '@/modulos/inventario/configuraciones/inventario.configuracion'

const PERMISOS = ['modulos.consultar', REQUISITOS_INVENTARIO.permiso]

const EMPRESA = Object.freeze({
  id: 'e2e:empresa-fixture',
  codigo: 'E2E',
  nombre: 'Empresa de pruebas aislada',
  razonSocial: 'Empresa exclusiva de pruebas E2E',
  estado: 'activa',
  moneda: 'MXN',
  zonaHoraria: 'America/Mexico_City',
})

const SUCURSAL = Object.freeze({
  id: 'e2e:sucursal-fixture',
  empresaId: EMPRESA.id,
  codigo: 'E2E-MATRIZ',
  nombre: 'Sucursal de pruebas',
  estado: 'activa',
  moneda: 'MXN',
  zonaHoraria: 'America/Mexico_City',
})

/** Sesión efímera solo para el build MODE=pruebas-e2e; nunca se persiste ni va a producción. */
export function prepararSesionEmpresarialE2E(pinia) {
  const almacen = useAlmacenSesion(pinia)
  almacen.$patch({
    usuario: {
      id: 'e2e:usuario-fixture',
      nombre: 'Usuario de pruebas E2E',
      correo: 'usuario@pruebas.invalid',
      roles: ['administrador-pruebas'],
      permisos: PERMISOS,
      empresasAutorizadas: [EMPRESA],
      sucursalesAutorizadas: [SUCURSAL],
    },
    sesion: {
      autenticada: true,
      expiraEn: null,
      contextoEmpresarial: null,
    },
    estado: 'autenticada',
    inicializado: true,
  })
  establecerSesionSolicitud('e2e:usuario-fixture')
  if (!almacen.confirmarContextoEmpresarial({
    contexto: {
      empresaId: EMPRESA.id,
      sucursalId: SUCURSAL.id,
      moneda: 'MXN',
      zonaHoraria: 'America/Mexico_City',
      version: 'fixture-e2e',
    },
    roles: ['administrador-pruebas'],
    permisos: PERMISOS,
  })) {
    throw new Error('No se pudo preparar la sesión empresarial aislada de E2E.')
  }
}
