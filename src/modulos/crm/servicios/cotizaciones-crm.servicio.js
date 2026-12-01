import { puedeAsignacionCotizacion } from './asignaciones-cotizacion.servicio'
import { getActivePinia } from 'pinia'
import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { RECURSO_COTIZACIONES, PERMISOS_COTIZACIONES, requisitosCotizacion } from '../configuraciones/cotizaciones-crm.configuracion'
import { PERMISOS_LINEAS_NEGOCIO } from '../configuraciones/lineas-negocio.configuracion'
import { PERMISOS_SOLICITUDES_COMERCIALES } from '../configuraciones/solicitudes-comerciales.configuracion'
import { IdentificadorCrmSchema } from '../contratos/crm.contratos'
import { ErrorServicioCrmNoDisponible } from './crearServicioCrm'

const puede = (permiso) => autorizarEnSesionActual(requisitosCotizacion(permiso))
function denegado() {
  return Object.assign(new Error('La operación de cotizaciones requiere autorización y contexto activo.'), {
    api: { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado' },
  })
}

async function ejecutar(operacion, id, datos, opciones) {
  if (import.meta.env.DEV && !import.meta.env.PROD && import.meta.env.VITE_MODO_DEMOSTRACION === 'true') {
    const pinia = getActivePinia()
    const sesion = pinia && useAlmacenSesion(pinia)
    if (sesion?.modoDemostracionActivo) {
      const contexto = sesion.contextoEmpresarial
      const usuario = sesion.usuarioActual
      const permiso = PERMISOS_COTIZACIONES[operacion === 'listar' ? 'consultar' : operacion]
      const confirmar = () => {
        if (sesion.contextoEmpresarial !== contexto || sesion.usuarioActual !== usuario || !contexto?.empresaId || !contexto?.sucursalId
          || !sesion.modoDemostracionActivo || !puede(permiso)) throw denegado()
      }
      confirmar()
      if (operacion !== 'listar') IdentificadorCrmSchema.parse(id)
      if (operacion === 'vincular') {
        if (!puede(PERMISOS_COTIZACIONES.consultar)
          || (datos?.lineaNegocioId != null && !puede(PERMISOS_LINEAS_NEGOCIO.consultar))
          || (datos?.solicitudComercialId != null && !puede(PERMISOS_SOLICITUDES_COMERCIALES.consultar))
          || !puede('crm.consultar')) throw denegado()
      }
      const { cotizacionesCrmDemostracionAdaptador: adaptador } = await import('@/desarrollo/crm/cotizaciones-crm.adaptador')
      confirmar()
      if (operacion === 'listar' || operacion === 'consultar') {
        const respuesta = operacion === 'listar'
          ? await adaptador.listar(contexto, datos, { signal: opciones?.signal, buscarPartidas: puede(PERMISOS_COTIZACIONES.partidas) })
          : await adaptador.consultar(contexto, id, opciones)
        if (!puedeAsignacionCotizacion('consultar')) return respuesta
        const { proyectarResponsabilidadCotizacion } = await import('@/desarrollo/crm/asignaciones-cotizacion.adaptador')
        confirmar()
        opciones?.signal?.throwIfAborted()
        if (!puedeAsignacionCotizacion('consultar')) return respuesta
        return { ...respuesta, datos: operacion === 'listar'
          ? respuesta.datos.map(proyectarResponsabilidadCotizacion)
          : proyectarResponsabilidadCotizacion(respuesta.datos) }
      }
      if (operacion === 'vincular') return adaptador.vincular({ ...contexto, usuarioId: usuario.id, actorHistorial: { id: usuario.id, nombre: usuario.nombre } },
        id, datos, { ...opciones, confirmar })
      return adaptador[operacion](contexto, id, opciones)
    }
  }
  throw new ErrorServicioCrmNoDisponible(RECURSO_COTIZACIONES.id)
}

export const servicioCotizacionesCrm = Object.freeze({
  disponible: Boolean(RECURSO_COTIZACIONES.endpoint),
  listar: (parametros, opciones) => ejecutar('listar', null, parametros, opciones),
  consultar: (id, opciones) => ejecutar('consultar', id, null, opciones),
  partidas: (id, opciones) => ejecutar('partidas', id, null, opciones),
  vincular: (id, datos, opciones) => ejecutar('vincular', id, datos, opciones),
})
