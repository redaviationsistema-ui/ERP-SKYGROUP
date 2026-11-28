<script setup>
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useModulos } from '@/compartido/composables/useModulos'

defineOptions({ name: 'BreadcrumbsModulo' })

const ruta = useRoute()
const router = useRouter()
const { t, te } = useI18n()
const { modulosNavegables } = useModulos()
const niveles = computed(() => {
  const modulo = modulosNavegables.value.find(({ id }) => id === ruta.meta.moduloId)
  if (!modulo) return []
  const enlaces = [{ titulo: t('navegacion.inicio'), destino: { name: 'inicio' } }, { titulo: modulo.tituloGrupo }]
  const vistos = new Set([router.resolve({ name: 'inicio' }).path])
  const agregar = (titulo, destino, rutaResuelta) => {
    if (vistos.has(rutaResuelta.path)) return
    vistos.add(rutaResuelta.path)
    enlaces.push({ titulo, destino })
  }
  const destinoModulo = { name: modulo.id }
  if (router.hasRoute(modulo.id)) agregar(modulo.titulo, destinoModulo, router.resolve(destinoModulo))
  const indice = ruta.matched.findIndex(({ name }) => name === modulo.id)
  if (indice !== -1) {
    for (const registro of ruta.matched.slice(indice + 1)) {
      const clave = registro.meta.claveTitulo
      if (typeof clave !== 'string' || !te(clave)) continue
      if (!registro.name) {
        if (registro === ruta.matched.at(-1)) agregar(t(clave), undefined, ruta)
        continue
      }
      const destino = { name: registro.name, params: ruta.params }
      agregar(t(clave), destino, router.resolve(destino, ruta))
    }
  }
  return enlaces
})
</script>

<template>
  <nav v-if="niveles.length" :aria-label="t('navegacion.contextual')">
    <ol class="breadcrumbs">
      <li v-for="(nivel, indice) in niveles" :key="indice">
        <span v-if="indice" aria-hidden="true">/</span>
        <RouterLink v-if="nivel.destino && indice < niveles.length - 1" :to="nivel.destino">{{ nivel.titulo }}</RouterLink>
        <span v-else :aria-current="indice === niveles.length - 1 ? 'page' : undefined">{{ nivel.titulo }}</span>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.breadcrumbs, .breadcrumbs li { display: flex; flex-wrap: wrap; align-items: center; gap: var(--erp-espacio-2); }
.breadcrumbs { list-style: none; margin: 0; padding: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
.breadcrumbs a { color: var(--erp-color-primario); }
.breadcrumbs [aria-current] { color: var(--erp-color-texto); font-weight: 600; }
</style>
