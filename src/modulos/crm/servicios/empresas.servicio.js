import { RECURSOS_CRM } from '../configuraciones/recursos-crm.configuracion'
import { crearServicioCrm, ErrorServicioCrmNoDisponible } from './crearServicioCrm'
import { getActivePinia } from 'pinia'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { EmpresaActualizacionSchema, EmpresaCreacionSchema } from '../contratos/empresas.contratos'

const servicioApi = crearServicioCrm(RECURSOS_CRM.empresas)
const permisoDemo = import.meta.env.DEV && !import.meta.env.PROD
  ? Object.freeze({ roles: ['Administrador de demostración'], alcanceEmpresarial: 'empresa' }) : null
const cargarAdaptadorDemo = import.meta.env.DEV && !import.meta.env.PROD
  && import.meta.env.VITE_MODO_DEMOSTRACION === 'true'
  ? () => import('@/desarrollo/crm/empresas.adaptador') : null

function obtenerSesionDemo() {
  const pinia = getActivePinia()
  if (!import.meta.env.DEV || import.meta.env.PROD || import.meta.env.VITE_MODO_DEMOSTRACION !== 'true' || !pinia) return null
  const sesion = useAlmacenSesion(pinia)
  return sesion.modoDemostracionActivo && sesion.roles?.includes('Administrador de demostración') && sesion.contextoEmpresarial?.empresaId
    ? sesion : null
}

async function operarDemo(operacion, argumentos) {
  const sesion = obtenerSesionDemo()
  if (!sesion) throw new ErrorServicioCrmNoDisponible('empresas')
  const { autorizarEnSesionActual } = await import('@/compartido/composables/useAutorizacion')
  if (operacion !== 'listar' && operacion !== 'consultar' && !autorizarEnSesionActual(permisoDemo)) {
    throw Object.assign(new Error('La operación requiere el rol local de demostración.'), { api: { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado' } })
  }
  if (!cargarAdaptadorDemo) {
    throw new ErrorServicioCrmNoDisponible('empresas')
  }
  const { empresasDemostracionAdaptador } = await cargarAdaptadorDemo()
  const [primero, segundo, opciones = {}] = argumentos
  if (operacion === 'listar') return empresasDemostracionAdaptador.listar(sesion.contextoEmpresarial.empresaId, primero, segundo ?? opciones)
  if (operacion === 'consultar') return empresasDemostracionAdaptador.consultar(sesion.contextoEmpresarial.empresaId, primero, segundo ?? opciones)
  if (operacion === 'crear' || operacion === 'actualizar') {
    const esquema = operacion === 'crear' ? EmpresaCreacionSchema : EmpresaActualizacionSchema
    const resultado = await esquema.safeParseAsync(operacion === 'crear' ? primero : segundo)
    if (!resultado.success) {
      const error = new Error('Los datos no cumplen el contrato de empresa.')
      error.api = { tipo: 'validacion', estado: 422, claveMensaje: 'errores.api.validacion', erroresCampos: Object.fromEntries(resultado.error.issues.map((incidencia) => [incidencia.path.join('.'), ['crm.validaciones.campoInvalido']])) }
      throw error
    }
    if (operacion === 'crear') return empresasDemostracionAdaptador.crear(sesion.contextoEmpresarial.empresaId, resultado.data, segundo ?? opciones)
    return empresasDemostracionAdaptador.actualizar(sesion.contextoEmpresarial.empresaId, primero, resultado.data, opciones)
  }
  if (operacion === 'actualizarParcial') return empresasDemostracionAdaptador.actualizar(sesion.contextoEmpresarial.empresaId, primero, segundo, opciones)
  throw new TypeError('Operación de empresas no admitida.')
}

export const servicioEmpresas = Object.freeze({
  ...servicioApi,
  listar: (...argumentos) => obtenerSesionDemo() ? operarDemo('listar', argumentos) : servicioApi.listar(...argumentos),
  consultar: (...argumentos) => obtenerSesionDemo() ? operarDemo('consultar', argumentos) : servicioApi.consultar(...argumentos),
  crear: (...argumentos) => operarDemo('crear', argumentos),
  actualizar: (...argumentos) => operarDemo('actualizar', argumentos),
  actualizarParcial: (...argumentos) => operarDemo('actualizarParcial', argumentos),
})
