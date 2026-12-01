import { registrarCambioCotizacion } from './historial-comercial.demostracion'
import {
  ActorAsignacionSchema, AsignacionCotizacionSchema, AsignarCotizacionSchema, EjecutivoCotizacionSchema,
  EstadoAsignacionCotizacionSchema, HistorialAsignacionCotizacionSchema, ReasignarCotizacionSchema, ResumenResponsabilidadSchema,
} from '@/modulos/crm/contratos/asignaciones-cotizacion.contratos'
import { ResumenCotizacionSchema } from '@/modulos/crm/contratos/cotizaciones-crm.contratos'
import { contextoDemostracion, identidadDemostracion } from '../demostracion.configuracion'
import { cotizacionesCrmDemostracionAdaptador as cotizaciones } from './cotizaciones-crm.adaptador'

const { empresaId, sucursalId } = contextoDemostracion
const directorio = [
  { id: identidadDemostracion.id, nombre: identidadDemostracion.nombre, activo: true, empresaId, sucursalId },
  { id: 'ejecutivo-cotizacion-local-2', nombre: 'Ejecutivo Comercial de Prueba', activo: true, empresaId, sucursalId },
  { id: 'ejecutivo-cotizacion-local-inactivo', nombre: 'Ejecutivo Histórico de Prueba', activo: false, empresaId, sucursalId },
  { id: 'ejecutivo-cotizacion-local-ajeno', nombre: 'Ejecutivo de Otra Sucursal', activo: true, empresaId, sucursalId: 'sucursal-de-prueba-ajena' },
].map((ejecutivo) => EjecutivoCotizacionSchema.parse(ejecutivo))
const cambios = new Map()
const mismoContexto = (a, b) => String(a.empresaId) === String(b.empresaId) && String(a.sucursalId) === String(b.sucursalId)
const clave = ({ origen }) => JSON.stringify([origen.sistema, String(origen.identificador), String(origen.empresaId), String(origen.sucursalId)])
const historial = (cotizacion) => cambios.get(clave(cotizacion)) ?? []
const actual = (cotizacion) => historial(cotizacion).at(-1) ?? null
export const proyectarResponsabilidadCotizacion = (cotizacion) => {
  const vigente = actual(cotizacion)
  const asignacion = vigente && ResumenResponsabilidadSchema.parse({ id: vigente.id, ejecutivo: vigente.ejecutivo })
  return { ...cotizacion, asignacion }
}
function error(estado, tipo, claveMensaje) {
  return Object.assign(new Error(claveMensaje), { api: { estado, tipo, claveMensaje, erroresCampos: {} } })
}
function conflicto() { return error(409, 'conflicto', 'crm.asignacionesCotizacion.conflicto') }
async function resumen(contexto, id, opciones) {
  const { datos } = await cotizaciones.consultar(contexto, id, opciones)
  return ResumenCotizacionSchema.parse(Object.fromEntries(Object.keys(ResumenCotizacionSchema.shape).map((campo) => [campo, datos[campo]])))
}

export const asignacionesCotizacionDemostracionAdaptador = Object.freeze({
  ejecutivos(contexto, { incluirInactivos = false } = {}) {
    return directorio.filter((ejecutivo) => mismoContexto(contexto, ejecutivo) && (incluirInactivos || ejecutivo.activo))
      .map((ejecutivo) => EjecutivoCotizacionSchema.parse(ejecutivo))
  },
  async consultar(contexto, id, opciones) {
    return EstadoAsignacionCotizacionSchema.parse(proyectarResponsabilidadCotizacion(await resumen(contexto, id, opciones)))
  },
  async historial(contexto, id, opciones) {
    const cotizacion = await resumen(contexto, id, opciones)
    return HistorialAsignacionCotizacionSchema.parse({ ...proyectarResponsabilidadCotizacion(cotizacion), historial: [...historial(cotizacion)].reverse() })
  },
  async listar(contexto, parametros, { soloMias, actor, signal } = {}) {
    const filtro = parametros?.filter ?? {}
    const resultado = await cotizaciones.listar(contexto, parametros, {
      signal,
      incluir(cotizacion) {
        const asignacion = actual(cotizacion)
        const responsable = asignacion?.ejecutivo.id
        return (!soloMias || (responsable != null && String(responsable) === String(actor.id)))
          && (!filtro.responsableId || String(responsable) === String(filtro.responsableId))
          && (!filtro.estadoAsignacion || filtro.estadoAsignacion === (asignacion ? 'vigente' : 'sinAsignar'))
      },
    })
    return { ...resultado, datos: resultado.datos.map((cotizacion) => EstadoAsignacionCotizacionSchema.parse(proyectarResponsabilidadCotizacion(cotizacion))) }
  },
  async guardar(contexto, id, entrada, { reasignar, actor, confirmar, signal } = {}) {
    const datos = (reasignar ? ReasignarCotizacionSchema : AsignarCotizacionSchema).safeParse(entrada)
    if (!datos.success) throw error(422, 'validacion', 'crm.asignacionesCotizacion.datosInvalidos')
    const cotizacion = await resumen(contexto, id, { signal })
    const ejecutivo = directorio.find((item) => String(item.id) === String(datos.data.ejecutivoId) && mismoContexto(item, contexto) && item.activo)
    if (!ejecutivo) throw error(422, 'validacion', 'crm.asignacionesCotizacion.ejecutivoNoDisponible')
    confirmar?.()
    signal?.throwIfAborted()
    const anterior = actual(cotizacion)
    if (reasignar ? anterior?.id !== datos.data.asignacionEsperadaId : anterior != null) throw conflicto()
    if (anterior && String(anterior.ejecutivo.id) === String(ejecutivo.id)) throw conflicto()
    const nueva = AsignacionCotizacionSchema.parse({
      id: crypto.randomUUID(), cotizacionId: cotizacion.id, origen: cotizacion.origen, folio: cotizacion.folio,
      ejecutivo: ActorAsignacionSchema.parse(ejecutivo), usuario: ActorAsignacionSchema.parse(actor),
      fecha: new Date().toISOString(), motivo: datos.data.motivo || null, responsableAnterior: anterior?.ejecutivo ?? null,
      estado: 'vigente',
    })
    // La comprobación de versión y la escritura comparten el mismo turno síncrono.
    const previas = historial(cotizacion)
    registrarCambioCotizacion({ ...contexto, usuarioId: actor.id }, cotizacion, {
      tipo: anterior ? 'cotizacionReasignada' : 'cotizacionAsignada',
      fechaHora: nueva.fecha, motivo: nueva.motivo, autor: nueva.usuario, responsable: nueva.ejecutivo,
      responsableAnterior: nueva.responsableAnterior,
      estadoAnterior: anterior?.estado ?? null, estadoPosterior: nueva.estado,
    })
    cambios.set(clave(cotizacion), anterior
      ? [...previas.slice(0, -1), { ...anterior, estado: 'reemplazada' }, nueva] : [nueva])
    return { datos: AsignacionCotizacionSchema.parse(nueva), estado: reasignar ? 200 : 201 }
  },
})
