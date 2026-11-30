import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useAlmacenSesion } from './sesion.almacen'
import { crearServicioContextoEmpresarial } from '@/modulos/autenticacion/servicios/contexto-empresarial.servicio'
import {
  ContextoConfirmadoSchema,
  EmpresaEmpresarialSchema,
  SucursalEmpresarialSchema,
  validarEmpresasAutorizadas,
  validarSucursalesAutorizadas,
} from '@/modulos/autenticacion/contratos/contexto-empresarial.contratos'

function normalizarError(error) {
  const api = error?.api
  return Object.freeze({
    tipo: typeof api?.tipo === 'string' ? api.tipo : 'inesperado',
    estado: Number.isInteger(api?.estado) ? api.estado : null,
    claveMensaje: typeof api?.claveMensaje === 'string' ? api.claveMensaje : 'errores.api.inesperado',
    cancelado: api?.cancelado === true,
  })
}

function mismoIdentificador(a, b) {
  return a !== null && a !== undefined && b !== null && b !== undefined && String(a) === String(b)
}

function entidadDisponible(entidad) {
  return !['inactiva', 'inactive', 'suspendida', 'suspended', 'bloqueada', 'blocked'].includes(String(entidad?.estado ?? '').toLowerCase())
}

export const useAlmacenContextoEmpresarial = defineStore('contexto-empresarial', () => {
  const sesion = useAlmacenSesion()
  const servicio = crearServicioContextoEmpresarial(sesion)
  const empresasRemotas = ref([])
  const sucursalesRemotas = ref([])
  const sucursalesEmpresaId = ref(null)
  const empresaProvisionalId = ref(null)
  const sucursalProvisionalId = ref(null)
  const estadoEmpresas = ref('inactivo')
  const estadoSucursales = ref('inactivo')
  const estadoCambio = ref('inactivo')
  const error = ref(null)

  let revisionEmpresas = 0
  let revisionSucursales = 0
  let revisionCambio = 0
  let controladorEmpresas
  let controladorSucursales
  let controladorCambio

  const empresasDisponibles = computed(() => {
    const recibidas = Array.isArray(sesion.empresasAutorizadas) ? sesion.empresasAutorizadas : empresasRemotas.value
    return recibidas.map((empresa) => EmpresaEmpresarialSchema.safeParse(empresa))
      .filter((resultado) => resultado.success)
      .map((resultado) => resultado.data)
      .filter(entidadDisponible)
  })
  const sucursalesDisponibles = computed(() => {
    const recibidas = Array.isArray(sesion.sucursalesAutorizadas) ? sesion.sucursalesAutorizadas : sucursalesRemotas.value
    return recibidas.map((sucursal) => SucursalEmpresarialSchema.safeParse(sucursal))
      .filter((resultado) => resultado.success)
      .map((resultado) => resultado.data)
      .filter((sucursal) => entidadDisponible(sucursal)
        && mismoIdentificador(sucursal.empresaId, empresaProvisionalId.value)
        && (!Array.isArray(sesion.sucursalesAutorizadas) || sucursalesEmpresaId.value === null
          || mismoIdentificador(sucursalesEmpresaId.value, empresaProvisionalId.value)))
  })
  const empresaProvisional = computed(() => empresasDisponibles.value.find(({ id }) => mismoIdentificador(id, empresaProvisionalId.value)) ?? null)
  const sucursalProvisional = computed(() => sucursalesDisponibles.value.find(({ id }) => mismoIdentificador(id, sucursalProvisionalId.value)) ?? null)
  const contextoConfirmado = computed(() => sesion.contextoEmpresarial)
  const empresaActiva = computed(() => empresasDisponibles.value.find(({ id }) => mismoIdentificador(id, contextoConfirmado.value?.empresaId)) ?? null)
  const sucursalActiva = computed(() => {
    if (contextoConfirmado.value?.sucursalId == null) return null
    const autorizadas = Array.isArray(sesion.sucursalesAutorizadas) ? sesion.sucursalesAutorizadas : sucursalesRemotas.value
    return autorizadas.map((sucursal) => SucursalEmpresarialSchema.safeParse(sucursal))
      .find((resultado) => resultado.success
        && mismoIdentificador(resultado.data.id, contextoConfirmado.value.sucursalId)
        && mismoIdentificador(resultado.data.empresaId, contextoConfirmado.value.empresaId))?.data ?? null
  })
  const monedaActiva = computed(() => contextoConfirmado.value?.moneda ?? empresaActiva.value?.moneda ?? null)
  const zonaHorariaActiva = computed(() => contextoConfirmado.value?.zonaHoraria ?? empresaActiva.value?.zonaHoraria ?? null)
  const estaCargando = computed(() => estadoEmpresas.value === 'cargando' || estadoSucursales.value === 'cargando')
  const estaCambiando = computed(() => estadoCambio.value === 'cambiando')

  function cancelarConsultas() {
    revisionEmpresas += 1
    revisionSucursales += 1
    controladorEmpresas?.abort()
    controladorSucursales?.abort()
    controladorEmpresas = undefined
    controladorSucursales = undefined
    estadoEmpresas.value = 'inactivo'
    estadoSucursales.value = 'inactivo'
  }

  function establecerError(causa) {
    error.value = normalizarError(causa)
  }

  async function cargarEmpresas({ reintentar = false } = {}) {
    if (!sesion.estaAutenticado) return []
    if (!reintentar && empresasDisponibles.value.length) {
      estadoEmpresas.value = 'exitoso'
      if (empresaProvisionalId.value == null && contextoConfirmado.value?.empresaId != null) {
        empresaProvisionalId.value = contextoConfirmado.value.empresaId
      }
      return empresasDisponibles.value
    }
    if (Array.isArray(sesion.empresasAutorizadas)) {
      const validacion = validarEmpresasAutorizadas(sesion.empresasAutorizadas)
      if (!validacion.success) {
        estadoEmpresas.value = 'error'
        establecerError(new Error('El contrato de empresas autorizadas no es válido.'))
        return []
      }
      estadoEmpresas.value = 'exitoso'
      if (empresaProvisionalId.value == null && contextoConfirmado.value?.empresaId != null) {
        empresaProvisionalId.value = contextoConfirmado.value.empresaId
      }
      return empresasDisponibles.value
    }

    controladorEmpresas?.abort()
    const revision = ++revisionEmpresas
    const controlador = new AbortController()
    controladorEmpresas = controlador
    estadoEmpresas.value = 'cargando'
    error.value = null
    try {
      const empresas = await servicio.consultarEmpresasAutorizadas({ signal: controlador.signal })
      if (revision !== revisionEmpresas || controlador.signal.aborted) return []
      const validacion = validarEmpresasAutorizadas(empresas)
      if (!validacion.success) throw new Error('El contrato de empresas autorizadas no es válido.')
      empresasRemotas.value = validacion.data.empresas
      estadoEmpresas.value = 'exitoso'
      if (empresaProvisionalId.value == null && contextoConfirmado.value?.empresaId != null
        && empresasRemotas.value.some(({ id }) => mismoIdentificador(id, contextoConfirmado.value.empresaId))) {
        empresaProvisionalId.value = contextoConfirmado.value.empresaId
      }
      return empresasDisponibles.value
    } catch (causa) {
      if (revision === revisionEmpresas && !controlador.signal.aborted) {
        estadoEmpresas.value = 'error'
        establecerError(causa)
      }
      return []
    } finally {
      if (revision === revisionEmpresas) controladorEmpresas = undefined
    }
  }

  function cancelarCargaSucursales() {
    revisionSucursales += 1
    controladorSucursales?.abort()
    controladorSucursales = undefined
    sucursalesRemotas.value = []
    sucursalesEmpresaId.value = null
    estadoSucursales.value = 'inactivo'
  }

  async function cargarSucursales(empresaId = empresaProvisionalId.value, { reintentar = false } = {}) {
    if (!sesion.estaAutenticado || !empresasDisponibles.value.some(({ id }) => mismoIdentificador(id, empresaId))) return []
    if (mismoIdentificador(sucursalesEmpresaId.value, empresaId) && !reintentar
      && (Array.isArray(sesion.sucursalesAutorizadas) || estadoSucursales.value === 'exitoso')) {
      return sucursalesDisponibles.value
    }
    cancelarCargaSucursales()
    const revision = ++revisionSucursales
    const controlador = new AbortController()
    controladorSucursales = controlador
    sucursalesEmpresaId.value = empresaId
    estadoSucursales.value = 'cargando'
    error.value = null

    if (Array.isArray(sesion.sucursalesAutorizadas)) {
      estadoSucursales.value = 'exitoso'
      controladorSucursales = undefined
      return sucursalesDisponibles.value
    }

    try {
      const sucursales = await servicio.consultarSucursalesAutorizadas(empresaId, { signal: controlador.signal })
      if (revision !== revisionSucursales || controlador.signal.aborted
        || !mismoIdentificador(empresaProvisionalId.value, empresaId)) return []
      const validacion = validarSucursalesAutorizadas(sucursales)
      if (!validacion.success || validacion.data.sucursales.some((sucursal) => !mismoIdentificador(sucursal.empresaId, empresaId))) {
        throw new Error('El contrato de sucursales autorizadas no coincide con la empresa seleccionada.')
      }
      sucursalesRemotas.value = validacion.data.sucursales
      estadoSucursales.value = 'exitoso'
      return sucursalesDisponibles.value
    } catch (causa) {
      if (revision === revisionSucursales && !controlador.signal.aborted) {
        estadoSucursales.value = 'error'
        establecerError(causa)
      }
      return []
    } finally {
      if (revision === revisionSucursales) controladorSucursales = undefined
    }
  }

  function seleccionarEmpresaProvisional(empresaId) {
    const empresa = empresasDisponibles.value.find(({ id }) => mismoIdentificador(id, empresaId))
    if (!empresa || !entidadDisponible(empresa) || estaCambiando.value) return false
    cancelarCargaSucursales()
    empresaProvisionalId.value = empresa.id
    sucursalProvisionalId.value = null
    estadoCambio.value = 'inactivo'
    error.value = null
    return true
  }

  function seleccionarSucursalProvisional(sucursalId) {
    if (estaCambiando.value) return false
    if (sucursalId === null || sucursalId === undefined || sucursalId === '') {
      sucursalProvisionalId.value = null
      return true
    }
    const sucursal = sucursalesDisponibles.value.find(({ id }) => mismoIdentificador(id, sucursalId))
    if (!sucursal || !mismoIdentificador(sucursal.empresaId, empresaProvisionalId.value)) return false
    sucursalProvisionalId.value = sucursal.id
    return true
  }

  function seleccionValida() {
    if (!empresaProvisional.value || !entidadDisponible(empresaProvisional.value)) return false
    if (sucursalProvisionalId.value == null) return true
    return Boolean(sucursalProvisional.value
      && mismoIdentificador(sucursalProvisional.value.empresaId, empresaProvisional.value.id))
  }

  async function confirmarContexto() {
    if (estaCambiando.value || !sesion.estaAutenticado || !seleccionValida()) return false
    const contextoAnterior = contextoConfirmado.value
    const mismaSucursal = contextoAnterior?.sucursalId == null
      ? sucursalProvisionalId.value == null
      : mismoIdentificador(contextoAnterior.sucursalId, sucursalProvisionalId.value)
    if (contextoAnterior && mismoIdentificador(contextoAnterior.empresaId, empresaProvisional.value.id) && mismaSucursal) return true

    if (!sesion.iniciarCambioContextoEmpresarial()) {
      estadoCambio.value = 'error'
      establecerError(Object.assign(new Error('Hay una escritura empresarial en curso.'), {
        api: { tipo: 'conflicto', estado: 409, claveMensaje: 'contexto.escrituraPendiente' },
      }))
      return false
    }
    const revision = ++revisionCambio
    controladorCambio?.abort()
    const controlador = new AbortController()
    controladorCambio = controlador
    estadoCambio.value = 'cambiando'
    error.value = null
    cancelarConsultas()

    try {
      let respuesta
      const empresaId = empresaProvisional.value.id
      const sucursalId = sucursalProvisionalId.value
      const mismaEmpresa = contextoAnterior && mismoIdentificador(contextoAnterior.empresaId, empresaId)
      if (!mismaEmpresa && sucursalId == null) {
        respuesta = await servicio.seleccionarEmpresa(empresaId, { signal: controlador.signal })
      } else if (mismaEmpresa && sucursalId != null && !mismoIdentificador(contextoAnterior.sucursalId, sucursalId)) {
        respuesta = await servicio.seleccionarSucursal(empresaId, sucursalId, { signal: controlador.signal })
      } else {
        respuesta = await servicio.cambiarContextoEmpresarial(empresaId, sucursalId, { signal: controlador.signal })
      }
      if (revision !== revisionCambio || controlador.signal.aborted) return false
      const validacion = ContextoConfirmadoSchema.safeParse(respuesta)
      if (!validacion.success) throw new Error('La confirmación del contexto no cumple el contrato esperado.')
      const contexto = validacion.data.contexto
      const sucursalCoincide = sucursalId == null ? contexto.sucursalId == null : mismoIdentificador(contexto.sucursalId, sucursalId)
      if (!mismoIdentificador(contexto.empresaId, empresaId)
        || !sucursalCoincide
        || (sucursalId != null && !sucursalProvisional.value)) {
        throw new Error('El contexto confirmado no coincide con la selección autorizada.')
      }
      if (!sesion.confirmarContextoEmpresarial(validacion.data)) throw new Error('No se pudo aplicar el contexto confirmado.')
      estadoCambio.value = 'exitoso'
      return true
    } catch (causa) {
      if (revision === revisionCambio && !controlador.signal.aborted) {
        sesion.limpiarContextoEmpresarial()
        estadoCambio.value = 'error'
        establecerError(causa)
      }
      return false
    } finally {
      if (revision === revisionCambio) controladorCambio = undefined
    }
  }

  async function verificarContextoActivo() {
    if (!sesion.estaAutenticado || estaCambiando.value) return false
    if (!sesion.iniciarCambioContextoEmpresarial()) return false
    const revision = ++revisionCambio
    const controlador = new AbortController()
    controladorCambio = controlador
    estadoCambio.value = 'cambiando'
    try {
      cancelarConsultas()
      const empresas = await cargarEmpresas()
      if (!empresas.length) throw new Error('No se pudo verificar el conjunto de empresas autorizadas.')
      const respuesta = await servicio.consultarContextoActivo({ signal: controlador.signal })
      if (revision !== revisionCambio || controlador.signal.aborted) return false
      const validada = ContextoConfirmadoSchema.safeParse(respuesta)
      if (!validada.success || !empresasDisponibles.value.some(({ id }) => mismoIdentificador(id, validada.data.contexto.empresaId))) {
        throw new Error('El contexto activo no pertenece a una empresa autorizada.')
      }
      empresaProvisionalId.value = validada.data.contexto.empresaId
      if (validada.data.contexto.sucursalId != null) {
        const sucursales = await cargarSucursales(validada.data.contexto.empresaId)
        if (!sucursales.some(({ id }) => mismoIdentificador(id, validada.data.contexto.sucursalId))) {
          throw new Error('La sucursal confirmada no pertenece a la empresa activa.')
        }
      }
      if (!sesion.confirmarContextoEmpresarial(validada.data)) throw new Error('No se pudo aplicar el contexto confirmado.')
      sucursalProvisionalId.value = validada.data.contexto.sucursalId ?? null
      estadoCambio.value = 'exitoso'
      return true
    } catch (causa) {
      if (revision === revisionCambio && !controlador.signal.aborted) {
        sesion.limpiarContextoEmpresarial()
        estadoCambio.value = 'error'
        establecerError(causa)
      }
      return false
    } finally {
      if (revision === revisionCambio) controladorCambio = undefined
    }
  }

  function restablecer() {
    revisionCambio += 1
    controladorCambio?.abort()
    controladorCambio = undefined
    cancelarConsultas()
    empresasRemotas.value = []
    sucursalesRemotas.value = []
    sucursalesEmpresaId.value = null
    empresaProvisionalId.value = null
    sucursalProvisionalId.value = null
    estadoCambio.value = 'inactivo'
    error.value = null
  }

  watch(() => sesion.estaAutenticado, (autenticada) => {
    if (!autenticada) restablecer()
  }, { flush: 'sync' })

  return {
    empresasDisponibles,
    sucursalesDisponibles,
    empresaProvisional,
    sucursalProvisional,
    empresaActiva,
    sucursalActiva,
    contextoConfirmado,
    empresaProvisionalId,
    sucursalProvisionalId,
    monedaActiva,
    zonaHorariaActiva,
    estadoEmpresas,
    estadoSucursales,
    estadoCambio,
    estaCargando,
    estaCambiando,
    error,
    cargarEmpresas,
    cargarSucursales,
    seleccionarEmpresaProvisional,
    seleccionarSucursalProvisional,
    seleccionValida,
    confirmarContexto,
    verificarContextoActivo,
    cancelarConsultas,
    restablecer,
  }
})
