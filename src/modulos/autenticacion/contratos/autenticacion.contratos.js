import { z } from 'zod'
import { ErrorApiSchema } from '@/compartido/contratos/api.contratos'
import {
  EstadoSesionSchema,
  IdentificadorSesionSchema,
  SesionAutenticadaSchema,
  UsuarioAutenticadoSchema,
} from './sesion.contratos'

export { ErrorApiSchema, EstadoSesionSchema, UsuarioAutenticadoSchema }

export const CredencialesInicioSesionSchema = z.object({
  correo: z.string().email(),
  // Deliberadamente sin trim ni límite máximo: el backend define las reglas definitivas.
  contrasena: z.string().min(1),
})

export const SolicitudRecuperacionContrasenaSchema = z.object({
  correo: z.string().email(),
})

export const RestablecimientoContrasenaSchema = z.object({
  correo: z.string().email(),
  token: z.string().min(1),
  contrasena: z.string().min(1),
  confirmacionContrasena: z.string().min(1),
}).refine((datos) => datos.contrasena === datos.confirmacionContrasena, {
  path: ['confirmacionContrasena'],
  message: 'La confirmación debe coincidir con la contraseña.',
})

export const RespuestaAutenticacionSchema = z.object({
  usuario: UsuarioAutenticadoSchema,
  sesion: SesionAutenticadaSchema,
  /** Credencial opcional solo en memoria para consumidores Bearer; nunca persistirla aquí. */
  credencial: z.string().min(1).optional(),
})

export const RespuestaSesionSchema = z.object({
  usuario: UsuarioAutenticadoSchema.optional(),
  sesion: EstadoSesionSchema,
}).superRefine((respuesta, contexto) => {
  if (respuesta.sesion.autenticada && !respuesta.usuario) {
    contexto.addIssue({ code: 'custom', path: ['usuario'], message: 'Falta la identidad autenticada.' })
  }
  if (!respuesta.sesion.autenticada && respuesta.usuario) {
    contexto.addIssue({ code: 'custom', path: ['usuario'], message: 'Una sesión no autenticada no puede incluir identidad.' })
  }
})

export const IdentidadRespuestaSchema = z.object({ usuario: UsuarioAutenticadoSchema })
export const RespuestaErrorAutenticacionSchema = ErrorApiSchema

export class ErrorContratoAutenticacion extends Error {
  constructor(parte, incidencias = []) {
    super('La respuesta de autenticación no cumple el contrato esperado.')
    this.name = 'ErrorContratoAutenticacion'
    this.tipo = 'contrato'
    this.parte = parte
    this.incidencias = incidencias.map(({ code, path }) => ({
      codigo: code,
      ruta: path.map(String),
    }))
  }
}

export function validarContratoAutenticacion(esquema, valor, parte) {
  const resultado = esquema.safeParse(valor)
  if (!resultado.success) throw new ErrorContratoAutenticacion(parte, resultado.error.issues)
  return resultado.data
}

export function esIdentificadorAutenticacion(valor) {
  return IdentificadorSesionSchema.safeParse(valor).success
}
