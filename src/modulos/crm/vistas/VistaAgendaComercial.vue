<script setup>
import { computed, onScopeDispose, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { convertirInstanteLocal } from '../utilidades/instantesCrm'
import { useSolicitud } from '@/compartido/composables/useSolicitud'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import EstadoSolicitud from '@/compartido/componentes/estados/EstadoSolicitud.vue'
import { useEstadoCrm } from '../composables/useEstadoCrm'
import { servicioSeguimientos } from '../servicios'
import { seguimientoVencido } from '../configuraciones/seguimientos.configuracion'

const router = useRouter()
const { t } = useI18n({ useScope: 'global' })
const formatos = useFormatosRegionales()
const { demostracion, sesion } = useEstadoCrm()
const dia = ref(new Intl.DateTimeFormat('en-CA', { timeZone: formatos.zonaHorariaActiva.value || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()))
const periodo = ref('dia')
const pagina = ref(1)
const respuesta = useSolicitud((consulta, { signal }) => servicioSeguimientos.consultarAgenda(consulta, { signal }), { alcanceSolicitud: 'contexto', tipoOperacion: 'lectura' })
const registros = computed(() => respuesta.datos.value?.datos ?? [])
const cargando = respuesta.cargando
const error = respuesta.error
const datosPaginacion = computed(() => respuesta.datos.value?.paginacion)
const zonaHoraria = computed(() => formatos.zonaHorariaActiva.value)
function sumarDias(fecha, cantidad) {
  const [anio, mes, numero] = fecha.split('-').map(Number)
  const siguiente = new Date(Date.UTC(anio, mes - 1, numero + cantidad, 12))
  return `${siguiente.getUTCFullYear()}-${String(siguiente.getUTCMonth() + 1).padStart(2, '0')}-${String(siguiente.getUTCDate()).padStart(2, '0')}`
}
function rangoSeleccionado() {
  let inicio = dia.value
  if (periodo.value === 'semana') {
    const [anio, mes, numero] = inicio.split('-').map(Number)
    const diaSemana = new Date(Date.UTC(anio, mes - 1, numero)).getUTCDay()
    inicio = sumarDias(inicio, -(diaSemana === 0 ? 6 : diaSemana - 1))
  }
  const fin = sumarDias(inicio, periodo.value === 'semana' ? 7 : 1)
  const instante = (fecha) => convertirInstanteLocal(`${fecha}T00:00`, zonaHoraria.value)
  return { desde: instante(inicio), hasta: instante(fin), page: pagina.value, per_page: 50 }
}
async function cargar() {
  if (!zonaHoraria.value) return respuesta.restablecer()
  if (!demostracion.value && !servicioSeguimientos.disponible) return respuesta.restablecer()
  await respuesta.ejecutar(rangoSeleccionado())
}
function mover(cantidad) { dia.value = sumarDias(dia.value, cantidad * (periodo.value === 'semana' ? 7 : 1)) }
function presentarReferencia(valor) { return valor && typeof valor === 'object' ? valor.nombre ?? valor.id : valor ?? '—' }
function hora(valor) { return new Intl.DateTimeFormat(formatos.idioma.value, { timeZone: zonaHoraria.value || 'UTC', hour: '2-digit', minute: '2-digit' }).format(new Date(valor)) }
function etiquetaDia(valor) { return new Intl.DateTimeFormat(formatos.idioma.value, { timeZone: zonaHoraria.value || 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(valor)) }
const agrupados = computed(() => {
  const grupos = new Map()
  for (const registro of registros.value) {
    const clave = new Intl.DateTimeFormat('en-CA', { timeZone: zonaHoraria.value || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(registro.fechaHoraProgramada))
    if (!grupos.has(clave)) grupos.set(clave, [])
    grupos.get(clave).push(registro)
  }
  return [...grupos].map(([fecha, elementos]) => ({ fecha, etiqueta: etiquetaDia(elementos[0].fechaHoraProgramada), elementos }))
})
watch([dia, periodo, pagina, zonaHoraria, () => sesion.contextoEmpresarial.value, () => sesion.usuarioActual.value], () => { void cargar() }, { immediate: true })
onScopeDispose(() => respuesta.cancelar())
</script>

<template>
  <main class="agenda-comercial">
    <header><div><h1>{{ t('crm.seguimientos.agenda.titulo') }}</h1><p>{{ t('crm.seguimientos.agenda.descripcion') }}</p></div><BotonBase :etiqueta="t('crm.seguimientos.volverListado')" variante="secundario" @click="router.push({ name: 'crm-seguimientos' })" /></header>
    <section class="agenda-comercial__controles" :aria-label="t('crm.seguimientos.agenda.controles')">
      <label>{{ t('crm.seguimientos.agenda.fecha') }}<input v-model="dia" type="date"></label>
      <label>{{ t('crm.seguimientos.agenda.periodo') }}<select v-model="periodo"><option value="dia">{{ t('crm.seguimientos.agenda.dia') }}</option><option value="semana">{{ t('crm.seguimientos.agenda.semana') }}</option></select></label>
      <BotonBase :etiqueta="t('crm.seguimientos.agenda.anterior')" variante="secundario" @click="mover(-1)" />
      <BotonBase :etiqueta="t('crm.seguimientos.agenda.siguiente')" variante="secundario" @click="mover(1)" />
      <BotonBase :etiqueta="t('acciones.actualizar')" variante="secundario" @click="cargar" />
    </section>
    <p v-if="demostracion" class="crm-demostracion" role="status">{{ t('crm.empresas.demostracion') }}</p>
    <p v-if="!zonaHoraria" role="alert">{{ t('crm.seguimientos.agenda.zonaHorariaNoDisponible') }}</p>
    <EstadoSolicitud :estado="cargando ? 'cargando' : error ? 'error' : 'exitoso'" :datos="registros" :error="error">
      <template #default>
        <p v-if="!agrupados.length">{{ t('crm.seguimientos.agenda.sinRegistros') }}</p>
        <section v-for="grupo in agrupados" :key="grupo.fecha" class="agenda-comercial__dia"><h2>{{ grupo.etiqueta }}</h2><ol>
          <li v-for="registro in grupo.elementos" :key="registro.id" :class="{ 'agenda-comercial__vencido': seguimientoVencido(registro) }">
            <time :datetime="registro.fechaHoraProgramada">{{ hora(registro.fechaHoraProgramada) }}</time>
            <div><h3>{{ registro.asunto }}</h3><small v-if="registro.cotizacion">{{ t('crm.compromisosCotizacion.folio') }}: {{ registro.cotizacion.folio ?? registro.cotizacion.id }}</small><p>{{ presentarReferencia(registro.empresa) !== '—' ? presentarReferencia(registro.empresa) : presentarReferencia(registro.cliente) }}</p><p>{{ t(`crm.seguimientos.tipos.${registro.tipo}`) }} · {{ t(`crm.seguimientos.prioridades.${registro.prioridad}`) }} · {{ t(`crm.seguimientos.estados.${registro.estado}`) }}</p><p v-if="seguimientoVencido(registro)" role="status">{{ t('crm.seguimientos.vencido') }}</p></div>
            <BotonBase :etiqueta="t('crm.seguimientos.detalle.accion')" variante="secundario" @click="router.push({ name: 'crm-seguimiento-detalle', params: { id: registro.id } })" />
          </li>
        </ol></section>
      </template>
      <template #error><p role="alert">{{ error?.claveMensaje ? t(error.claveMensaje) : t('crm.seguimientos.noDisponible') }}</p></template>
    </EstadoSolicitud>
    <nav v-if="datosPaginacion?.tieneAnterior || datosPaginacion?.tieneSiguiente" :aria-label="t('paginacion.navegacion')"><BotonBase :etiqueta="t('paginacion.anterior')" :deshabilitado="!datosPaginacion.tieneAnterior" @click="pagina -= 1" /><span>{{ datosPaginacion.paginaActual }} / {{ datosPaginacion.ultimaPagina }}</span><BotonBase :etiqueta="t('paginacion.siguiente')" :deshabilitado="!datosPaginacion.tieneSiguiente" @click="pagina += 1" /></nav>
  </main>
</template>

<style scoped>
.agenda-comercial { display: grid; gap: var(--erp-espacio-4); }
.agenda-comercial header, .agenda-comercial__controles, .agenda-comercial__dia li, .agenda-comercial nav { display: flex; align-items: center; gap: var(--erp-espacio-3); flex-wrap: wrap; }
.agenda-comercial header { justify-content: space-between; }
.agenda-comercial h1, .agenda-comercial h2, .agenda-comercial h3, .agenda-comercial p { margin-block: 0; }
.agenda-comercial__controles label { display: grid; gap: var(--erp-espacio-1); }
.agenda-comercial__controles input, .agenda-comercial__controles select { min-height: var(--erp-altura-campo); padding-inline: var(--erp-espacio-2); color: var(--erp-color-texto); background: var(--erp-color-superficie); border: 1px solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); }
.agenda-comercial__dia ol { display: grid; gap: var(--erp-espacio-2); padding: 0; list-style: none; }
.agenda-comercial__dia li { justify-content: space-between; padding: var(--erp-espacio-3); border: 1px solid var(--erp-color-borde); border-radius: var(--erp-radio-md); }
.agenda-comercial__dia li > div { flex: 1; min-width: 12rem; display: grid; gap: var(--erp-espacio-1); }
.agenda-comercial__vencido { border-inline-start: .25rem solid var(--erp-color-advertencia) !important; }
.crm-demostracion { width: fit-content; padding: .25rem .5rem; border-radius: var(--erp-radio-sm); background: var(--erp-color-superficie-secundaria); }
</style>
