<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import MenuAcciones from '@/compartido/componentes/interacciones/MenuAcciones.vue'
import { useSesion } from '@/compartido/composables/useSesion'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { obtenerDestinoSeguro } from '@/rutas/guardias/destino-seguro'
import { EVENTO_ABRIR_PREFERENCIAS } from '@/compartido/constantes/eventos-interfaz'

const { t } = useI18n()
const ruta = useRoute()
const router = useRouter()
const sesion = useSesion()
const almacen = useAlmacenSesion()
const claveEntorno = import.meta.env.DEV ? 'sistema.entornoDesarrollo' : 'sistema.entornoProduccion'

const iniciales = computed(() => {
  const nombre = sesion.usuarioActual.value?.nombre?.trim()
  if (!nombre) return '—'
  return nombre.split(/\s+/).slice(0, 2).map((parte) => parte[0]).join('').toLocaleUpperCase()
})

const acciones = computed(() => [
  { id: 'cuenta', etiqueta: t('navegacion.miCuenta'), icono: 'modulos.autenticacion', visible: sesion.estaAutenticado.value },
  { id: 'empresa', etiqueta: t('contexto.cambiarEmpresa'), icono: 'modulos.activos', visible: sesion.estaAutenticado.value },
  { id: 'preferencias', etiqueta: t('navegacion.preferencias'), icono: 'configuracion', visible: true },
  { separador: true },
  { id: 'cerrar-sesion', etiqueta: t('acciones.cerrarSesion'), icono: 'cerrar', variante: 'peligro', visible: sesion.estaAutenticado.value },
])

async function seleccionarAccion(id) {
  if (id === 'cuenta') await router.push({ name: 'mi-cuenta' })
  if (id === 'empresa') {
    const destino = obtenerDestinoSeguro(router, ruta.name).name
    await router.push({ name: 'autenticacion-seleccionar-empresa', query: { destino } })
  }
  if (id === 'preferencias' && typeof window !== 'undefined') {
    window.dispatchEvent(new Event(EVENTO_ABRIR_PREFERENCIAS))
  }
  if (id === 'cerrar-sesion') {
    await almacen.cerrarSesion()
    const cierrePendiente = almacen.cierreRemotoConfirmado === false
    await router.replace({
      name: 'autenticacion-iniciar-sesion',
      ...(cierrePendiente ? { query: { cierre: 'sin-confirmar' } } : {}),
    })
  }
}
</script>

<template>
  <div v-if="sesion.estaAutenticado.value" class="menu-usuario" data-testid="menu-usuario">
    <span v-if="sesion.modoDemostracionActivo.value" class="menu-usuario__demostracion" role="status">
      {{ t('autenticacion.modoDemostracion') }}
    </span>
    <span v-else class="menu-usuario__entorno">{{ t(claveEntorno) }}</span>
    <span class="menu-usuario__iniciales" aria-hidden="true">{{ iniciales }}</span>
    <span class="menu-usuario__identidad">
      <strong class="menu-usuario__nombre">{{ sesion.nombreUsuario.value }}</strong>
      <small v-if="sesion.correoUsuario.value" class="menu-usuario__correo">{{ sesion.correoUsuario.value }}</small>
    </span>
    <MenuAcciones
      :acciones="acciones"
      :etiqueta="t('navegacion.perfil')"
      icono="modulos.autenticacion"
      @seleccionar="seleccionarAccion"
    />
  </div>
</template>

<style scoped>
.menu-usuario { display: inline-flex; min-width: 0; align-items: center; gap: var(--erp-espacio-2); }
.menu-usuario__demostracion, .menu-usuario__entorno { padding: var(--erp-espacio-1) var(--erp-espacio-2); border: 1px solid #496482; border-radius: var(--erp-radio-md); color: var(--erp-corporativo-plata); font-size: var(--erp-texto-xs); white-space: nowrap; }
.menu-usuario__demostracion { color: var(--erp-corporativo-dorado-brillante); border-color: var(--erp-corporativo-dorado-oscuro); }
.menu-usuario__iniciales { display: grid; flex: 0 0 auto; place-items: center; width: 2rem; height: 2rem; border-radius: 50%; color: var(--erp-corporativo-dorado-brillante); background: var(--erp-corporativo-azul-acero); font-size: var(--erp-texto-xs); font-weight: 700; }
.menu-usuario__identidad { display: grid; min-width: 0; max-width: 11rem; }
.menu-usuario__nombre, .menu-usuario__correo { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.menu-usuario__nombre { color: var(--erp-corporativo-blanco); font-size: var(--erp-texto-sm); }
.menu-usuario__correo { color: var(--erp-corporativo-plata); font-size: var(--erp-texto-xs); }
@media (max-width: 900px) { .menu-usuario__entorno { display: none; } }
@media (max-width: 900px) { .menu-usuario__identidad { display: none; } }
@media (max-width: 30rem) { .menu-usuario__iniciales { display: none; } }
</style>
