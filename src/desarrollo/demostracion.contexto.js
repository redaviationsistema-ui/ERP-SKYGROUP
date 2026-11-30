import {
  contextoDemostracion,
  IDENTIFICADOR_EMPRESA_DEMOSTRACION,
  IDENTIFICADOR_SUCURSAL_DEMOSTRACION,
} from './demostracion.configuracion'
import { permisosDemostracion, rolesDemostracion } from './demostracion.permisos'

const empresa = Object.freeze({
  id: IDENTIFICADOR_EMPRESA_DEMOSTRACION,
  codigo: 'DEMO-SKY',
  nombre: 'Sky Group',
  razonSocial: 'Sky Group (entorno local de demostración)',
  estado: 'activa',
  moneda: 'MXN',
  zonaHoraria: 'America/Mexico_City',
})

const sucursal = Object.freeze({
  id: IDENTIFICADOR_SUCURSAL_DEMOSTRACION,
  empresaId: IDENTIFICADOR_EMPRESA_DEMOSTRACION,
  codigo: 'DEMO-CENTRAL',
  nombre: 'Oficina central',
  estado: 'activa',
  moneda: 'MXN',
  zonaHoraria: 'America/Mexico_City',
})

export const empresasDemostracion = Object.freeze([empresa])
export const sucursalesDemostracion = Object.freeze([sucursal])

export function crearRespuestaContextoDemostracion() {
  return {
    contexto: { ...contextoDemostracion },
    permisos: [...permisosDemostracion],
    roles: [...rolesDemostracion],
  }
}

export function sucursalesDeDemostracion(empresaId) {
  return empresaId === IDENTIFICADOR_EMPRESA_DEMOSTRACION ? [...sucursalesDemostracion] : []
}
