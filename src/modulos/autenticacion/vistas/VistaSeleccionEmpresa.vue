<script setup>
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { useAlmacenSesion } from '@/almacenes/sesion.almacen'
import { useEmpresa } from '@/compartido/composables/useEmpresa'
import { useSucursal } from '@/compartido/composables/useSucursal'
import { useContextoEmpresarial } from '@/compartido/composables/useContextoEmpresarial'
import { useAutorizacion } from '@/compartido/composables/useAutorizacion'
import { useModulos } from '@/compartido/composables/useModulos'
import { obtenerDestinoSeguro } from '@/rutas/guardias/destino-seguro'
import EncabezadoAutenticacion from '@/modulos/autenticacion/componentes/EncabezadoAutenticacion.vue'
import PanelIdentidadAutenticacion from '@/modulos/autenticacion/componentes/PanelIdentidadAutenticacion.vue'
import SelectorEmpresa from '@/compartido/componentes/seguridad/SelectorEmpresa.vue'
import SelectorSucursal from '@/compartido/componentes/seguridad/SelectorSucursal.vue'
import ResumenContextoEmpresarial from '@/compartido/componentes/seguridad/ResumenContextoEmpresarial.vue'
import EntradaTexto from '@/compartido/componentes/formularios/EntradaTexto.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import EstadoError from '@/compartido/componentes/estados/EstadoError.vue'
import EstadoVacio from '@/compartido/componentes/estados/EstadoVacio.vue'

const { t } = useI18n({ useScope: 'global' })
const ruta = useRoute()
const router = useRouter()
const sesion = useAlmacenSesion()
const autorizacion = useAutorizacion()
const { modulosNavegables } = useModulos()
const consulta = ref('')
const errorCarga = ref(null)
const confirmacionLista = ref(false)
const { empresasEncontradas, empresaProvisional, empresaProvisionalId, estadoEmpresas, cargarEmpresas, seleccionarEmpresa } = useEmpresa(consulta)
const { sucursalesDisponibles, sucursalProvisional, sucursalProvisionalId, estadoSucursales, cargarSucursales, seleccionarSucursal } = useSucursal()
const contexto = useContextoEmpresarial()
const sucursalesDisponiblesEmpresa = computed(() => empresaProvisionalId.value !== null && empresaProvisionalId.value !== undefined)
const puedeContinuar = computed(() => Boolean(empresaProvisional.value)
  && (sucursalProvisionalId.value == null || Boolean(sucursalProvisional.value))
  && estadoEmpresas.value === 'exitoso' && estadoSucursales.value === 'exitoso'
  && !contexto.estaCambiando.value)

async function cambiarEmpresa(identificador) {
  confirmacionLista.value = false
  await seleccionarEmpresa(identificador)
}

function rutaAutorizada(nombre) {
  if (typeof nombre !== 'string' || !router.hasRoute(nombre)) return false
  const destino = router.resolve({ name: nombre })
  return destino.matched.every(({ meta }) => {
    const requisitos = meta.requisitosAutorizacion ?? meta.autorizacion
    return requisitos == null || autorizacion.puede(requisitos)
  })
}

async function continuarAUnaRutaPermitida() {
  const destinoSolicitado = obtenerDestinoSeguro(router, ruta.query.destino).name
  const destinos = [destinoSolicitado, ...modulosNavegables.value.map(({ id }) => id)]
  const nombrePermitido = destinos.find((nombre, indice) => (
    nombre !== 'autenticacion-seleccionar-empresa'
      && destinos.indexOf(nombre) === indice
      && rutaAutorizada(nombre)
  ))
  if (nombrePermitido) await router.replace({ name: nombrePermitido })
  else confirmacionLista.value = true
}

async function confirmar() {
  confirmacionLista.value = false
  errorCarga.value = null
  if (!puedeContinuar.value) return
  const confirmada = await contexto.confirmarContexto()
  if (confirmada) await continuarAUnaRutaPermitida()
  else errorCarga.value = contexto.error.value
}

async function reintentar() {
  errorCarga.value = null
  if (estadoEmpresas.value === 'error' || empresasEncontradas.value.length === 0) {
    await cargarEmpresas({ reintentar: true })
    return
  }
  if (empresaProvisionalId.value != null) await cargarSucursales(empresaProvisionalId.value, { reintentar: true })
}

async function cerrarSesion() {
  await sesion.cerrarSesion()
  await router.replace({ name: 'autenticacion-iniciar-sesion' })
}

onMounted(async () => {
  await cargarEmpresas()
  if (empresaProvisionalId.value != null) await cargarSucursales(empresaProvisionalId.value)
})
</script>

