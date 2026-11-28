import { computed, toValue } from 'vue'
import { useModulos } from './useModulos'

function normalizar(texto) {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ')
}

export function useBusquedaModulos(consulta) {
  const { modulosNavegables } = useModulos()
  const indice = computed(() => modulosNavegables.value.map((modulo) => ({
    modulo,
    campos: [modulo.titulo, modulo.id, modulo.tituloGrupo].map(normalizar),
  })))

  return computed(() => {
    const busqueda = normalizar(toValue(consulta))
    if (!busqueda) return modulosNavegables.value
    const palabras = busqueda.split(' ')
    return indice.value.map(({ modulo, campos }) => {
      const partes = campos.flatMap((campo) => campo.split(/[\s-]+/))
      const prioridad = campos.includes(busqueda) ? 0
        : palabras.every((palabra) => partes.some((parte) => parte.startsWith(palabra))) ? 1
          : palabras.every((palabra) => campos.some((campo) => campo.includes(palabra))) ? 2 : Infinity
      return { modulo, prioridad }
    }).filter(({ prioridad }) => Number.isFinite(prioridad))
      .sort((a, b) => a.prioridad - b.prioridad)
      .map(({ modulo }) => modulo)
  })
}
