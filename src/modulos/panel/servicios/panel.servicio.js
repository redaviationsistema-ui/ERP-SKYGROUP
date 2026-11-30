import { obtener } from '@/servicios/api/solicitudes'
import { ResumenPanelSchema } from '../contratos/indicadores.contratos'
import { crearConfiguracionIndicadores } from '../configuraciones/indicadores.configuracion'
import { serializarFiltrosPanel } from '../configuraciones/periodos-panel.configuracion'

export class ServicioPanelNoDisponibleError extends Error {
  constructor(mensaje = 'El servicio de indicadores no está configurado.') {
    super(mensaje)
    this.name = 'ServicioPanelNoDisponibleError'
    this.api = Object.freeze({ tipo: 'disponibilidad', estado: null, claveMensaje: 'panel.errores.servicioNoConfigurado', cancelado: false, reintentable: false })
  }
}

export class ContratoIndicadoresInvalidoError extends Error {
  constructor(errores) {
    super('La respuesta de indicadores incumple el contrato esperado.')
    this.name = 'ContratoIndicadoresInvalidoError'
    this.api = Object.freeze({ tipo: 'contrato', estado: null, claveMensaje: 'panel.errores.respuestaInvalida', cancelado: false, reintentable: false })
    this.errores = errores
  }
}

function extraerRespuesta(respuesta) {
  const cuerpo = respuesta?.data
  return cuerpo && typeof cuerpo === 'object' && 'data' in cuerpo ? cuerpo.data : cuerpo
}

export function crearServicioPanel({ configuracion = crearConfiguracionIndicadores(), solicitar = obtener, adaptadorDemostracion = null, serializarFiltros = serializarFiltrosPanel } = {}) {
  async function consultarResumenPanel({ identificadores, graficoIds, operacionesSolicitadas = [], resumenesSolicitados = [], periodo, contexto, signal, demostracion = false, adaptadorDemostracion: adaptadorSolicitud = adaptadorDemostracion } = {}) {
    if (demostracion) {
      if (typeof adaptadorSolicitud !== 'function') throw new ServicioPanelNoDisponibleError()
      return validarRespuesta(await adaptadorSolicitud({ identificadores, graficoIds, operacionesSolicitadas, resumenesSolicitados, periodo, contexto, signal }))
    }
    if (!configuracion.rutaResumen) throw new ServicioPanelNoDisponibleError()
    const respuesta = await solicitar(configuracion.rutaResumen, {
      signal,
      params: {
        indicadores: [...(identificadores ?? [])].join(','),
        ...(graficoIds?.length ? { graficos: [...graficoIds].join(',') } : {}),
        ...(resumenesSolicitados.length ? { resumenes: [...resumenesSolicitados].join(',') } : {}),
        ...serializarFiltros(periodo),
      },
    })
    return validarRespuesta(extraerRespuesta(respuesta))
  }

  async function consultarIndicadores(opciones = {}) {
    return (await consultarResumenPanel(opciones)).indicadores
  }

  async function consultarIndicador(identificador, opciones = {}) {
    const indicadores = await consultarIndicadores({ ...opciones, identificadores: [identificador] })
    return indicadores.find((indicador) => String(indicador.identificador) === String(identificador)) ?? null
  }

  return Object.freeze({ consultarResumenPanel, consultarIndicadores, consultarIndicador, disponible: Boolean(configuracion.rutaResumen) || Boolean(adaptadorDemostracion) })
}

function validarRespuesta(valor) {
  const resultado = ResumenPanelSchema.safeParse(valor)
  if (!resultado.success) throw new ContratoIndicadoresInvalidoError(resultado.error.issues)
  return resultado.data
}

export const servicioPanel = crearServicioPanel()
