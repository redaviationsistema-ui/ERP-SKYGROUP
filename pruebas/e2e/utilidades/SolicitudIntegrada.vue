<script setup>
import { ref, onScopeDispose } from 'vue'
import { useI18n } from 'vue-i18n'
import { BotonBase, BarraAcciones } from '@/compartido/componentes/botones'
import { EstadoSolicitud, ProgresoBase } from '@/compartido/componentes/estados'
import { useSolicitud } from '@/compartido/composables/useSolicitud'
import { useNotificaciones } from '@/compartido/composables/useNotificaciones'
import { clienteApi } from '@/servicios/api/cliente'
import { crearRespuestaApiSimulada, crearSolicitudSimulada } from '../../utilidades/solicitudSimulada'

const { t } = useI18n()
const simulacion = crearSolicitudSimulada()
const { notificarExito } = useNotificaciones()
const cantidad = ref(0)
let responder

const { ejecutar, cancelar, estado, datos, error } = useSolicitud(async (respuesta, { signal }) => {
  await new Promise((resolver) => { responder = resolver })
  if (!signal.aborted) simulacion.responder(respuesta)
  return (await clienteApi.get('/pruebas/consulta', { signal })).data
})

function cancelarConsulta() {
  cancelar()
  completarConsulta()
}

onScopeDispose(() => {
  cancelarConsulta()
  simulacion.restaurar()
})

function completarConsulta() {
  responder?.()
  responder = undefined
}

async function consultar(tipo) {
  const respuestas = {
    correcta: crearRespuestaApiSimulada({ cuerpo: { data: ['Resultado de prueba'] } }),
    vacia: crearRespuestaApiSimulada({ cuerpo: { data: [] } }),
    error: crearRespuestaApiSimulada({ estado: 503 }),
    validacion: crearRespuestaApiSimulada({ estado: 422, cuerpo: { errors: { filtro: ['Filtro inválido.'] } } }),
  }
  const resultado = await ejecutar(respuestas[tipo])
  cantidad.value = simulacion.solicitudes.length
  if (resultado?.data.length) notificarExito({ mensaje: t('mensajes.guardadoCorrectamente'), persistente: true })
}
</script>

<template>
  <BarraAcciones alineacion="inicio">
    <BotonBase etiqueta="Consultar" :deshabilitado="estado === 'cargando'" @click="consultar('correcta')" />
    <BotonBase etiqueta="Consultar vacío" :deshabilitado="estado === 'cargando'" @click="consultar('vacia')" />
    <BotonBase etiqueta="Consultar con error" :deshabilitado="estado === 'cargando'" @click="consultar('error')" />
    <BotonBase etiqueta="Consultar con validación" :deshabilitado="estado === 'cargando'" @click="consultar('validacion')" />
    <BotonBase etiqueta="Completar consulta" :deshabilitado="estado !== 'cargando'" @click="completarConsulta" />
    <BotonBase etiqueta="Cancelar consulta" :deshabilitado="estado !== 'cargando'" @click="cancelarConsulta" />
  </BarraAcciones>
  <span data-testid="consultas">{{ cantidad }}</span>
  <ProgresoBase v-if="estado === 'cargando'" mensaje="Progreso de consulta" indeterminado />
  <EstadoSolicitud
    :estado="estado"
    :datos="datos"
    :error="error"
    variante-carga="esqueleto"
    conservar-datos
    permitir-reintentar
    @reintentar="consultar('correcta')"
  >
    <template #default="{ datos: resultado }"><p>{{ resultado.data[0] }}</p></template>
    <template #cancelado><p>Consulta cancelada</p></template>
  </EstadoSolicitud>
</template>
