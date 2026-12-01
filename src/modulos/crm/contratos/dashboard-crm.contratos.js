import { z } from 'zod'

const DecimalCrmSchema = z.union([z.number().finite(), z.string().regex(/^-?\d+(?:\.\d+)?$/)])
const DistribucionCrmSchema = z.object({
  id: z.string(), nombre: z.string(),
  elementos: z.array(z.object({ id: z.string(), nombre: z.string(), claveNombre: z.string().optional(), cantidad: z.number().int().nonnegative() }).strict()),
}).strict()
const OpcionCrmSchema = z.object({ id: z.string(), nombre: z.string() }).strict()
const OpcionesReporteCrmSchema = z.object({
  lineas: z.array(OpcionCrmSchema).nullable(), ejecutivos: z.array(OpcionCrmSchema).nullable(),
  filtros: z.array(z.enum(['canal', 'vinculacion', 'asignacion'])),
}).strict()
const IndicadorCrmSchema = z.object({
  identificador: z.string().min(1), valor: DecimalCrmSchema.nullable(),
  tipo: z.enum(['cantidad', 'porcentual', 'monetario']), moneda: z.string().regex(/^[A-Z]{3}$/).nullable().optional(),
  unidad: z.string().nullable().optional(), convencionPorcentual: z.enum(['fraccion', 'directo']).optional(),
  disponibilidad: z.enum(['disponible', 'noDisponible', 'noAutorizado']),
}).strict()

export const FiltrosDashboardCrmSchema = z.object({
  periodoId: z.enum(['hoy', 'ayer', 'semana-actual', 'semana-anterior', 'mes-actual', 'mes-anterior', 'trimestre-actual', 'anio-actual', 'personalizado']).optional(),
  fechaInicial: z.string().date().nullable().optional(), fechaFinal: z.string().date().nullable().optional(),
  categoria: z.string().nullable().optional(), estado: z.string().nullable().optional(), etapa: z.string().nullable().optional(),
  origen: z.string().nullable().optional(), responsable: z.string().nullable().optional(), moneda: z.string().regex(/^[A-Z]{3}$/).nullable().optional(),
  lineaNegocioId: z.string().min(1).nullable().optional(),
  canal: z.enum(['web', 'whatsapp', 'correo', 'llamada', 'capturaAdministrativa']).nullable().optional(),
  vinculacion: z.enum(['vinculada', 'sinVincular']).nullable().optional(),
  asignacion: z.enum(['vigente', 'sinAsignar']).nullable().optional(),
}).strict().superRefine((filtros, contexto) => {
  if (filtros.fechaInicial && filtros.fechaFinal && filtros.fechaInicial > filtros.fechaFinal) {
    contexto.addIssue({ code: 'custom', path: ['fechaFinal'], message: 'El periodo final debe ser posterior al inicial.' })
  }
})

export const DashboardCrmSchema = z.object({
  estado: z.enum(['disponible', 'noDisponible', 'noAutorizado']),
  indicadores: z.array(IndicadorCrmSchema),
  etapas: z.array(z.object({ id: z.string(), nombre: z.string(), claveNombre: z.string().optional(), cantidad: z.number().int().nonnegative() }).strict()),
  distribuciones: z.array(DistribucionCrmSchema),
  valoresPipeline: z.array(z.object({ moneda: z.string().regex(/^[A-Z]{3}$/), valor: DecimalCrmSchema }).strict()),
  registros: z.record(z.string(), z.array(z.record(z.string(), z.unknown()))),
  opciones: OpcionesReporteCrmSchema.optional(),
  parcial: z.boolean().optional(),
  cobertura: z.record(z.string(), z.boolean()).optional(),
  actualizadoEn: z.string().datetime({ offset: true }).nullable(),
  metadatos: z.object({ empresaId: z.string(), sucursalId: z.string().nullable(), demostracion: z.boolean() }).strict(),
}).strict()

export const PaginaReporteCrmSchema = z.object({
  estado: z.enum(['disponible', 'noDisponible', 'noAutorizado']),
  registros: z.array(z.record(z.string(), z.unknown())),
  etapas: z.array(z.object({ id: z.string(), nombre: z.string(), claveNombre: z.string().optional(), cantidad: z.number().int().nonnegative() }).strict()).optional(),
  opciones: OpcionesReporteCrmSchema.optional(),
  parcial: z.boolean().optional(),
  total: z.number().int().nonnegative().nullable(), pagina: z.number().int().positive(), porPagina: z.number().int().positive(),
  resumen: z.object({
    total: z.number().int().nonnegative().optional(),
    ganadas: z.number().int().nonnegative().optional(),
    cerradas: z.number().int().nonnegative().optional(),
    tasa: DecimalCrmSchema.nullable().optional(),
    porMoneda: z.array(z.object({ moneda: z.string().regex(/^[A-Z]{3}$/), valor: DecimalCrmSchema }).strict()).optional(),
  }).strict().nullable(),
  metadatos: z.object({ empresaId: z.string(), sucursalId: z.string().nullable(), demostracion: z.boolean() }).strict(),
}).strict()

export function validarFiltrosDashboardCrm(filtros) { return FiltrosDashboardCrmSchema.parse(filtros) }
export function validarDashboardCrm(datos) { return DashboardCrmSchema.parse(datos) }
export function validarPaginaReporteCrm(datos) { return PaginaReporteCrmSchema.parse(datos) }
