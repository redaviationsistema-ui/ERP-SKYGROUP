import { defineStore } from 'pinia'
import { ref } from 'vue'
import { DENSIDADES_DISPONIBLES, IDIOMAS_DISPONIBLES, TEMAS_DISPONIBLES } from '@/compartido/contratos/preferencias.contratos'
import { eliminarAlmacenamiento, guardarAlmacenamiento, leerAlmacenamiento } from '@/compartido/utilidades/almacenamiento-local'

const PREDETERMINADAS = { tema: 'claro', idioma: 'es-MX', densidad: 'compacta' }
function sonPreferencias(dato) {
  if (typeof dato !== 'object' || dato === null) return false
  const valor = dato
  return TEMAS_DISPONIBLES.includes(valor.tema) &&
    IDIOMAS_DISPONIBLES.includes(valor.idioma) &&
    DENSIDADES_DISPONIBLES.includes(valor.densidad)
}

export const useAlmacenPreferencias = defineStore('preferencias', () => {
  const tema = ref(PREDETERMINADAS.tema)
  const idioma = ref(PREDETERMINADAS.idioma)
  const densidad = ref(PREDETERMINADAS.densidad)

  function persistir() { guardarAlmacenamiento('preferencias', { tema: tema.value, idioma: idioma.value, densidad: densidad.value }) }
  function inicializarPreferencias() {
    const guardadas = leerAlmacenamiento('preferencias', sonPreferencias)
    const valor = guardadas ?? PREDETERMINADAS
    tema.value = valor.tema
    idioma.value = valor.idioma
    densidad.value = valor.densidad
  }
  function cambiarTema(valor) { tema.value = valor; persistir() }
  function cambiarIdioma(valor) { idioma.value = valor; persistir() }
  function cambiarDensidad(valor) { densidad.value = valor; persistir() }
  function restablecerPreferencias() {
    tema.value = PREDETERMINADAS.tema
    idioma.value = PREDETERMINADAS.idioma
    densidad.value = PREDETERMINADAS.densidad
    eliminarAlmacenamiento('preferencias')
  }

  inicializarPreferencias()
  return { tema, idioma, densidad, inicializarPreferencias, cambiarTema, cambiarIdioma, cambiarDensidad, restablecerPreferencias }
})
