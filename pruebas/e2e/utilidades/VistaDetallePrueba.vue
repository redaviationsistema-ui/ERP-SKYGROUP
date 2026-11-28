<script setup>
import { onScopeDispose, ref, watch } from 'vue'
import { AxiosError, CanceledError } from 'axios'
import { RouterLink, useRoute } from 'vue-router'
import { z } from 'zod'
import PaginaDetalle from '@/compartido/componentes/crud/PaginaDetalle.vue'
import { useRegistro } from '@/compartido/composables/useRegistro'
import { esIdentificadorRecurso } from '@/compartido/contratos/recursos.contratos'
import { crearServicioRecurso } from '@/servicios/recursos'
import { clienteApi } from '@/servicios/api/cliente'
import { configuracionDetalle } from './configuracionDetallePrueba'
import { obtenerRegistroPrueba } from './estadoRecursoPrueba'

const ruta = useRoute()
const esquema = z.object({
  id: z.custom(esIdentificadorRecurso),
  nombre: z.string(),
  cantidad: z.number(),
  activo: z.boolean(),
  importe: z.string().nullable(),
  fecha: z.string().nullable(),
  interno: z.string(),
})
const consulta = useRegistro(crearServicioRecurso({
  recurso: 'registros',
  operaciones: ['consultar'],
  esquemaRegistro: esquema,
}))
const errorCarga = ref(null)
const consultas = ref([])
const obsoletas = ref(0)
const adaptadorOriginal = clienteApi.defaults.adapter
onScopeDispose(() => { clienteApi.defaults.adapter = adaptadorOriginal })

const fallos = ['prohibido', 'ausente', 'contrato', 'red', 'tiempo']

clienteApi.defaults.adapter = async (config) => {
  const id = decodeURIComponent(config.url.split('/').at(-1))
  consultas.value = [...consultas.value, id]
  const fallo = ruta.query.consulta
  await new Promise((resolver) => setTimeout(resolver, id === 'lento' ? 1250 : 340))
  if (config.signal.aborted) obsoletas.value += 1
  if (config.signal.aborted) throw new CanceledError(null, config)
  if (fallos.includes(fallo) && consultas.value.length === 1) {
    if (fallo === 'red') throw new AxiosError('Network Error', 'ERR_NETWORK', config)
    if (fallo === 'tiempo') throw new AxiosError('timeout', 'ECONNABORTED', config)
    const estados = { prohibido: 403, ausente: 404, contrato: 200 }
    const estado = estados[fallo]
    if (fallo === 'contrato') {
      return { data: { id: null }, status: 200, statusText: 'OK', headers: {}, config, request: {} }
    }
    const respuesta = { data: {}, status: estado, statusText: '', headers: {}, config, request: {} }
    throw new AxiosError(`Request failed`, 'ERR_BAD_RESPONSE', config, {}, respuesta)
  }
  const almacenado = obtenerRegistroPrueba(id)
  return {
    data: almacenado ?? {
      id,
      nombre: `Registro ${id}`,
      cantidad: 0,
      activo: false,
      importe: '9007199254740993.23',
      fecha: id === 'vacio' ? null : '2024-02-29',
      interno: 'Dato confidencial',
    },
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
    request: {},
  }
}

function cargar(id = ruta.params.id) {
  errorCarga.value = null
  if (!esIdentificadorRecurso(id)) {
    consulta.restablecer()
    errorCarga.value = { estado: 400, claveMensaje: 'errores.api.solicitudIncorrecta' }
    return
  }
  return consulta.consultar(id)
}

watch(() => ruta.params.id, (id) => {
  if (['detalle-prueba', 'detalle-registro'].includes(ruta.name)) {
    consulta.restablecer()
    cargar(id)
  }
}, { immediate: true })

function cancelarConsulta() { consulta.cancelar() }
</script>

<template>
  <PaginaDetalle
    clave-titulo="acciones.consultar" clave-descripcion="formulario.descripcion" icono="consultar"
    :referencia="errorCarga ? undefined : ruta.params.id"
    :consulta="consulta" :configuracion="configuracionDetalle"
    :mostrar-editar="true"
    :editar="{ name: ['editar-registro', 'detalle-registro'].includes(ruta.name) ? 'editar-registro' : 'editar', params: { id: ruta.params.id } }"
    :regresar="{ name: ruta.name === 'detalle-registro' ? 'registros' : 'listado' }" :error-carga="errorCarga"
    @reintentar-carga="cargar()"
  >
    <template #navegacion>
      <RouterLink :to="{ name: ruta.name === 'detalle-registro' ? 'detalle-registro' : 'detalle-prueba', params: { id: 'ABC-01' } }">Ver ABC-01</RouterLink>
      <RouterLink :to="{ name: ruta.name === 'detalle-registro' ? 'detalle-registro' : 'detalle-prueba', params: { id: 'vacio' } }">Ver sin fecha</RouterLink>
    </template>
    <button v-if="ruta.query.cancelarConsulta === 'si' && consulta.cargando.value" type="button"
      @click="cancelarConsulta">Cancelar consulta</button>
    <template #resumen>
      <span v-if="consulta.registro.value">Resumen del registro</span>
    </template>
    <output data-testid="consultas">{{ consultas.join(',') }}</output>
    <output data-testid="obsoletas">{{ obsoletas }}</output>
  </PaginaDetalle>
</template>
