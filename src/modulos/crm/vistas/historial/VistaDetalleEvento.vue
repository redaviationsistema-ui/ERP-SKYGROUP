<script setup>
import { computed, onScopeDispose, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { rutasRecursosHistorial, etiquetaRecursoHistorial } from '../../configuraciones/historial-comercial.configuracion'
import { esIdentificadorRecurso } from '@/compartido/contratos/recursos.contratos'
import { EventoComercialSchema, EntidadesHistorialComercial } from '../../contratos/historial-comercial.contratos'
import { servicioHistorialComercial } from '../../servicios/historial-comercial.servicio'
import { useEstadoCrm } from '../../composables/useEstadoCrm'

const ruta = useRoute()
const router = useRouter()
const { t } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const { sesion } = useEstadoCrm()
const evento = ref(null)
const error = ref(null)
const estado = ref('cargando')
let turno = 0
let controlador
const recursoNavegable = ref(false)
const entidadesHistorial = new Set(EntidadesHistorialComercial)
const etiquetaTipo = computed(() => evento.value ? t(`crm.historial.tipos.${evento.value.tipo}`) : '')
const registroNavegable = computed(() => Boolean(evento.value && recursoNavegable.value && rutasRecursosHistorial[evento.value.recurso] && esIdentificadorRecurso(evento.value.registroId)))
watch(() => [ruta.params.id, sesion.usuarioActual.value, sesion.contextoEmpresarial.value, sesion.permisos.value], async ([id]) => {
  const revision = ++turno
  controlador?.abort()
  controlador = new AbortController()
  evento.value = null
  recursoNavegable.value = false
  error.value = null
  estado.value = 'cargando'
  try {
    const respuesta = await servicioHistorialComercial.consultar(String(id), { signal: controlador.signal })
    const validacion = EventoComercialSchema.safeParse(respuesta?.datos)
    if (!validacion.success) throw new TypeError('El evento no cumple el contrato de lectura.')
    if (revision !== turno || controlador.signal.aborted) return
    evento.value = validacion.data
    recursoNavegable.value = respuesta.recursoNavegable === true
    estado.value = 'exitoso'
  } catch (causa) {
    if (revision !== turno || causa?.name === 'AbortError') return
    error.value = causa
    estado.value = 'error'
  }
}, { immediate: true })
onScopeDispose(() => { turno += 1; controlador?.abort() })
function abrirRegistro() {
  const actual = evento.value
  if (!actual || !registroNavegable.value) return
  void router.push({ name: rutasRecursosHistorial[actual.recurso], params: { id: actual.registroId } })
}
</script>

<template>
  <main class="detalle-evento">
    <header><BotonBase variante="secundario" :etiqueta="t('crm.historial.volver')" @click="router.push({ name: 'crm-historial' })" /><h1>{{ t('crm.historial.detalle.titulo') }}</h1></header>
    <p v-if="estado === 'cargando'" role="status">{{ t('estados.cargando') }}</p>
    <p v-else-if="error" role="alert">{{ t(error.api?.claveMensaje ?? 'crm.historial.noDisponible') }}</p>
    <dl v-else-if="evento">
      <dt>{{ t('crm.historial.campos.tipo') }}</dt><dd>{{ etiquetaTipo }}</dd>
      <dt>{{ t('crm.historial.campos.fecha') }}</dt><dd><time :datetime="evento.fechaHora">{{ formatos.formatearFechaHora(evento.fechaHora) }}</time></dd>
      <dt>{{ t('crm.historial.campos.recurso') }}</dt><dd>{{ t(etiquetaRecursoHistorial(evento.recurso)) }}</dd>
      <dt>{{ t('crm.historial.campos.registro') }}</dt><dd><button class="detalle-evento__enlace" type="button" :disabled="!registroNavegable" @click="abrirRegistro">{{ evento.titulo }}</button></dd>
      <dt v-if="evento.autor">{{ t('crm.historial.campos.autor') }}</dt><dd v-if="evento.autor">{{ evento.autor.nombre }}</dd>
      <dt v-if="evento.responsableAnterior">{{ t('crm.historial.campos.responsableAnterior') }}</dt><dd v-if="evento.responsableAnterior">{{ evento.responsableAnterior.nombre }}</dd>
      <dt v-if="evento.motivo">{{ t('crm.historial.campos.motivo') }}</dt><dd v-if="evento.motivo">{{ evento.motivo }}</dd>
      <dt v-if="evento.responsable">{{ t('crm.historial.campos.responsable') }}</dt><dd v-if="evento.responsable">{{ evento.responsable.nombre }}</dd>
      <dt v-if="evento.descripcion">{{ t('crm.historial.campos.descripcion') }}</dt><dd v-if="evento.descripcion">{{ evento.descripcion }}</dd>
      <dt v-if="evento.estadoAnterior">{{ t('crm.historial.campos.estadoAnterior') }}</dt><dd v-if="evento.estadoAnterior">{{ evento.estadoAnterior }}</dd>
      <dt v-if="evento.estadoPosterior">{{ t('crm.historial.campos.estadoPosterior') }}</dt><dd v-if="evento.estadoPosterior">{{ evento.estadoPosterior }}</dd>
      <dt v-if="evento.resultado">{{ t('crm.historial.campos.resultado') }}</dt><dd v-if="evento.resultado">{{ evento.resultado }}</dd>
      <dt v-if="evento.relaciones.length">{{ t('crm.historial.relaciones') }}</dt><dd v-if="evento.relaciones.length"><ul><li v-for="relacion in evento.relaciones" :key="`${relacion.tipo}:${relacion.id}`">{{ t(etiquetaRecursoHistorial(relacion.tipo)) }}: {{ relacion.nombre ?? relacion.id }}<RouterLink v-if="entidadesHistorial.has(relacion.tipo) && esIdentificadorRecurso(relacion.id)" :to="relacion.tipo === 'cotizaciones' ? { name: 'crm-cotizacion-historial', params: { id: relacion.id } }
        : { name: 'crm-historial-entidad', params: { tipo: relacion.tipo, id: relacion.id } }">{{ t('crm.historial.verHistorialEntidadDe', { nombre: relacion.nombre ?? relacion.id }) }}</RouterLink></li></ul></dd>
    </dl>
  </main>
</template>

<style scoped>
.detalle-evento { display: grid; gap: var(--erp-espacio-4); }
.detalle-evento header { display: flex; align-items: center; gap: var(--erp-espacio-3); flex-wrap: wrap; }
.detalle-evento h1 { margin: 0; }
.detalle-evento dl { display: grid; grid-template-columns: minmax(10rem, auto) minmax(0, 1fr); gap: var(--erp-espacio-2) var(--erp-espacio-4); padding: var(--erp-padding-contenedor); border: 1px solid var(--erp-color-borde); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie); }
.detalle-evento dt { color: var(--erp-color-texto-secundario); }
.detalle-evento dd { margin: 0; overflow-wrap: anywhere; }
.detalle-evento__enlace { padding: 0; border: 0; color: var(--erp-color-primario); background: transparent; font: inherit; text-decoration: underline; cursor: pointer; }
@media (max-width: 36rem) { .detalle-evento dl { grid-template-columns: 1fr; } }
</style>
