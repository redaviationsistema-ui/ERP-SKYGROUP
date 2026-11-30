import { validarRequisitosAutorizacion } from '@/compartido/contratos/autorizacion.contratos'

function resultado(estado, motivo) {
  return Object.freeze({ estado, autorizado: estado === 'autorizado', motivo })
}

function incluyeExactamente(valores, solicitado) {
  return Array.isArray(valores) && valores.some((valor) => typeof valor === 'string' && valor === solicitado)
}

function cumpleGrupo(actuales, requeridos, modo) {
  if (!requeridos.length) return true
  return modo === 'cualquiera'
    ? requeridos.some((requerido) => incluyeExactamente(actuales, requerido))
    : requeridos.every((requerido) => incluyeExactamente(actuales, requerido))
}

function coincideContexto(requisitos, contexto) {
  const alcance = requisitos.alcanceEmpresarial
  const necesitaEmpresa = requisitos.requiereContextoEmpresarial === true || alcance === 'empresa' || alcance === 'sucursal' || requisitos.empresaId !== undefined
  const necesitaSucursal = alcance === 'sucursal' || requisitos.sucursalId !== undefined
  if (!necesitaEmpresa && !necesitaSucursal) return { valido: true }
  const empresaId = contexto?.empresaId
  const sucursalId = contexto?.sucursalId
  if (empresaId === null || empresaId === undefined || (necesitaSucursal && (sucursalId === null || sucursalId === undefined))) {
    return { valido: false, noVerificable: true }
  }
  if (requisitos.empresaId !== undefined && String(empresaId) !== String(requisitos.empresaId)) return { valido: false }
  if (requisitos.sucursalId !== undefined && String(sucursalId) !== String(requisitos.sucursalId)) return { valido: false }
  return { valido: true }
}

/** Evaluador puro: usa coincidencias exactas y falla de forma restrictiva. */
export function evaluarPermisos(requisitos, sesion = {}) {
  const tieneRequisitos = requisitos !== undefined && requisitos !== null
  const validacion = tieneRequisitos ? validarRequisitosAutorizacion(requisitos) : null
  if (validacion && !validacion.success) return resultado('denegado', 'requisitosInvalidos')
  if (sesion.estaAutenticado !== true) {
    return resultado(sesion.estado === 'noVerificable' ? 'noVerificable' : 'denegado', 'sesionNoConfirmada')
  }
  if (!tieneRequisitos) return resultado('autorizado', 'sinRequisitosAdicionales')

  const reglas = validacion.data
  const permisos = [...(reglas.permiso ? [reglas.permiso] : []), ...(reglas.permisos ?? [])]
  const roles = [...(reglas.rol ? [reglas.rol] : []), ...(reglas.roles ?? [])]
  if (!permisos.length && !roles.length && !reglas.alcanceEmpresarial && !reglas.requiereContextoEmpresarial && reglas.empresaId === undefined && reglas.sucursalId === undefined) {
    return resultado('denegado', 'requisitosVacios')
  }

  const contexto = coincideContexto(reglas, sesion.contextoEmpresarial)
  if (contexto.noVerificable) return resultado('noVerificable', 'contextoEmpresarialNoConfirmado')
  if (!contexto.valido) return resultado('denegado', 'contextoEmpresarialNoCoincide')

  const modo = reglas.modo ?? 'todos'
  const permisosValidos = cumpleGrupo(sesion.permisos, permisos, modo)
  const rolesValidos = cumpleGrupo(sesion.roles, roles, modo)
  return permisosValidos && rolesValidos
    ? resultado('autorizado', 'requisitosConfirmados')
    : resultado('denegado', 'requisitosNoSatisfechos')
}
