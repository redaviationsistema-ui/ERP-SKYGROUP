import { getActivePinia } from 'pinia'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import { requisitosHistorialCotizacion } from '../configuraciones/historial-comercial.configuracion'
import { IdentificadorCrmSchema } from '../contratos/crm.contratos'
import { puedeAsignacionCotizacion, servicioAsignacionesCotizacion } from './asignaciones-cotizacion.servicio'
import { servicioCotizacionesCrm } from './cotizaciones-crm.servicio'
import { servicioLlamadas } from './llamadas.servicio'
import { servicioSeguimientos } from './seguimientos.servicio'
import { servicioTareas } from './tareas.servicio'
import { servicioActividades } from './actividades.servicio'
import { servicioClientes } from './clientes.servicio'
import { servicioContactos } from './contactos.servicio'
import { servicioEmpresas } from './empresas.servicio'
import { servicioProspectos } from './prospectos.servicio'
import { servicioOportunidades } from './oportunidades.servicio'
import { servicioLineasNegocio } from './lineas-negocio.servicio'
import { servicioSolicitudesComerciales } from './solicitudes-comerciales.servicio'
import { moduloCrm } from '../modulo'
import { crearServicioCrm } from './crearServicioCrm'
import { EventoComercialSchema, EntidadesHistorialComercial, FiltrosHistorialComercialSchema } from '../contratos/historial-comercial.contratos'

const cargarAdaptador = import.meta.env.DEV && !import.meta.env.PROD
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
  const usuario = sesion.usuarioActual
  const permisos = sesion.permisos
  const vigente = () => sesion.modoDemostracionActivo && sesion.contextoEmpresarial === empresarial
    && sesion.usuarioActual === usuario && sesion.permisos === permisos
  return { empresaId: empresarial.empresaId, sucursalId: empresarial.sucursalId, zonaHoraria: empresarial.zonaHoraria, usuarioId, vigente }
}

const serviciosRecursos = {
  cotizaciones: servicioCotizacionesCrm, llamadas: servicioLlamadas, seguimientos: servicioSeguimientos,
  tareas: servicioTareas, actividades: servicioActividades, clientes: servicioClientes, contactos: servicioContactos,
  empresas: servicioEmpresas, prospectos: servicioProspectos, oportunidades: servicioOportunidades,
  lineasNegocio: servicioLineasNegocio, solicitudesComerciales: servicioSolicitudesComerciales,
}
const mismoOrigen = (a, b) => a.sistema === b?.sistema && String(a.identificador) === String(b.identificador)
  && String(a.empresaId) === String(b.empresaId) && String(a.sucursalId) === String(b.sucursalId)

export const puedeConsultarHistorialCotizacion = () => autorizarEnSesionActual(requisitosHistorialCotizacion)

function denegado() {
  return Object.assign(new Error('El historial solicitado no está autorizado en este contexto.'), {
    api: { tipo: 'autorizacion', estado: 403, claveMensaje: 'errores.api.accesoDenegado' },
  })
}

function proyectarEventos(contexto, signal) {
  const consultas = new Map()
  function consultar(tipo, id) {
    const clave = JSON.stringify([tipo, id])
    if (!consultas.has(clave)) {
      consultas.set(clave, Promise.resolve().then(async () => {
        const resultado = await serviciosRecursos[tipo]?.consultar(id, { signal })
        return resultado?.datos ?? null
      }).catch((error) => {
        if (error?.name === 'AbortError') throw error
        return null
      }))
    }
    return consultas.get(clave)
  }
  async function proyectar(evento) {
    if (!evento.cotizacion) return evento
    if (!puedeConsultarHistorialCotizacion() || !contexto.vigente()) return null
    if (['cotizacionAsignada', 'cotizacionReasignada'].includes(evento.tipo) && !puedeAsignacionCotizacion('historial')) return null
    const cotizacion = await consultar('cotizaciones', evento.cotizacion.id)
    if (!cotizacion || !mismoOrigen(evento.cotizacion.origen, cotizacion.origen)) return null
    const recurso = await consultar(evento.recurso, evento.registroId)
    if (!recurso || (evento.recurso !== 'cotizaciones' && !mismoOrigen(evento.cotizacion.origen, recurso.cotizacion?.origen))) return null
    const relaciones = await Promise.all(evento.relaciones.map(async (referencia) =>
      await consultar(referencia.tipo, referencia.id) ? referencia : null))
    return { ...evento, relaciones: relaciones.filter(Boolean) }
  }
  return { proyectar, consultar }
}

async function ejecutar(operacion, argumentos) {
  const contexto = contextoDemo()
  if (contexto && cargarAdaptador) {
    const { historialComercialDemostracionAdaptador } = await cargarAdaptador()
    const filtros = operacion === 'consultarPorEntidad' ? argumentos[2] : operacion === 'listar' ? argumentos[0] : {}
    const signal = argumentos.at(-1)?.signal
    const { proyectar, consultar } = proyectarEventos(contexto, signal)
    if (filtros.entidadTipo === 'cotizaciones') {
      if (!puedeConsultarHistorialCotizacion()) throw denegado()
      // Resolver la cotización en el contexto confirmado incluso si no existen eventos.
      await servicioCotizacionesCrm.consultar(filtros.entidadId, { signal })
    }
    if (filtros.responsableId) {
      const [tareas, ejecutivos] = await Promise.all([
        servicioTareas.listarResponsables().then(({ datos }) => datos).catch(() => []),
        puedeAsignacionCotizacion('ejecutivos') ? servicioAsignacionesCotizacion.ejecutivos(true) : [],
      ])
      if (![...tareas, ...ejecutivos].some(({ id }) => String(id) === filtros.responsableId)) throw denegado()
    }
    signal?.throwIfAborted()
    if (!contexto.vigente()) throw denegado()
    const parametros = argumentos.slice(0, -1)
    const respuesta = await historialComercialDemostracionAdaptador[operacion](contexto, ...parametros, { signal, proyectar })
    if (operacion === 'consultar' && respuesta.datos && !respuesta.datos.cotizacion) {
      // Los eventos antiguos pueden seguir visibles aunque su destino ya no exista.
      respuesta.recursoNavegable = Boolean(await consultar(respuesta.datos.recurso, respuesta.datos.registroId))
    } else if (operacion === 'consultar') {
      respuesta.recursoNavegable = true
    }
    signal?.throwIfAborted()
    if (!contexto.vigente()) throw denegado()
    return respuesta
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
    if (!EntidadesHistorialComercial.includes(tipo) || !IdentificadorCrmSchema.safeParse(id).success) {
      return Promise.reject(new TypeError('Referencia de entidad no válida.'))
    }
    const validacion = FiltrosHistorialComercialSchema.safeParse({ ...filtros, entidadTipo: tipo, entidadId: String(id) })
    if (!validacion.success) return Promise.reject(Object.assign(new TypeError('Los filtros de entidad no son válidos.'), { incidencias: validacion.error.issues }))
    return ejecutar('consultarPorEntidad', [tipo, String(id), validacion.data, opciones])
  },
})
