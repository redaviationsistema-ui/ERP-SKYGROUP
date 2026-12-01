import { moduloCrm } from '../modulo'
import {
  EmpresaActualizacionParcialSchema,
  EmpresaActualizacionSchema,
  EmpresaCreacionSchema,
  EmpresaLecturaSchema,
} from '../contratos/empresas.contratos'
import {
  ClienteActualizacionParcialSchema,
  ClienteActualizacionSchema,
  ClienteCreacionSchema,
  ClienteLecturaSchema,
} from '../contratos/clientes.contratos'
import {
  ContactoActualizacionParcialSchema,
  ContactoActualizacionSchema,
  ContactoCreacionSchema,
  ContactoLecturaSchema,
} from '../contratos/contactos.contratos'
import {
  ProspectoActualizacionParcialSchema,
  ProspectoActualizacionSchema,
  ProspectoCreacionSchema,
  ProspectoLecturaSchema,
} from '../contratos/prospectos.contratos'
import {
  OportunidadActualizacionParcialSchema,
  OportunidadActualizacionSchema,
  OportunidadCreacionSchema,
  OportunidadLecturaSchema,
} from '../contratos/oportunidades.contratos'
import { LlamadaActualizacionParcialSchema, LlamadaActualizacionSchema, LlamadaCreacionSchema, LlamadaLecturaSchema } from '../contratos/llamadas.contratos'
import { SeguimientoActualizacionParcialSchema, SeguimientoActualizacionSchema, SeguimientoCreacionSchema, SeguimientoLecturaSchema } from '../contratos/seguimientos.contratos'
import { ActividadActualizacionParcialSchema, ActividadActualizacionSchema, ActividadCreacionSchema, ActividadLecturaSchema } from '../contratos/actividades.contratos'
import { TareaActualizacionParcialSchema, TareaActualizacionSchema, TareaCreacionSchema, TareaLecturaSchema } from '../contratos/tareas.contratos'
import {
  LineaNegocioActualizacionParcialSchema,
  LineaNegocioActualizacionSchema,
  LineaNegocioCreacionSchema,
  LineaNegocioLecturaSchema,
} from '../contratos/lineas-negocio.contratos'
import { RECURSO_LINEAS_NEGOCIO } from './lineas-negocio.configuracion'
import { RECURSO_SOLICITUDES_COMERCIALES } from './solicitudes-comerciales.configuracion'

const operacionesConsulta = Object.freeze(['listar', 'consultar'])
const respuestas = Object.freeze({ listar: 'automatica', consultar: 'automatica', crear: 'automatica', actualizar: 'automatica', actualizarParcial: 'automatica', eliminar: 'automatica' })

function crearDefinicion(id, esquemas) {
  return Object.freeze({
    id,
    endpoint: null,
    operaciones: operacionesConsulta,
    respuestas,
    requisitosLectura: moduloCrm.requisitosAutorizacion,
    requisitosPorOperacion: Object.freeze({}),
    esquemas,
    serializarFiltros: null,
    paginacion: Object.freeze({ modo: 'contratoCompartido', adaptador: null }),
  })
}

/** No hay rutas Laravel confirmadas: endpoint permanece null hasta configurarlo por ambiente autorizado. */
export const RECURSOS_CRM = Object.freeze({
  empresas: crearDefinicion('empresas', {
    registro: EmpresaLecturaSchema, crear: EmpresaCreacionSchema,
    actualizar: EmpresaActualizacionSchema, actualizarParcial: EmpresaActualizacionParcialSchema,
  }),
  clientes: crearDefinicion('clientes', {
    registro: ClienteLecturaSchema, crear: ClienteCreacionSchema,
    actualizar: ClienteActualizacionSchema, actualizarParcial: ClienteActualizacionParcialSchema,
  }),
  contactos: crearDefinicion('contactos', {
    registro: ContactoLecturaSchema, crear: ContactoCreacionSchema,
    actualizar: ContactoActualizacionSchema, actualizarParcial: ContactoActualizacionParcialSchema,
  }),
  prospectos: crearDefinicion('prospectos', {
    registro: ProspectoLecturaSchema, crear: ProspectoCreacionSchema,
    actualizar: ProspectoActualizacionSchema, actualizarParcial: ProspectoActualizacionParcialSchema,
  }),
  oportunidades: crearDefinicion('oportunidades', {
    registro: OportunidadLecturaSchema, crear: OportunidadCreacionSchema,
    actualizar: OportunidadActualizacionSchema, actualizarParcial: OportunidadActualizacionParcialSchema,
  }),
  llamadas: crearDefinicion('llamadas', {
    registro: LlamadaLecturaSchema, crear: LlamadaCreacionSchema,
    actualizar: LlamadaActualizacionSchema, actualizarParcial: LlamadaActualizacionParcialSchema,
  }),
  seguimientos: crearDefinicion('seguimientos', {
    registro: SeguimientoLecturaSchema, crear: SeguimientoCreacionSchema,
    actualizar: SeguimientoActualizacionSchema, actualizarParcial: SeguimientoActualizacionParcialSchema,
  }),
  actividades: crearDefinicion('actividades', {
    registro: ActividadLecturaSchema, crear: ActividadCreacionSchema,
    actualizar: ActividadActualizacionSchema, actualizarParcial: ActividadActualizacionParcialSchema,
  }),
  tareas: crearDefinicion('tareas', {
    registro: TareaLecturaSchema, crear: TareaCreacionSchema,
    actualizar: TareaActualizacionSchema, actualizarParcial: TareaActualizacionParcialSchema,
  }),
  lineasNegocio: RECURSO_LINEAS_NEGOCIO,
  solicitudesComerciales: RECURSO_SOLICITUDES_COMERCIALES,
})
