export {
  normalizarErrorApi,
  obtenerIdentificadorDesdeRespuesta,
} from './errores'
export {
  actualizar,
  actualizarParcial,
  crear,
  descargarArchivo,
  eliminar,
  enviarFormulario,
  obtener,
} from './solicitudes'
export {
  ColeccionApiSchema,
  ErrorApiSchema,
  ErrorValidacionApiSchema,
  IdentificadorSolicitudSchema,
  MetadatosApiSchema,
  RecursoApiSchema,
  RespuestaExitosaApiSchema,
  RespuestaSinContenidoSchema,
  validarErrorApi,
  validarRespuestaExitosa,
} from '@/compartido/contratos/api.contratos'
export { interpretarPaginacion } from '@/compartido/contratos/paginacion.contratos'
