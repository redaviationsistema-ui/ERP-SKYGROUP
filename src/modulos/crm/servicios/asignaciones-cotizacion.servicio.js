import { getActivePinia } from 'pinia'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import { PERMISOS_ASIGNACIONES_COTIZACION as P, RECURSO_ASIGNACIONES_COTIZACION } from '../configuraciones/asignaciones-cotizacion.configuracion'
import { requisitosCotizacion } from '../configuraciones/cotizaciones-crm.configuracion'
import { AsignacionCotizacionSchema } from '../contratos/asignaciones-cotizacion.contratos'
import { IdentificadorCrmSchema } from '../contratos/crm.contratos'
import { ErrorServicioCrmNoDisponible } from './crearServicioCrm'

export const puedeAsignacionCotizacion = (operacion) => Boolean(P[operacion])
  && autorizarEnSesionActual(requisitosCotizacion(P[operacion]))

async function ejecutar(operacion, id, datos, opciones = {}) {
  if (import.meta.env.DEV && !import.meta.env.PROD && import.meta.env.VITE_MODO_DEMOSTRACION === 'true') {
    const pinia = getActivePinia()
    const sesion = pinia && useAlmacenSesion(pinia)
    if (sesion?.modoDemostracionActivo) {
      const contexto = sesion.contextoEmpresarial
      const usuario = sesion.usuarioActual
      const mutacion = operacion === 'asignar' || operacion === 'reasignar'
      function confirmar() {
        opciones.signal?.throwIfAborted()
        if (!contexto?.empresaId || !contexto?.sucursalId || !usuario?.id
          || sesion.contextoEmpresarial !== contexto || sesion.usuarioActual !== usuario || !sesion.modoDemostracionActivo
          || !puedeAsignacionCotizacion(operacion)
          || (mutacion && (!puedeAsignacionCotizacion('consultar') || !puedeAsignacionCotizacion('ejecutivos')))) {
          throw Object.assign(new Error('Se requiere permiso explícito y sesión contextual vigente.'), {
            api: { estado: 403, tipo: 'autorizacion', claveMensaje: 'errores.api.accesoDenegado' },
          })
        }
      }
      confirmar()
      if (id !== null) IdentificadorCrmSchema.parse(id)
      const { asignacionesCotizacionDemostracionAdaptador: adaptador } = await import('@/desarrollo/crm/asignaciones-cotizacion.adaptador')
      confirmar()
      if (operacion === 'ejecutivos') return adaptador.ejecutivos(contexto, { incluirInactivos: datos === true })
      const actor = { id: usuario.id, nombre: usuario.nombre }
      if (operacion === 'mias' || (operacion === 'consultar' && id === null)) {
        const parametros = operacion === 'mias'
          ? { ...datos, filter: { ...datos?.filter, responsableId: undefined } } : datos
        return adaptador.listar(contexto, parametros, { soloMias: operacion === 'mias', actor, signal: opciones.signal })
      }
      if (!mutacion) {
        const registro = await adaptador[operacion](contexto, id, { signal: opciones.signal })
        confirmar()
        return { datos: registro, estado: 200 }
      }
      const respuesta = await adaptador.guardar(contexto, id, datos, { reasignar: operacion === 'reasignar', actor, confirmar, signal: opciones.signal })
      const asignacion = AsignacionCotizacionSchema.parse(respuesta.datos)
      if (String(asignacion.cotizacionId) !== String(id) || asignacion.estado !== 'vigente'
        || String(asignacion.ejecutivo.id) !== String(datos.ejecutivoId)
        || String(asignacion.origen.empresaId) !== String(contexto.empresaId) || String(asignacion.origen.sucursalId) !== String(contexto.sucursalId)) {
        throw new Error('Respuesta de asignación inválida.')
      }
      return { ...respuesta, datos: asignacion }
    }
  }
  throw new ErrorServicioCrmNoDisponible(RECURSO_ASIGNACIONES_COTIZACION.id)
}
export const servicioAsignacionesCotizacion = Object.freeze({
  disponible: Boolean(RECURSO_ASIGNACIONES_COTIZACION.endpoint),
  consultar: (id, opciones) => ejecutar('consultar', id, null, opciones),
  listar: (datos, opciones) => ejecutar('consultar', null, datos, opciones),
  mias: (datos, opciones) => ejecutar('mias', null, datos, opciones),
  ejecutivos: (incluirInactivos = false) => ejecutar('ejecutivos', null, incluirInactivos),
  historial: (id, opciones) => ejecutar('historial', id, null, opciones),
  asignar: (id, datos, opciones) => ejecutar('asignar', id, datos, opciones),
  reasignar: (id, datos, opciones) => ejecutar('reasignar', id, datos, opciones),
})
