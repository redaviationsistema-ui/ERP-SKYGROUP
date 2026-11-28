import { createI18n } from 'vue-i18n'

import mensajesEspanol from './es-MX.json'
import mensajesIngles from './en-US.json'

export const internacionalizacion = createI18n({
  legacy: false,
  locale: 'es-MX',
  fallbackLocale: 'es-MX',
  messages: {
    'es-MX': mensajesEspanol,
    'en-US': mensajesIngles,
  },
})
