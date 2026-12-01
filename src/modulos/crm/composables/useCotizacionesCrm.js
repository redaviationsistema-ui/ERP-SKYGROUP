import { computed, toValue, watch } from 'vue'
import { esIdentificadorRecurso } from '@/compartido/contratos/recursos.contratos'
import { useConsultaRecurso } from '@/compartido/composables/useConsultaRecurso'
import { useRegistro } from '@/compartido/composables/useRegistro'
import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import { useEstadoCrm } from './useEstadoCrm'
import { servicioCotizacionesCrm } from '../servicios/cotizaciones-crm.servicio'
import { PERMISOS_COTIZACIONES, requisitosCotizacion, filtrosCotizaciones } from '../configuraciones/cotizaciones-crm.configuracion'

import { servicioAsignacionesCotizacion } from '../servicios/asignaciones-cotizacion.servicio'
import { PERMISOS_ASIGNACIONES_COTIZACION, filtrosResponsabilidad } from '../configuraciones/asignaciones-cotizacion.configuracion'

export function useCotizacionesCrm({ modo = 'listado', id, relacion, coleccion = 'general' } = {}) {
  const { sesion, demostracion } = useEstadoCrm()
  const especializada = coleccion !== 'general'
  const mias = coleccion === 'mias'
  const permiso = especializada ? PERMISOS_ASIGNACIONES_COTIZACION[mias ? 'mias' : 'consultar'] : modo === 'partidas' ? PERMISOS_COTIZACIONES.partidas : PERMISOS_COTIZACIONES.consultar
  const autorizado = computed(() => autorizarEnSesionActual(requisitosCotizacion(permiso)))
  const disponible = computed(() => sesion.contextoEmpresarial.value?.sucursalId != null
    && (demostracion.value || servicioCotizacionesCrm.disponible))
  const opciones = { alcanceSolicitud: 'contexto' }
  const listar = especializada ? servicioAsignacionesCotizacion[mias ? 'mias' : 'listar'] : servicioCotizacionesCrm.listar
  const filtros = relacion ? [] : [...filtrosCotizaciones, ...(especializada
    ? filtrosResponsabilidad.filter(({ campo }) => !mias || campo !== 'responsableId') : [])]
  const consulta = modo === 'listado'
    ? useConsultaRecurso({ listar: (parametros, http) => listar({ ...parametros, relacion: toValue(relacion) }, http) }, {
      ...opciones, filtros, camposPermitidos: ['folio', 'nombreCliente', 'creadaEn'],
      busqueda: { debounce: true, intervalo: 300 },
    })
    : useRegistro({ consultar: modo === 'partidas' ? servicioCotizacionesCrm.partidas : servicioCotizacionesCrm.consultar }, opciones)
  const identificadorValido = computed(() => modo === 'listado' || esIdentificadorRecurso(toValue(id)))
  const puedeCargar = computed(() => autorizado.value && disponible.value && identificadorValido.value)
  const errorDisponibilidad = computed(() => {
    if (!autorizado.value) return { tipo: 'autorizacion', claveMensaje: 'errores.api.accesoDenegado' }
    if (!disponible.value) return { tipo: 'disponibilidad', claveMensaje: 'crm.cotizaciones.noDisponible' }
    if (!identificadorValido.value) return { tipo: 'noEncontrado', claveMensaje: 'errores.api.noEncontrado' }
    return null
  })
  function cargar() {
    if (!puedeCargar.value) return
    const peticion = modo === 'listado' ? consulta.cargar() : consulta.consultar(toValue(id))
    return peticion.catch(() => undefined)
  }
  watch([
    puedeCargar, () => sesion.contextoEmpresarial.value?.empresaId, () => sesion.contextoEmpresarial.value?.sucursalId,
    () => toValue(id), () => toValue(relacion)?.id, () => toValue(relacion)?.campo,
  ], () => {
    if (modo === 'listado') consulta.restablecerConsulta()
    else consulta.restablecer()
    void cargar()
  }, { immediate: true })
  if (modo === 'listado') watch(consulta.busqueda.terminoAplicado, cargar)
  const puedeVincular = computed(() => puedeCargar.value && demostracion.value
    && autorizarEnSesionActual(requisitosCotizacion(PERMISOS_COTIZACIONES.vincular)))
  return { consulta, cargar, puedeCargar, puedeVincular, autorizado, errorDisponibilidad, demostracion }
}
