import enrutador from '@/rutas'
import { pinia } from './complementos/pinia'
import { internacionalizacion } from '@/idiomas'
import { sincronizarIdioma } from '@/idiomas/sincronizacion'
import { actualizarTituloDocumento } from '@/rutas/titulos'
import { registrarPrimeVue } from '@/aplicacion/complementos/primevue'
import { sincronizarPreferenciasVisuales } from './sincronizacion-visual'
import { useAlmacenPreferencias } from '@/almacenes/preferencias.almacen'
import { registrarGuardiaAutenticacion } from '@/rutas/guardias/autenticacion.guardia'
import { registrarGuardiaAutorizacion } from '@/rutas/guardias/autorizacion.guardia'
import { registrarManejadorRespuesta401 } from '@/servicios/api/gestor-solicitudes'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'

export async function inicializarAplicacion(aplicacion) {
  aplicacion.use(pinia)
  const esRutaAutenticacion = /^\/autenticacion(?:\/|$)/.test(window.location.pathname)
  if (import.meta.env.MODE === 'pruebas-e2e'
    && import.meta.env.VITE_FIXTURA_SESION_E2E === 'true') {
    if (!esRutaAutenticacion) {
      const { prepararSesionEmpresarialE2E } = await import('../../pruebas/e2e/fixtures/sesion-empresarial.js')
      prepararSesionEmpresarialE2E(pinia)
    }
  }
  registrarManejadorRespuesta401((marca) => {
    const sesion = useAlmacenSesion(pinia)
    if (sesion.estaAutenticado && String(sesion.usuarioActual.id) === String(marca.usuarioId)) {
      sesion.limpiarSesionLocal()
    }
  })
  registrarGuardiaAutenticacion(enrutador, pinia)
  registrarGuardiaAutorizacion(enrutador, pinia)
  const preferencias = useAlmacenPreferencias(pinia)
  registrarPrimeVue(aplicacion, preferencias.idioma)

  // La creación del almacén recupera las preferencias de forma síncrona.
  sincronizarIdioma(pinia, () => {
    actualizarTituloDocumento(enrutador.currentRoute.value)
  })
  sincronizarPreferenciasVisuales(pinia)

  aplicacion.use(internacionalizacion)
  aplicacion.use(enrutador)
}
