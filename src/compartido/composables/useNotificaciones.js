import { useI18n } from 'vue-i18n'
import { useToast } from 'primevue/usetoast'
import { obtenerClaveMensajeErrorApi } from '@/servicios/api/errores'
import { GRUPO_NOTIFICACIONES, VARIANTES_NOTIFICACIONES } from '../contratos/notificaciones.contratos'

const VENTANA_DUPLICADOS_MS = 2000
const MAXIMO_HUELLAS = 64
const huellasPorServicio = new WeakMap()

export function useNotificaciones() {
  const servicio = useToast()
  const { t } = useI18n()
  if (!huellasPorServicio.has(servicio)) huellasPorServicio.set(servicio, new Map())
  const huellas = huellasPorServicio.get(servicio)

  function publicar(variante, opciones = {}) {
    const visual = VARIANTES_NOTIFICACIONES[variante]
    const titulo = opciones.titulo?.trim() || t(visual.titulo)
    const mensaje = opciones.mensaje || undefined
    const duracion = opciones.duracion ?? 5000
    const persistente = opciones.persistente ?? (duracion === 0 || (variante === 'peligro' && opciones.duracion == null))
    const huella = opciones.clave ?? JSON.stringify([variante, titulo, mensaje, Boolean(persistente)])
    const ahora = Date.now()

    for (const [clave, vence] of huellas) {
      if (vence <= ahora) huellas.delete(clave)
    }
    if (huellas.has(huella)) return false
    if (huellas.size >= MAXIMO_HUELLAS) huellas.delete(huellas.keys().next().value)
    huellas.set(huella, ahora + VENTANA_DUPLICADOS_MS)

    servicio.add({
      group: GRUPO_NOTIFICACIONES,
      severity: visual.severidad,
      summary: titulo,
      detail: mensaje,
      life: persistente ? undefined : Number.isFinite(duracion) && duracion > 0 ? duracion : 5000,
    })
    return true
  }

  function notificarErrorApi(error, opciones = {}) {
    const clave = obtenerClaveMensajeErrorApi(error)
    if (!clave) return false
    return publicar('peligro', { ...opciones, mensaje: opciones.mensaje || t(clave) })
  }

  function limpiarNotificaciones() {
    huellas.clear()
    servicio.removeGroup(GRUPO_NOTIFICACIONES)
  }

  return {
    notificarExito: (opciones) => publicar('exito', opciones),
    notificarInformacion: (opciones) => publicar('informacion', opciones),
    notificarAdvertencia: (opciones) => publicar('advertencia', opciones),
    notificarError: (opciones) => publicar('peligro', opciones),
    notificarErrorApi,
    limpiarNotificaciones,
  }
}