<template>
  <div class="vista-seleccion-empresa" data-testid="vista-seleccion-empresa">
    <PanelIdentidadAutenticacion />
    <section class="vista-seleccion-empresa__contenido" aria-labelledby="titulo-seleccion-empresa">
      <EncabezadoAutenticacion
        id="titulo-seleccion-empresa"
        icono="modulos.activos"
        :titulo="t('contexto.titulo')"
        :descripcion="t('contexto.descripcion')"
      />

      <EstadoError
        v-if="errorCarga || contexto.error.value"
        :error="errorCarga || contexto.error.value"
        :titulo="t('contexto.errorTitulo')"
        :mensaje="t((errorCarga || contexto.error.value)?.claveMensaje || 'errores.api.inesperado')"
        permitir-reintentar
        @reintentar="reintentar"
      />

      <template v-if="empresasEncontradas.length">
        <EntradaTexto
          v-model="consulta"
          id="buscar-empresa"
          :etiqueta="t('contexto.buscarEmpresa')"
          tipo="busqueda"
          icono="buscar"
          autocomplete="off"
        />
        <SelectorEmpresa
          :model-value="empresaProvisionalId"
          :opciones="empresasEncontradas"
          :cargando="estadoEmpresas === 'cargando'"
          :deshabilitado="contexto.estaCambiando.value"
          @update:model-value="cambiarEmpresa"
        />
        <SelectorSucursal
          v-if="sucursalesDisponiblesEmpresa"
          :model-value="sucursalProvisionalId"
          :opciones="sucursalesDisponibles"
          permitir-vacio
          :cargando="estadoSucursales === 'cargando'"
          :deshabilitado="contexto.estaCambiando.value || !empresaProvisional"
          @update:model-value="seleccionarSucursal"
        />
        <ResumenContextoEmpresarial
          :empresa="empresaProvisional"
          :sucursal="sucursalProvisional"
        :moneda="sucursalProvisional?.moneda || empresaProvisional?.moneda || null"
        :zona-horaria="sucursalProvisional?.zonaHoraria || empresaProvisional?.zonaHoraria || null"
        />
        <p v-if="confirmacionLista" class="vista-seleccion-empresa__confirmada" role="status">
          {{ t('contexto.confirmacionExitosa') }}
        </p>
        <div class="vista-seleccion-empresa__acciones">
          <BotonBase
            :etiqueta="t('contexto.continuar')"
            icono="siguiente"
            :cargando="contexto.estaCambiando.value"
            :deshabilitado="!puedeContinuar"
            @click="confirmar"
          />
          <BotonBase
            variante="secundario"
            apariencia="texto"
            :etiqueta="t('autenticacion.cerrarSesion')"
            :deshabilitado="contexto.estaCambiando.value"
            @click="cerrarSesion"
          />
        </div>
      </template>

      <EstadoVacio
      v-else-if="estadoEmpresas === 'exitoso'"
        :titulo="t('contexto.sinEmpresas')"
        :descripcion="t('contexto.sinEmpresasDescripcion')"
      >
        <template #acciones>
          <BotonBase :etiqueta="t('acciones.reintentar')" icono="actualizar" @click="reintentar" />
          <BotonBase variante="secundario" apariencia="texto" :etiqueta="t('autenticacion.cerrarSesion')" @click="cerrarSesion" />
        </template>
      </EstadoVacio>

      <div v-else-if="estadoEmpresas === 'cargando'" class="vista-seleccion-empresa__cargando erp-carga-aeronautica" role="status" aria-live="polite">
        <IconoBase nombre="estados.pendiente" :tamano="18" />
        {{ t('contexto.cargandoEmpresas') }}
      </div>
    </section>
  </div>
</template>

<style scoped>
.vista-seleccion-empresa { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(20rem, .95fr); gap: clamp(var(--erp-espacio-5), 5vw, var(--erp-espacio-10)); inline-size: min(100%, 76rem); min-inline-size: 0; margin-inline: auto; align-items: stretch; }
.vista-seleccion-empresa__contenido { display: grid; align-content: center; gap: var(--erp-espacio-5); min-width: 0; padding: clamp(var(--erp-espacio-2), 3vw, var(--erp-espacio-8)); }
.vista-seleccion-empresa__acciones { display: flex; flex-wrap: wrap; align-items: center; gap: var(--erp-espacio-3); }
.vista-seleccion-empresa__confirmada { margin: 0; color: var(--erp-color-correcto); }
.vista-seleccion-empresa__cargando { min-height: var(--erp-altura-control); color: var(--erp-color-texto-secundario); }
@media (max-width: 760px) { .vista-seleccion-empresa { display: block; inline-size: min(100%, 34rem); } .vista-seleccion-empresa__contenido { padding: var(--erp-espacio-3); } }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { scroll-behavior: auto !important; animation-duration: 1ms !important; transition-duration: 1ms !important; } }
</style>
