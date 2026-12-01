import { autorizarEnSesionActual } from '@/compartido/composables/useAutorizacion'
import { PERMISOS_LLAMADAS_COTIZACION as permisos } from '../configuraciones/llamadas.configuracion'
import { PERMISOS_COTIZACIONES, requisitosCotizacion } from '../configuraciones/cotizaciones-crm.configuracion'
import { RECURSOS_CRM } from '../configuraciones/recursos-crm.configuracion'
import { RegistroResultadoLlamadaSchema } from '../contratos/llamadas.contratos'
import { crearServicioCrm } from './crearServicioCrm'
import { crearServicioCrmDemostracion } from './crearServicioCrmDemostracion'

export const puedeConsultarLlamadasCotizacion = () => autorizarEnSesionActual(requisitosCotizacion(permisos.consultar))
  && autorizarEnSesionActual(requisitosCotizacion(PERMISOS_COTIZACIONES.consultar))
export const puedeVincularLlamadaCotizacion = () => puedeConsultarLlamadasCotizacion()
  && autorizarEnSesionActual(requisitosCotizacion(permisos.vincular))

function configurarContexto(sesion, operacion) {
  const contexto = sesion.contextoEmpresarial
  const usuario = sesion.usuarioActual
  const consultar = puedeConsultarLlamadasCotizacion()
  const todas = consultar && autorizarEnSesionActual(requisitosCotizacion(permisos.consultarTodas))
  const vincular = puedeVincularLlamadaCotizacion()
  const soloVinculadas = !sesion.roles?.includes('Administrador de demostración')
  function confirmarContextoLocal() {
    if (!sesion.modoDemostracionActivo || sesion.contextoEmpresarial !== contexto || sesion.usuarioActual !== usuario
      || !autorizarEnSesionActual(RECURSOS_CRM.llamadas.requisitosLectura)
      || (!soloVinculadas && !sesion.roles?.includes('Administrador de demostración'))
      || (soloVinculadas && !permitirLecturaLocal(operacion))
      || (consultar && !puedeConsultarLlamadasCotizacion()) || (vincular && !puedeVincularLlamadaCotizacion())
      || (todas && !autorizarEnSesionActual(requisitosCotizacion(permisos.consultarTodas)))) {
      throw Object.assign(new Error('La sesión o los permisos de llamadas cambiaron.'), {
        api: { estado: 403, tipo: 'autorizacion', claveMensaje: 'errores.api.accesoDenegado' },
      })
    }
  }
  confirmarContextoLocal()
  return { accesoLlamadasCotizacion: { consultar, todas, vincular, soloVinculadas }, actorLlamada: { id: usuario.id, nombre: usuario.nombre }, confirmarContextoLocal }
}

function permitirLecturaLocal(operacion) {
  return ['listar', 'consultar', 'consultarCotizacionLlamada'].includes(operacion) && puedeConsultarLlamadasCotizacion()
}

export const servicioLlamadas = crearServicioCrmDemostracion({
  recurso: 'llamadas',
  ...(import.meta.env.DEV && !import.meta.env.PROD ? { configurarContexto, permitirLecturaLocal } : {}),
  consultasDemostracion: ['consultarCotizacionLlamada'],
  permisosReferencias: { cotizacionId: permisos.vincular },
  servicioApi: crearServicioCrm(RECURSOS_CRM.llamadas),
  esquemaCreacion: RECURSOS_CRM.llamadas.esquemas.crear,
  esquemaActualizacion: RECURSOS_CRM.llamadas.esquemas.actualizar,
  operacionesDemostracion: ['iniciar', 'finalizar', 'cancelar', 'registrarResultado'],
})

export function validarResultadoLlamada(datos) {
  return RegistroResultadoLlamadaSchema.parse(datos)
}
