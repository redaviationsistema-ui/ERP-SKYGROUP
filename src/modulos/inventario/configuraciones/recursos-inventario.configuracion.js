import * as contratos from '../contratos/inventario.contratos'
import { REQUISITOS_INVENTARIO, SECCIONES_INVENTARIO } from './inventario.configuracion'

const esquemas = {
  partes: contratos.ParteInventarioSchema,
  motores: contratos.MotorInventarioSchema,
  componentes: contratos.ComponenteInventarioSchema,
  'partes-alternativas': contratos.ParteAlternativaInventarioSchema,
  fabricantes: contratos.FabricanteInventarioSchema,
  'modelos-aeronaves': contratos.ModeloAeronaveInventarioSchema,
  'modelos-motores': contratos.ModeloMotorInventarioSchema,
  compatibilidad: contratos.CompatibilidadInventarioSchema,
  condiciones: contratos.CondicionInventarioSchema,
  certificaciones: contratos.CertificacionInventarioSchema,
  precios: contratos.PrecioInventarioSchema,
  'modalidades-comerciales': contratos.ModalidadComercialInventarioSchema,
  existencias: contratos.ExistenciaInventarioSchema,
  almacenes: contratos.AlmacenInventarioSchema,
  ubicaciones: contratos.UbicacionInventarioSchema,
}

const operacionesLectura = Object.freeze(['listar', 'consultar'])

export const RECURSOS_INVENTARIO = Object.freeze(Object.fromEntries(
  SECCIONES_INVENTARIO.filter(({ id }) => Object.hasOwn(esquemas, id)).map(({ id, permisos, area }) => {
    const requisitos = Object.fromEntries(Object.entries(permisos).map(([operacion, permiso]) => [operacion, Object.freeze({
      permisos: Object.freeze([REQUISITOS_INVENTARIO.permiso, permiso]),
      alcanceEmpresarial: 'sucursal',
    })]))
    requisitos.listar = requisitos.consultar

    return [id, Object.freeze({
      id,
      area,
      endpoint: null,
      operaciones: operacionesLectura,
      esquemaRegistro: esquemas[id],
      requisitosPorOperacion: Object.freeze(requisitos),
    })]
  }),
))

export function obtenerConfiguracionInventario(recurso) {
  return Object.hasOwn(RECURSOS_INVENTARIO, recurso) ? RECURSOS_INVENTARIO[recurso] : null
}
