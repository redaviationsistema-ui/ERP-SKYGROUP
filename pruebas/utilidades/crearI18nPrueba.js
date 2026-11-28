import { createI18n } from 'vue-i18n'
import mensajesIngles from '@/idiomas/en-US.json'
import mensajesEspanol from '@/idiomas/es-MX.json'
import { IDIOMAS_DISPONIBLES } from '@/compartido/contratos/preferencias.contratos'

/** Crea una instancia aislada de Vue I18n con los diccionarios de producción. */
export function crearI18nPrueba({ idioma = 'es-MX', opciones = {} } = {}) {
  if (!IDIOMAS_DISPONIBLES.includes(idioma)) {
    throw new RangeError(`Idioma de prueba no admitido: ${idioma}.`)
  }

  return createI18n({
    legacy: false,
    fallbackLocale: 'es-MX',
    messages: { 'es-MX': mensajesEspanol, 'en-US': mensajesIngles },
    ...opciones,
    locale: idioma,
  })
}
