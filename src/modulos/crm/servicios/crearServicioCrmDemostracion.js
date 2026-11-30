import { getActivePinia } from 'pinia'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { ErrorServicioCrmNoDisponible } from './crearServicioCrm'

const permisoLocal = Object.freeze({ roles: ['Administrador de demostración'], alcanceEmpresarial: 'empresa' })
const cargarAdaptador = import.meta.env.DEV && !import.meta.env.PROD
  && import.meta.env.VITE_MODO_DEMOSTRACION === 'true'
  ? () => import('@/desarrollo/crm/clientes-contactos.adaptador') : null

function estadoDemostracion() {
  if (!import.meta.env.DEV || import.meta.env.PROD || import.meta.env.VITE_MODO_DEMOSTRACION !== 'true') return { activo: false }
  const pinia = getActivePinia()
  if (!pinia) return { activo: false }
  const sesion = useAlmacenSesion(pinia)
  if (!sesion.modoDemostracionActivo) return { activo: false }
  if (!sesion.roles?.includes('Administrador de demostración') || !sesion.contextoEmpresarial?.empresaId) {
    return { activo: true, invalido: true }
  }
  return { activo: true, sesion }
}

function errorValidacion(incidencias) {
  const error = new Error('Los datos no cumplen el contrato comercial configurado.')
  error.api = {
    tipo: 'validacion', estado: 422, claveMensaje: 'errores.api.validacion',
    erroresCampos: Object.fromEntries(incidencias.map(({ path }) => [path.join('.'), ['crm.validaciones.campoInvalido']])),
  }
  return error
}

/** Capa local explícita; en producción todas las lecturas vuelven al servicio API configurado. */
export function crearServicioCrmDemostracion({ recurso, servicioApi, esquemaCreacion, esquemaActualizacion = esquemaCreacion, operacionesDemostracion = [], consultasDemostracion = [], aislarPorSesion = false }) {
  const contextoServicio = (modo) => ({
    empresaId: modo.sesion.contextoEmpresarial.empresaId,
    sucursalId: modo.sesion.contextoEmpresarial.sucursalId,
    zonaHoraria: modo.sesion.contextoEmpresarial.zonaHoraria,
    usuarioId: modo.sesion.usuarioActual.id,
    ...(aislarPorSesion ? { aislarPorSesion: true } : {}),
  })
  async function ejecutar(operacion, argumentos) {
    const modo = estadoDemostracion()
    if (!modo.activo) {
      const operacionApi = servicioApi[operacion]
      if (typeof operacionApi !== 'function') throw new ErrorServicioCrmNoDisponible(recurso)
      return operacionApi(...argumentos)
    }
    if (modo.invalido) throw Object.assign(new Error('La demostración requiere rol y contexto confirmados.'), { api: { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado' } })
    if (operacion !== 'listar' && operacion !== 'consultar') {
      const { autorizarEnSesionActual } = await import('@/compartido/composables/useAutorizacion')
      if (!autorizarEnSesionActual(permisoLocal)) throw Object.assign(new Error('La operación requiere el rol local de demostración.'), { api: { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado' } })
    }
    if (!cargarAdaptador) throw new ErrorServicioCrmNoDisponible(recurso)
    const adaptador = await cargarAdaptador()
    const servicioLocal = adaptador[`${recurso}DemostracionAdaptador`]
    if (!servicioLocal) throw new TypeError(`Adaptador local no disponible para ${recurso}.`)
    const contexto = contextoServicio(modo)
    const [idODatos, datosUOpciones, opciones = {}] = argumentos
    if (operacion === 'listar') return servicioLocal.listar(contexto, idODatos, datosUOpciones ?? opciones)
    if (operacion === 'consultar') return servicioLocal.consultar(contexto, idODatos, datosUOpciones ?? opciones)
    const id = operacion === 'crear' ? undefined : idODatos
    const datos = operacion === 'crear' ? idODatos : datosUOpciones
    const opcionesHttp = operacion === 'crear' ? datosUOpciones ?? opciones : opciones
    const resultado = await (operacion === 'crear' ? esquemaCreacion : esquemaActualizacion).safeParseAsync(datos)
    if (!resultado.success) throw errorValidacion(resultado.error.issues)
    return operacion === 'crear'
      ? servicioLocal.crear(contexto, resultado.data, opcionesHttp)
      : servicioLocal.actualizar(contexto, id, resultado.data, opcionesHttp)
  }

  async function ejecutarOperacionDemostracion(operacion, argumentos) {
    const modo = estadoDemostracion()
    if (!modo.activo || modo.invalido) throw new ErrorServicioCrmNoDisponible(recurso)
    const { autorizarEnSesionActual } = await import('@/compartido/composables/useAutorizacion')
    if (!autorizarEnSesionActual(permisoLocal)) throw Object.assign(new Error('La operación requiere el rol local de demostración.'), { api: { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado' } })
    if (!cargarAdaptador) throw new ErrorServicioCrmNoDisponible(recurso)
    const adaptador = await cargarAdaptador()
    const servicioLocal = adaptador[`${recurso}DemostracionAdaptador`]
    const operacionLocal = servicioLocal?.[operacion]
    if (typeof operacionLocal !== 'function') throw new ErrorServicioCrmNoDisponible(`${recurso}.${operacion}`)
    return operacionLocal(contextoServicio(modo), ...argumentos)
  }

  async function ejecutarConsultaDemostracion(operacion, argumentos) {
    const modo = estadoDemostracion()
    if (!modo.activo || modo.invalido || !cargarAdaptador) throw new ErrorServicioCrmNoDisponible(recurso)
    const adaptador = await cargarAdaptador()
    const servicioLocal = adaptador[`${recurso}DemostracionAdaptador`]
    const consultaLocal = servicioLocal?.[operacion]
    if (typeof consultaLocal !== 'function') throw new ErrorServicioCrmNoDisponible(`${recurso}.${operacion}`)
    if (operacion === 'consultarMias') argumentos = [{ ...argumentos[0], usuarioId: modo.sesion.usuarioActual.id, signal: argumentos[1]?.signal }]
    return consultaLocal(contextoServicio(modo), ...argumentos)
  }

  return Object.freeze({
    ...servicioApi,
    listar: (...argumentos) => estadoDemostracion().activo ? ejecutar('listar', argumentos) : servicioApi.listar(...argumentos),
    consultar: (...argumentos) => estadoDemostracion().activo ? ejecutar('consultar', argumentos) : servicioApi.consultar(...argumentos),
    crear: (...argumentos) => ejecutar('crear', argumentos),
    actualizar: (...argumentos) => ejecutar('actualizar', argumentos),
    actualizarParcial: (...argumentos) => ejecutar('actualizarParcial', argumentos),
    ...Object.fromEntries(consultasDemostracion.map((operacion) => [operacion, (...argumentos) => ejecutarConsultaDemostracion(operacion, argumentos)])),
    ...Object.fromEntries(operacionesDemostracion.map((operacion) => [operacion, (...argumentos) => ejecutarOperacionDemostracion(operacion, argumentos)])),
  })
}
