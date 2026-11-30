import { watch } from 'vue'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { obtenerNombreDestinoSeguro } from './destino-seguro'

const RUTA_INICIO_SESION = 'autenticacion-iniciar-sesion'
const RUTA_SESION_NO_DISPONIBLE = 'autenticacion-sesion-no-disponible'
const RUTAS_PUBLICAS = new Set([
  RUTA_INICIO_SESION,
  'autenticacion-recuperar-contrasena',
  'autenticacion-restablecer-contrasena',
  RUTA_SESION_NO_DISPONIBLE,
  'pagina-no-encontrada',
])
const MAXIMO_TEMPORIZADOR = 2_147_483_647
const enrutadoresRegistrados = new WeakSet()

function esRutaEmpresarial(ruta) {
  return ruta.matched.some(({ meta }) => meta.zonaEmpresarial === true)
}

function requiereAutenticacion(ruta) {
  if (esRutaEmpresarial(ruta)) return true
  if (ruta.meta.clasificacionAcceso === 'privada') return true
  if (ruta.meta.clasificacionAcceso === 'publica' || RUTAS_PUBLICAS.has(ruta.name)) return false
  return null
}

function estaExpirada(expiraEn, ahora = Date.now()) {
  if (expiraEn === null || expiraEn === undefined || expiraEn === '') return false
  const instante = typeof expiraEn === 'number' ? expiraEn : Date.parse(expiraEn)
  return !Number.isFinite(instante) || instante <= ahora
}

function esperarFinAutenticacion(almacen) {
  if (almacen.estado !== 'autenticando') return Promise.resolve()
  return new Promise((resolver) => {
    const detener = watch(() => almacen.estado, (estado) => {
      if (estado === 'autenticando') return
      detener()
      resolver()
    }, { flush: 'sync' })
  })
}

function destinoDeRuta(router, ruta) {
  if (typeof ruta.name !== 'string' || !ruta.name) return null
  return obtenerNombreDestinoSeguro(router, ruta.name)
}

function ubicacionPublica(router, ruta, indisponible = false) {
  const nombreDestino = destinoDeRuta(router, ruta)
  return {
    name: indisponible ? RUTA_SESION_NO_DISPONIBLE : RUTA_INICIO_SESION,
    ...(nombreDestino ? { query: { destino: nombreDestino } } : {}),
  }
}

export function crearGuardiaAutenticacion({ pinia, router }) {
  const almacen = useAlmacenSesion(pinia)

  return async function guardarAcceso(ruta) {
    const privada = requiereAutenticacion(ruta)

    if (ruta.name === RUTA_INICIO_SESION && almacen.estaAutenticado) {
      const destino = obtenerNombreDestinoSeguro(router, ruta.query.destino)
      return { name: destino }
    }

    if (privada === false) return true

    // Toda ruta no clasificada se trata como privada: la clasificación omitida falla cerrada.
    if (privada === null && !esRutaEmpresarial(ruta)) {
      return ubicacionPublica(router, ruta, almacen.estado === 'noVerificable')
    }

    if (almacen.estado === 'autenticando') await esperarFinAutenticacion(almacen)
    if (almacen.estado === 'noInicializada' || almacen.estado === 'verificando') {
      await almacen.verificarSesion()
    }

    if (almacen.estaAutenticado) {
      if (estaExpirada(almacen.expiraEn)) almacen.limpiarSesionLocal()
      else return true
    }

    if (almacen.estado === 'noVerificable' || almacen.estado === 'verificando' || almacen.estado === 'autenticando') {
      return ubicacionPublica(router, ruta, true)
    }

    return ubicacionPublica(router, ruta)
  }
}

/** Registra una sola guardia y retira de inmediato la vista privada al perder la sesión. */
export function registrarGuardiaAutenticacion(router, pinia) {
  if (enrutadoresRegistrados.has(router)) return () => {}
  enrutadoresRegistrados.add(router)

  const almacen = useAlmacenSesion(pinia)
  const retirarGuardia = router.beforeEach(crearGuardiaAutenticacion({ pinia, router }))
  let temporizadorExpiracion

  function retirarTemporizador() {
    if (temporizadorExpiracion) clearTimeout(temporizadorExpiracion)
    temporizadorExpiracion = undefined
  }

  function redirigirSiPrivada() {
    const rutaActual = router.currentRoute.value
    if (!esRutaEmpresarial(rutaActual) || almacen.estaAutenticado) return
    const destino = almacen.estado === 'noVerificable'
      ? RUTA_SESION_NO_DISPONIBLE
      : RUTA_INICIO_SESION
    if (rutaActual.name !== destino) void router.replace({ name: destino })
  }

  const detenerObservacionSesion = watch(
    () => almacen.estado,
    (estado) => {
      if (estado === 'cerrando' || estado === 'noAutenticada' || estado === 'noVerificable') {
        redirigirSiPrivada()
      }
    },
    { flush: 'sync' },
  )

  const detenerObservacionExpiracion = watch(
    () => [almacen.estaAutenticado, almacen.expiraEn],
    ([autenticada, expiraEn]) => {
      retirarTemporizador()
      if (!autenticada || expiraEn == null || expiraEn === '') return
      const instante = typeof expiraEn === 'number' ? expiraEn : Date.parse(expiraEn)
      if (!Number.isFinite(instante)) {
        almacen.limpiarSesionLocal()
        redirigirSiPrivada()
        return
      }
      function programarRevisionExpiracion() {
        const restante = instante - Date.now()
        if (restante <= 0) {
          if (almacen.estaAutenticado) almacen.limpiarSesionLocal()
          redirigirSiPrivada()
          return
        }
        temporizadorExpiracion = setTimeout(programarRevisionExpiracion, Math.min(restante, MAXIMO_TEMPORIZADOR))
      }
      programarRevisionExpiracion()
    },
    { immediate: true, flush: 'sync' },
  )

  return () => {
    retirarGuardia()
    detenerObservacionSesion()
    detenerObservacionExpiracion()
    retirarTemporizador()
    enrutadoresRegistrados.delete(router)
  }
}
