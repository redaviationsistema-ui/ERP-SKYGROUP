<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAutenticacion } from '@/modulos/autenticacion/composables/useAutenticacion'
import { obtenerDestinoSeguro } from '@/rutas/guardias/destino-seguro'
import EncabezadoAutenticacion from '@/modulos/autenticacion/componentes/EncabezadoAutenticacion.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import EstadoError from '@/compartido/componentes/estados/EstadoError.vue'

const { t } = useI18n({ useScope: 'global' })
const ruta = useRoute()
const router = useRouter()
const autenticacion = useAutenticacion()
const reintentando = ref(false)
const errorReintento = ref(false)
const textoEstado = computed(() => reintentando.value
  ? t('autenticacion.verificandoSesion')
  : t('autenticacion.servicioNoDisponible'))

async function reintentarVerificacion() {
  if (reintentando.value) return
  reintentando.value = true
  errorReintento.value = false
  try {
    const verificada = await autenticacion.verificarSesion()
    if (verificada && autenticacion.estaAutenticado.value) {
      await router.replace(obtenerDestinoSeguro(router, ruta.query.destino))
    } else if (autenticacion.estado.value === 'noAutenticada') {
      await router.replace({
        name: 'autenticacion-iniciar-sesion',
        query: { destino: obtenerDestinoSeguro(router, ruta.query.destino).name },
      })
    }
  } catch {
    errorReintento.value = true
  } finally {
    reintentando.value = false
  }
}

function regresarInicioSesion() {
  return router.replace({
    name: 'autenticacion-iniciar-sesion',
    query: { destino: obtenerDestinoSeguro(router, ruta.query.destino).name },
  })
}
</script>

<template>
  <section class="vista-sesion-no-disponible" data-testid="vista-sesion-no-disponible" aria-labelledby="titulo-sesion-no-disponible">
    <EncabezadoAutenticacion
      id="titulo-sesion-no-disponible"
      icono="advertencia"
      :titulo="t('autenticacion.sesionNoVerificable')"
      :descripcion="textoEstado"
    />
    <EstadoError
      v-if="errorReintento"
      :error="{ tipo: 'inesperado' }"
      :titulo="t('autenticacion.sesionNoVerificable')"
      :mensaje="t('autenticacion.servicioNoDisponible')"
    />
    <div class="vista-sesion-no-disponible__acciones">
      <BotonBase
        icono="actualizar"
        :etiqueta="t('autenticacion.reintentarVerificacion')"
        :cargando="reintentando"
        :deshabilitado="reintentando"
        @click="reintentarVerificacion"
      />
      <BotonBase
        variante="secundario"
        apariencia="contorno"
        :etiqueta="t('autenticacion.regresarInicioSesion')"
        :deshabilitado="reintentando"
        @click="regresarInicioSesion"
      />
    </div>
  </section>
</template>

<style scoped>
.vista-sesion-no-disponible { display: grid; gap: var(--erp-espacio-5); inline-size: min(100%, 38rem); }
.vista-sesion-no-disponible__acciones { display: flex; flex-wrap: wrap; gap: var(--erp-espacio-3); }
@media (max-width: 480px) { .vista-sesion-no-disponible__acciones { display: grid; } }
</style>
