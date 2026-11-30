import { watch } from 'vue'
import { evaluarPermisos } from '@/compartido/utilidades/evaluarPermisos'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { obtenerNombreDestinoSeguro } from './destino-seguro'

const RUTA_ACCESO_DENEGADO = 'acceso-denegado'
const RUTA_SELECCION_EMPRESA = 'autenticacion-seleccionar-empresa'
const enrutadoresRegistrados = new WeakSet()

function obtenerRequisitos(meta) {
  if (meta.requisitosAutorizacion !== undefined) return meta.requisitosAutorizacion
  if (meta.autorizacion !== undefined) return meta.autorizacion
  const hayRequisitos = meta.permisoRequerido !== undefined
    || meta.permisosRequeridos !== undefined || meta.rolesRequeridos !== undefined
    || meta.requiereContextoEmpresarial === true
    || meta.alcanceAutorizacion !== undefined
  if (!hayRequisitos) return null
  return {
    ...(meta.permisoRequerido !== undefined ? { permiso: meta.permisoRequerido } : {}),
    ...(meta.permisosRequeridos !== undefined ? { permisos: meta.permisosRequeridos } : {}),
    ...(meta.rolesRequeridos !== undefined ? { roles: meta.rolesRequeridos } : {}),
    ...(meta.modoAutorizacion !== undefined ? { modo: meta.modoAutorizacion } : {}),
    ...(meta.requiereContextoEmpresarial === true ? { requiereContextoEmpresarial: true } : {}),
    ...(meta.alcanceAutorizacion !== undefined ? { alcanceEmpresarial: meta.alcanceAutorizacion } : {}),
  }
}

export function crearGuardiaAutorizacion({ pinia, router }) {
  const sesion = useAlmacenSesion(pinia)
  return function guardarAutorizacion(ruta) {
    if (ruta.name === RUTA_ACCESO_DENEGADO) return true
    if (!sesion.estaAutenticado) return true

    const requiereEmpresa = ruta.name !== RUTA_SELECCION_EMPRESA
      && ruta.matched.some(({ meta }) => meta.requiereEmpresa === true)
    const empresaActivaId = sesion.contextoEmpresarial?.empresaId
    if (requiereEmpresa && (empresaActivaId === null || empresaActivaId === undefined || sesion.contextoEnCambio)) {
      const destino = obtenerNombreDestinoSeguro(router, ruta.name)
      return {
        name: RUTA_SELECCION_EMPRESA,
        ...(destino && destino !== RUTA_SELECCION_EMPRESA ? { query: { destino } } : {}),
      }
    }

    for (const registro of ruta.matched) {
      const requisitos = obtenerRequisitos(registro.meta)
      if (requisitos === null) continue
      const resultado = evaluarPermisos(requisitos, {
        estaAutenticado: sesion.estaAutenticado,
        estado: sesion.estado,
        permisos: sesion.permisos ?? [],
        roles: sesion.roles ?? [],
        contextoEmpresarial: sesion.contextoEmpresarial,
      })
      if (!resultado.autorizado) return { name: RUTA_ACCESO_DENEGADO }
    }
    return true
  }
}

/** Debe registrarse después de la guardia de autenticación. */
export function registrarGuardiaAutorizacion(router, pinia) {
  if (enrutadoresRegistrados.has(router)) return () => {}
  enrutadoresRegistrados.add(router)
  const retirar = router.beforeEach(crearGuardiaAutorizacion({ pinia, router }))
  const sesion = useAlmacenSesion(pinia)
  const retirarObservacion = watch(
    () => [sesion.estaAutenticado, sesion.contextoEmpresarial?.empresaId, sesion.contextoEnCambio],
    () => {
      const actual = router.currentRoute.value
      if (!sesion.estaAutenticado || actual.name === RUTA_SELECCION_EMPRESA || actual.name === RUTA_ACCESO_DENEGADO) return
      if (!actual.matched.some(({ meta }) => meta.requiereEmpresa === true)) return
      const empresaId = sesion.contextoEmpresarial?.empresaId
      if (empresaId !== null && empresaId !== undefined && !sesion.contextoEnCambio) return
      const destino = obtenerNombreDestinoSeguro(router, actual.name)
      void router.replace({
        name: RUTA_SELECCION_EMPRESA,
        ...(destino && destino !== RUTA_SELECCION_EMPRESA ? { query: { destino } } : {}),
      })
    },
    { flush: 'sync' },
  )
  return () => {
    retirar()
    retirarObservacion()
    enrutadoresRegistrados.delete(router)
  }
}
