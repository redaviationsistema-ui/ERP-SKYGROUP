import { internacionalizacion } from '@/idiomas'

export function actualizarTituloDocumento(ruta) {
  if (typeof document === 'undefined') return

  const traductor = internacionalizacion.global
  const nombreSistema = traductor.t('sistema.nombre')
  const claveTitulo = ruta?.meta?.claveTitulo

  if (
    typeof claveTitulo !== 'string' ||
    !claveTitulo.trim() ||
    !traductor.te(claveTitulo)
  ) {
    document.title = nombreSistema
    return
  }

  document.title = `${traductor.t(claveTitulo)} | ${nombreSistema}`
}
