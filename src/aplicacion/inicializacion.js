import enrutador from '@/rutas'
import { pinia } from './complementos/pinia'
import { internacionalizacion } from '@/idiomas'
import { sincronizarIdioma } from '@/idiomas/sincronizacion'
import { actualizarTituloDocumento } from '@/rutas/titulos'
import { registrarPrimeVue } from '@/aplicacion/complementos/primevue'
import { sincronizarPreferenciasVisuales } from './sincronizacion-visual'
import { useAlmacenPreferencias } from '@/almacenes/preferencias.almacen'

export function inicializarAplicacion(aplicacion) {
  aplicacion.use(pinia)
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
