import { getActivePinia } from 'pinia'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import { moduloCrm } from '../modulo'
import { crearServicioCrm } from './crearServicioCrm'
import { EventoComercialSchema, EntidadesHistorialComercial, FiltrosHistorialComercialSchema } from '../contratos/historial-comercial.contratos'

const cargarAdaptador = import.meta.env.DEV && !import.meta.env.PROD
  && import.meta.env.VITE_MODO_DEMOSTRACION === 'true'
  ? () => import('@/desarrollo/crm/historial-comercial.demostracion') : null
const servicioApi = crearServicioCrm({
  id: 'historial-comercial',
  endpoint: null,
  operaciones: ['listar', 'consultar'],
  requisitosLectura: moduloCrm.requisitosAutorizacion,
  esquemas: { registro: EventoComercialSchema, crear: EventoComercialSchema, actualizar: EventoComercialSchema, actualizarParcial: EventoComercialSchema },
  paginacion: { modo: 'contratoCompartido', adaptador: null },
})

function contextoDemo() {
  if (!import.meta.env.DEV || import.meta.env.PROD || import.meta.env.VITE_MODO_DEMOSTRACION !== 'true') return null
  const pinia = getActivePinia()
  if (!pinia) return null
  const sesion = useAlmacenSesion(pinia)
  if (!sesion.modoDemostracionActivo || !sesion.roles?.includes('Administrador de demostración')) return null
  const empresarial = sesion.contextoEmpresarial
  const usuarioId = sesion.usuarioActual?.id
  if (!empresarial?.empresaId || !empresarial?.sucursalId || !usuarioId) return null
  if (!autorizarEnSesionActual(moduloCrm.requisitosAutorizacion)) return null
  return { empresaId: empresarial.empresaId, sucursalId: empresarial.sucursalId, zonaHoraria: empresarial.zonaHoraria, usuarioId }
}

async function ejecutar(operacion, argumentos) {
  const contexto = contextoDemo()
  if (contexto && cargarAdaptador) {
    const { historialComercialDemostracionAdaptador } = await cargarAdaptador()
    return historialComercialDemostracionAdaptador[operacion](contexto, ...argumentos)
  }
  if (operacion === 'consultarPorEntidad') {
    const [tipo, id, filtros, opciones] = argumentos
    return servicioApi.listar({ ...filtros, filter: { ...(filtros.filter ?? {}), entidadTipo: tipo, entidadId: id } }, opciones)
  }
  return servicioApi[operacion](...argumentos)
}

export const servicioHistorialComercial = Object.freeze({
  disponible: servicioApi.disponible,
  listar(filtros = {}, opciones = {}) {
    const validacion = FiltrosHistorialComercialSchema.safeParse(filtros)
    if (!validacion.success) return Promise.reject(Object.assign(new TypeError('Los filtros del historial no son válidos.'), { incidencias: validacion.error.issues }))
    return ejecutar('listar', [validacion.data, opciones])
  },
  consultar(id, opciones = {}) {
    if (typeof id !== 'string' || !/^[\w-]{1,180}$/.test(id)) return Promise.reject(new TypeError('Identificador de evento no válido.'))
    return ejecutar('consultar', [id, opciones])
  },
  consultarPorEntidad(tipo, id, filtros = {}, opciones = {}) {
    if (!EntidadesHistorialComercial.includes(tipo) || typeof id !== 'string' || !/^[\w-]{1,160}$/.test(id)) {
      return Promise.reject(new TypeError('Referencia de entidad no válida.'))
    }
    const validacion = FiltrosHistorialComercialSchema.safeParse({ ...filtros, entidadTipo: tipo, entidadId: id })
    if (!validacion.success) return Promise.reject(Object.assign(new TypeError('Los filtros de entidad no son válidos.'), { incidencias: validacion.error.issues }))
    return ejecutar('consultarPorEntidad', [tipo, id, validacion.data, opciones])
  },
})
