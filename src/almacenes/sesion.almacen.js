import { computed, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import {
  CredencialesInicioSesionSchema,
  ErrorContratoAutenticacion,
  RespuestaAutenticacionSchema,
  RespuestaSesionSchema,
  validarContratoAutenticacion,
} from '@/modulos/autenticacion/contratos/autenticacion.contratos'
import { crearServicioAutenticacion } from '@/modulos/autenticacion/servicios/autenticacion.servicio'
import { ContextoEmpresarialSchema } from '@/modulos/autenticacion/contratos/sesion.contratos'
import {
  actualizarIdentidadSolicitud,
  confirmarContextoSolicitud,
  iniciarCambioContextoSolicitud,
  invalidarContextoSolicitud,
  invalidarSesionSolicitud,
  establecerSesionSolicitud,
  establecerTransporteDemostracion,
} from '@/servicios/api/gestor-solicitudes'

export const ESTADOS_SESION = Object.freeze([
  'noInicializada', 'verificando', 'noAutenticada', 'autenticando', 'autenticada', 'cerrando', 'noVerificable',
])

function normalizarErrorSesion(error) {
  if (error?.api && typeof error.api === 'object') {
    const api = error.api
    return Object.freeze({
      tipo: typeof api.tipo === 'string' ? api.tipo : 'inesperado',
      estado: Number.isInteger(api.estado) ? api.estado : null,
      claveMensaje: typeof api.claveMensaje === 'string' ? api.claveMensaje : 'errores.api.inesperado',
      erroresCampos: Object.freeze(api.erroresCampos && typeof api.erroresCampos === 'object' ? { ...api.erroresCampos } : {}),
      cancelado: api.cancelado === true,
      reintentable: false,
    })
  }

  if (error instanceof ErrorContratoAutenticacion) {
    return Object.freeze({
      tipo: 'contrato',
      estado: null,
      claveMensaje: error.parte === 'credenciales' ? 'errores.api.validacion' : 'errores.api.inesperado',
      erroresCampos: Object.freeze({}),
      cancelado: false,
      reintentable: false,
    })
  }

  return Object.freeze({
    tipo: typeof error?.tipo === 'string' ? error.tipo : 'inesperado',
    estado: null,
    claveMensaje: 'errores.api.inesperado',
    erroresCampos: Object.freeze({}),
    cancelado: false,
    reintentable: false,
  })
}

function esNoAutenticadaConfirmada(error) {
  return error?.api?.estado === 401 || error?.api?.estado === 419 ||
    ['noAutenticado', 'sesionExpirada', 'credencialesInvalidas'].includes(error?.api?.tipo)
}

export const useAlmacenSesion = defineStore('sesion', () => {
  const servicioReal = crearServicioAutenticacion()
  let servicio = servicioReal
  const usuario = shallowRef(null)
  const sesion = shallowRef(null)
  const estado = ref('noInicializada')
  const inicializado = ref(false)
  const operacionEnCurso = ref(null)
  const error = shallowRef(null)
  const cierreRemotoConfirmado = ref(null)
  const contextoEnCambio = ref(false)
  const modoDemostracionActivo = ref(false)

  let revisionOperacion = 0
  let operacionActiva = null

  const estaAutenticado = computed(() => estado.value === 'autenticada' &&
    sesion.value?.autenticada === true && usuario.value?.id !== undefined && usuario.value?.id !== null)
  const estaInicializado = computed(() => inicializado.value)
  const estaVerificando = computed(() => estado.value === 'verificando')
  const estaAutenticando = computed(() => estado.value === 'autenticando')
  const estaCerrandoSesion = computed(() => estado.value === 'cerrando')
  const usuarioActual = computed(() => estaAutenticado.value ? usuario.value : null)
  const nombreUsuario = computed(() => usuarioActual.value?.nombre ?? null)
  const correoUsuario = computed(() => usuarioActual.value?.correo ?? null)
  const roles = computed(() => contextoEnCambio.value ? [] : usuarioActual.value?.roles ?? null)
  const permisos = computed(() => contextoEnCambio.value ? [] : usuarioActual.value?.permisos ?? null)
  const empresasAutorizadas = computed(() => usuarioActual.value?.empresasAutorizadas ?? null)
  const sucursalesAutorizadas = computed(() => usuarioActual.value?.sucursalesAutorizadas ?? null)
  const contextoEmpresarial = computed(() => estaAutenticado.value && !contextoEnCambio.value ? sesion.value?.contextoEmpresarial ?? null : null)
  const existeContextoEmpresarial = computed(() => contextoEmpresarial.value !== null)
  const expiraEn = computed(() => estaAutenticado.value ? sesion.value?.expiraEn ?? null : null)

  function limpiarIdentidad() {
    usuario.value = null
    sesion.value = null
    contextoEnCambio.value = false
    invalidarSesionSolicitud()
  }

  function invalidarOperacion() {
    revisionOperacion += 1
    operacionActiva?.controlador.abort()
    operacionActiva = null
    operacionEnCurso.value = null
    return revisionOperacion
  }

  function iniciarOperacion(tipo, estadoTemporal, operacion, alIniciar = () => {}) {
    if (operacionActiva?.tipo === tipo) return operacionActiva.promesa
    if (operacionActiva?.tipo === 'cerrar') return Promise.resolve(false)
    invalidarOperacion()
    const revision = revisionOperacion
    const controlador = new AbortController()
    operacionEnCurso.value = tipo
    estado.value = estadoTemporal
    error.value = null
    alIniciar()

    const promesa = (async () => {
      try {
        const resultado = await operacion({ signal: controlador.signal })
        if (revision !== revisionOperacion || controlador.signal.aborted) return false
        return resultado
      } finally {
        if (revision === revisionOperacion) {
          operacionActiva = null
          operacionEnCurso.value = null
        }
      }
    })()

    operacionActiva = { tipo, revision, controlador, promesa }
    return promesa
  }

  function verificarSesion() {
    if (operacionActiva?.tipo === 'verificar') return operacionActiva.promesa
    if (operacionActiva?.tipo === 'cerrar' || operacionActiva?.tipo === 'autenticar') return Promise.resolve(false)

    return iniciarOperacion('verificar', 'verificando', async ({ signal }) => {
      limpiarIdentidad()
      try {
        const respuesta = await servicio.consultarSesion({ signal })
        if (signal.aborted) return false
        const validada = validarContratoAutenticacion(RespuestaSesionSchema, respuesta, 'sesion')
        if (signal.aborted) return false
        if (validada.sesion.autenticada) {
          usuario.value = validada.usuario
          sesion.value = validada.sesion
          estado.value = 'autenticada'
          establecerSesionSolicitud(validada.usuario.id)
          if (validada.sesion.contextoEmpresarial?.empresaId !== null
            && validada.sesion.contextoEmpresarial?.empresaId !== undefined) {
            confirmarContextoSolicitud(validada.sesion.contextoEmpresarial)
          }
        } else {
          limpiarIdentidad()
          estado.value = 'noAutenticada'
        }
        error.value = null
        inicializado.value = true
        return estado.value === 'autenticada'
      } catch (causa) {
        if (signal.aborted) return false
        error.value = normalizarErrorSesion(causa)
        limpiarIdentidad()
        estado.value = esNoAutenticadaConfirmada(causa) ? 'noAutenticada' : 'noVerificable'
        inicializado.value = true
        return false
      }
    })
  }

  function iniciarSesion(credenciales) {
    if (operacionActiva?.tipo === 'autenticar') return operacionActiva.promesa
    if (operacionActiva?.tipo === 'cerrar') return Promise.resolve(false)

    try {
      validarContratoAutenticacion(CredencialesInicioSesionSchema, credenciales, 'credenciales')
    } catch (causa) {
      error.value = normalizarErrorSesion(causa)
      return Promise.resolve(false)
    }

    return iniciarOperacion('autenticar', 'autenticando', async ({ signal }) => {
      limpiarIdentidad()
      try {
        const respuesta = await servicio.iniciarSesion(credenciales, { signal })
        if (signal.aborted) return false
        const validada = validarContratoAutenticacion(RespuestaAutenticacionSchema, respuesta, 'autenticacion')
        if (signal.aborted) return false
        if (validada.sesion.autenticada !== true) throw new ErrorContratoAutenticacion('autenticacion')
        usuario.value = validada.usuario
        sesion.value = validada.sesion
        estado.value = 'autenticada'
        establecerSesionSolicitud(validada.usuario.id)
        if (validada.sesion.contextoEmpresarial?.empresaId !== null
          && validada.sesion.contextoEmpresarial?.empresaId !== undefined) {
          confirmarContextoSolicitud(validada.sesion.contextoEmpresarial)
        }
        inicializado.value = true
        error.value = null
        cierreRemotoConfirmado.value = null
        return true
      } catch (causa) {
        if (signal.aborted) return false
        error.value = normalizarErrorSesion(causa)
        limpiarIdentidad()
        estado.value = esNoAutenticadaConfirmada(causa)
          ? 'noAutenticada' : 'noVerificable'
        inicializado.value = true
        return false
      }
    }, () => {
      limpiarIdentidad()
      void servicio.limpiarCredencialEnMemoria?.()
    })
  }

  function limpiarModoDemostracion() {
    modoDemostracionActivo.value = false
    establecerTransporteDemostracion(false)
    servicio = servicioReal
  }

  function iniciarSesionDemostracion() {
    const habilitadoEnCompilacion = import.meta.env.DEV === true
      && import.meta.env.PROD === false
      && import.meta.env.MODE === 'development'
      && import.meta.env.VITE_MODO_DEMOSTRACION === 'true'
    if (!habilitadoEnCompilacion || operacionActiva) return Promise.resolve(false)
    return iniciarOperacion('autenticar', 'autenticando', async ({ signal }) => {
      limpiarIdentidad()
      try {
        const { crearServicioDemostracion } = await import('@/desarrollo/demostracion.servicio')
        if (signal.aborted) return false
        servicio = crearServicioDemostracion()
        const respuesta = validarContratoAutenticacion(
          RespuestaAutenticacionSchema,
          await servicio.iniciarSesionDemostracion({ signal }),
          'autenticacion',
        )
        if (signal.aborted || respuesta.sesion.autenticada !== true) return false

        usuario.value = respuesta.usuario
        sesion.value = respuesta.sesion
        estado.value = 'autenticada'
        establecerSesionSolicitud(respuesta.usuario.id)
        modoDemostracionActivo.value = true
        establecerTransporteDemostracion(true)

        const { useAlmacenContextoEmpresarial } = await import('@/almacenes/contexto-empresarial.almacen')
        const contexto = useAlmacenContextoEmpresarial()
        const empresas = await contexto.cargarEmpresas()
        if (signal.aborted || !empresas.length) throw new Error('El contexto de demostración no está disponible.')
        const empresa = empresas[0]
        if (!contexto.seleccionarEmpresaProvisional(empresa.id)) throw new Error('No se pudo seleccionar la empresa local.')
        const sucursales = await contexto.cargarSucursales(empresa.id)
        if (signal.aborted || !sucursales.length) throw new Error('La sucursal de demostración no está disponible.')
        if (!contexto.seleccionarSucursalProvisional(sucursales[0].id)
          || !await contexto.confirmarContexto()
          || !contextoEmpresarial.value?.empresaId) {
          throw new Error('No se pudo confirmar el contexto de demostración.')
        }
        inicializado.value = true
        error.value = null
        cierreRemotoConfirmado.value = null
        return true
      } catch (causa) {
        if (signal.aborted) return false
        error.value = normalizarErrorSesion(causa)
        limpiarIdentidad()
        limpiarModoDemostracion()
        estado.value = 'noVerificable'
        inicializado.value = true
        return false
      }
    }, () => {
      limpiarIdentidad()
      limpiarModoDemostracion()
    })
  }

  function cerrarSesion() {
    if (operacionActiva?.tipo === 'cerrar') return operacionActiva.promesa

    const esDemostracion = modoDemostracionActivo.value
    return iniciarOperacion('cerrar', 'cerrando', async ({ signal }) => {
      cierreRemotoConfirmado.value = null
      limpiarIdentidad()
      try {
        await servicio.cerrarSesion({ signal })
        if (signal.aborted) return false
        cierreRemotoConfirmado.value = esDemostracion ? null : true
        estado.value = 'noAutenticada'
        error.value = null
        inicializado.value = true
        return true
      } catch (causa) {
        if (signal.aborted) return false
        cierreRemotoConfirmado.value = false
        error.value = normalizarErrorSesion(causa)
        estado.value = 'noVerificable'
        inicializado.value = true
        return false
      } finally {
        limpiarModoDemostracion()
      }
    }, limpiarIdentidad)
  }

  async function consultarUsuario() {
    if (operacionActiva?.tipo === 'consultarUsuario') return operacionActiva.promesa
    if (!estaAutenticado.value || operacionActiva) return false
    const revision = ++revisionOperacion
    const controlador = new AbortController()
    operacionEnCurso.value = 'consultarUsuario'
    operacionActiva = { tipo: 'consultarUsuario', revision, controlador, promesa: null }
    const identificadorActual = usuario.value.id
    const promesa = (async () => {
      try {
        const respuesta = await servicio.consultarUsuario({ signal: controlador.signal })
        if (controlador.signal.aborted) return false
        const validada = validarContratoAutenticacion(RespuestaAutenticacionSchema.shape.usuario, respuesta, 'usuario')
        if (revision !== revisionOperacion || controlador.signal.aborted) return false
        if (validada.id !== identificadorActual) throw new ErrorContratoAutenticacion('identidad')
        usuario.value = validada
        actualizarIdentidadSolicitud(validada.id)
        error.value = null
        return true
      } catch (causa) {
        if (revision === revisionOperacion && !controlador.signal.aborted) error.value = normalizarErrorSesion(causa)
        return false
      } finally {
        if (revision === revisionOperacion) {
          operacionActiva = null
          operacionEnCurso.value = null
        }
      }
    })()
    operacionActiva.promesa = promesa
    return promesa
  }

  function solicitarRecuperacionContrasena(solicitud, opciones) {
    return servicio.solicitarRecuperacionContrasena(solicitud, opciones)
  }

  function restablecerContrasena(solicitud, opciones) {
    return servicio.restablecerContrasena(solicitud, opciones)
  }

  function limpiarError() {
    error.value = null
  }

  function limpiarSesionLocal() {
    invalidarOperacion()
    limpiarIdentidad()
    void servicio.limpiarCredencialEnMemoria?.()
    limpiarModoDemostracion()
    estado.value = 'noAutenticada'
    inicializado.value = true
    error.value = null
    cierreRemotoConfirmado.value = null
  }

  function iniciarCambioContextoEmpresarial() {
    if (!estaAutenticado.value || contextoEnCambio.value || !iniciarCambioContextoSolicitud()) return false
    contextoEnCambio.value = true
    usuario.value = { ...usuario.value, roles: [], permisos: [] }
    return true
  }

  function confirmarContextoEmpresarial(respuesta) {
    if (!estaAutenticado.value || !respuesta || typeof respuesta !== 'object') return false
    const validacion = ContextoEmpresarialSchema.safeParse(respuesta.contexto)
    if (!validacion.success || validacion.data.empresaId === null || validacion.data.empresaId === undefined) return false
    sesion.value = { ...sesion.value, contextoEmpresarial: validacion.data }
    usuario.value = {
      ...usuario.value,
      roles: Array.isArray(respuesta.roles) ? [...respuesta.roles] : [],
      permisos: Array.isArray(respuesta.permisos) ? [...respuesta.permisos] : [],
    }
    contextoEnCambio.value = false
    confirmarContextoSolicitud(validacion.data)
    return true
  }

  function limpiarContextoEmpresarial() {
    if (sesion.value?.autenticada !== true) return false
    sesion.value = { ...sesion.value, contextoEmpresarial: null }
    usuario.value = { ...usuario.value, roles: [], permisos: [] }
    contextoEnCambio.value = false
    invalidarContextoSolicitud()
    return true
  }

  return {
    usuario,
    sesion,
    estado,
    inicializado,
    operacionEnCurso,
    error,
    cierreRemotoConfirmado,
    estaAutenticado,
    estaInicializado,
    estaVerificando,
    estaAutenticando,
    estaCerrandoSesion,
    usuarioActual,
    nombreUsuario,
    correoUsuario,
    roles,
    permisos,
    empresasAutorizadas,
    sucursalesAutorizadas,
    contextoEmpresarial,
    existeContextoEmpresarial,
    contextoEnCambio,
    expiraEn,
    modoDemostracionActivo,
    verificarSesion,
    inicializarSesion: verificarSesion,
    iniciarSesion,
    ...(import.meta.env.DEV === true
      && import.meta.env.PROD === false
      && import.meta.env.MODE === 'development'
      && import.meta.env.VITE_MODO_DEMOSTRACION === 'true'
      ? { iniciarSesionDemostracion }
      : {}),
    cerrarSesion,
    consultarUsuario,
    solicitarRecuperacionContrasena,
    restablecerContrasena,
    limpiarError,
    limpiarSesionLocal,
    iniciarCambioContextoEmpresarial,
    confirmarContextoEmpresarial,
    limpiarContextoEmpresarial,
    consultarEmpresasAutorizadas: (...argumentos) => servicio.consultarEmpresasAutorizadas(...argumentos),
    consultarSucursalesAutorizadas: (...argumentos) => servicio.consultarSucursalesAutorizadas(...argumentos),
    consultarContextoActivo: (...argumentos) => servicio.consultarContextoActivo(...argumentos),
    seleccionarEmpresa: (...argumentos) => servicio.seleccionarEmpresa(...argumentos),
    seleccionarSucursal: (...argumentos) => servicio.seleccionarSucursal(...argumentos),
    cambiarContextoEmpresarial: (...argumentos) => servicio.cambiarContextoEmpresarial(...argumentos),
  }
})
