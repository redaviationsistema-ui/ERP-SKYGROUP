import { getActivePinia } from 'pinia'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import { ErrorServicioCrmNoDisponible } from './crearServicioCrm'

const permisoLocal = import.meta.env.DEV && !import.meta.env.PROD
  ? Object.freeze({ roles: ['Administrador de demostración'], alcanceEmpresarial: 'empresa' }) : null
const cargarAdaptador = import.meta.env.DEV && !import.meta.env.PROD
  ? () => import('@/desarrollo/crm/clientes-contactos.adaptador') : null

function estadoDemostracion(permitirSinRol = false) {
  if (!import.meta.env.DEV || import.meta.env.PROD || import.meta.env.VITE_MODO_DEMOSTRACION !== 'true') return { activo: false }
  const pinia = getActivePinia()
  if (!pinia) return { activo: false }
  const sesion = useAlmacenSesion(pinia)
  if (!sesion.modoDemostracionActivo) return { activo: false }
  if ((!permitirSinRol && !sesion.roles?.includes('Administrador de demostración')) || !sesion.contextoEmpresarial?.empresaId) {
    return { activo: true, invalido: true }
  }
  return { activo: true, sesion }
}

export function obtenerContextoCrmLocalVigente(permiso) {
  const modo = estadoDemostracion()
  if (!modo.activo) return null
  const sesion = modo.sesion
  const contexto = sesion?.contextoEmpresarial
  const usuario = sesion?.usuarioActual
  const requisitos = { permiso, alcanceEmpresarial: 'sucursal' }
  function confirmarContextoLocal() {
    if (!contexto?.sucursalId || !usuario?.id || !sesion.modoDemostracionActivo
      || sesion.contextoEmpresarial !== contexto || sesion.usuarioActual !== usuario
      || !sesion.roles?.includes('Administrador de demostración') || !autorizarEnSesionActual(requisitos)) {
      throw Object.assign(new Error('La operación CRM requiere autorización y contexto vigente.'), {
        api: { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado', erroresCampos: {} },
      })
    }
  }
  confirmarContextoLocal()
  return Object.freeze({ ...contexto, usuarioId: usuario.id, confirmarContextoLocal })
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
export function crearServicioCrmDemostracion({ recurso, servicioApi, esquemaCreacion, esquemaActualizacion = esquemaCreacion, operacionesDemostracion = [], consultasDemostracion = [], aislarPorSesion = false, permisosReferencias = {}, configurarContexto, permitirLecturaLocal }) {
  const estado = (operacion) => estadoDemostracion(permitirLecturaLocal?.(operacion))
  const contextoServicio = (modo, operacion) => ({
    empresaId: modo.sesion.contextoEmpresarial.empresaId,
    sucursalId: modo.sesion.contextoEmpresarial.sucursalId,
    zonaHoraria: modo.sesion.contextoEmpresarial.zonaHoraria,
    usuarioId: modo.sesion.usuarioActual.id,
    ...(aislarPorSesion ? { aislarPorSesion: true } : {}),
    ...configurarContexto?.(modo.sesion, operacion),
  })
  async function ejecutar(operacion, argumentos) {
    const modo = estado(operacion)
    if (!modo.activo) {
      const operacionApi = servicioApi[operacion]
      if (typeof operacionApi !== 'function') throw new ErrorServicioCrmNoDisponible(recurso)
      return operacionApi(...argumentos)
    }
    if (modo.invalido) throw Object.assign(new Error('La demostración requiere rol y contexto confirmados.'), { api: { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado' } })
    if (operacion !== 'listar' && operacion !== 'consultar') {
      const { autorizarEnSesionActual } = await import('@/compartido/composables/useAutorizacion')
      const datos = operacion === 'crear' ? argumentos[0] : argumentos[1]
      const referenciasAutorizadas = Object.entries(permisosReferencias).every(([campo, permiso]) =>
        datos?.[campo] == null || autorizarEnSesionActual({ permiso, alcanceEmpresarial: 'empresa', requiereContextoEmpresarial: true }))
      if (!referenciasAutorizadas || !autorizarEnSesionActual(permisoLocal)) throw Object.assign(new Error('La operación requiere el rol local de demostración.'), { api: { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado' } })
    }
    if (!cargarAdaptador) throw new ErrorServicioCrmNoDisponible(recurso)
    const contexto = contextoServicio(modo, operacion)
    const adaptador = await cargarAdaptador()
    contexto.confirmarContextoLocal?.()
    const servicioLocal = adaptador[`${recurso}DemostracionAdaptador`]
    if (!servicioLocal) throw new TypeError(`Adaptador local no disponible para ${recurso}.`)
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
    const modo = estado(operacion)
    if (!modo.activo || modo.invalido) throw new ErrorServicioCrmNoDisponible(recurso)
    const { autorizarEnSesionActual } = await import('@/compartido/composables/useAutorizacion')
    if (!autorizarEnSesionActual(permisoLocal)) throw Object.assign(new Error('La operación requiere el rol local de demostración.'), { api: { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado' } })
    if (!cargarAdaptador) throw new ErrorServicioCrmNoDisponible(recurso)
    const contexto = contextoServicio(modo, operacion)
    const adaptador = await cargarAdaptador()
    contexto.confirmarContextoLocal?.()
    const servicioLocal = adaptador[`${recurso}DemostracionAdaptador`]
    const operacionLocal = servicioLocal?.[operacion]
    if (typeof operacionLocal !== 'function') throw new ErrorServicioCrmNoDisponible(`${recurso}.${operacion}`)
    return operacionLocal(contexto, ...argumentos)
  }

  async function ejecutarConsultaDemostracion(operacion, argumentos) {
    const modo = estado(operacion)
    if (!modo.activo || modo.invalido || !cargarAdaptador) throw new ErrorServicioCrmNoDisponible(recurso)
    const contexto = contextoServicio(modo, operacion)
    const adaptador = await cargarAdaptador()
    contexto.confirmarContextoLocal?.()
    const servicioLocal = adaptador[`${recurso}DemostracionAdaptador`]
    const consultaLocal = servicioLocal?.[operacion]
    if (typeof consultaLocal !== 'function') throw new ErrorServicioCrmNoDisponible(`${recurso}.${operacion}`)
    if (operacion === 'consultarMias') argumentos = [{ ...argumentos[0], usuarioId: modo.sesion.usuarioActual.id, signal: argumentos[1]?.signal }]
    return consultaLocal(contexto, ...argumentos)
  }

  return Object.freeze({
    ...servicioApi,
    listar: (...argumentos) => estado('listar').activo ? ejecutar('listar', argumentos) : servicioApi.listar(...argumentos),
    consultar: (...argumentos) => estado('consultar').activo ? ejecutar('consultar', argumentos) : servicioApi.consultar(...argumentos),
    crear: (...argumentos) => ejecutar('crear', argumentos),
    actualizar: (...argumentos) => ejecutar('actualizar', argumentos),
    actualizarParcial: (...argumentos) => ejecutar('actualizarParcial', argumentos),
    ...Object.fromEntries(consultasDemostracion.map((operacion) => [operacion, (...argumentos) => ejecutarConsultaDemostracion(operacion, argumentos)])),
    ...Object.fromEntries(operacionesDemostracion.map((operacion) => [operacion, (...argumentos) => ejecutarOperacionDemostracion(operacion, argumentos)])),
  })
}
