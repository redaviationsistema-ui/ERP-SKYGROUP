<script setup>
import { onScopeDispose, ref, watch } from 'vue'
import { isNavigationFailure, RouterLink, useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import PaginaEdicion from '@/compartido/componentes/crud/PaginaEdicion.vue'
import AlertaBase from '@/compartido/componentes/notificaciones/AlertaBase.vue'
import { useFormularioRecurso } from '@/compartido/composables/useFormularioRecurso'
import { useProteccionFormulario } from '@/compartido/composables/useProteccionFormulario'
import { useNotificaciones } from '@/compartido/composables/useNotificaciones'
import { crearValoresInicialesFormulario } from '@/compartido/contratos/formulario-dinamico.contratos'
import { esIdentificadorRecurso } from '@/compartido/contratos/recursos.contratos'
import { crearServicioRecurso } from '@/servicios/recursos'
import { clienteApi } from '@/servicios/api/cliente'
import { crearErrorApiSimulado, crearSolicitudSimulada } from '../../utilidades/solicitudSimulada'
import { configuracion, esquema } from './formularioRegistroPrueba'
import { obtenerRegistroPrueba, guardarRegistroPrueba } from './estadoRecursoPrueba'

const ruta = useRoute()
const router = useRouter()
const { t } = useI18n()
const notificaciones = useNotificaciones()
const metodoEdicion = ruta.query.metodo === 'patch' ? 'patch' : 'put'
const acciones = { guardar: { requiereCambios: true }, cancelar: true, restablecer: true }

const camposPayload = {
  'contacto.nombre': ['nombre', (datos) => datos.contacto.nombre],
  cantidad: ['cantidad', (datos) => datos.cantidad],
  activo: ['activo', (datos) => datos.activo],
  importe: ['importe', (datos) => datos.importe],
}
const esquemaRegistro = z.object({
  id: z.custom(esIdentificadorRecurso),
  nombre: z.string(),
  cantidad: z.number(),
  activo: z.boolean(),
  importe: z.string().nullable(),
  fecha: z.string().nullable(),
})
const recurso = useFormularioRecurso(crearServicioRecurso({
  recurso: 'registros',
  operaciones: ['consultar', metodoEdicion === 'patch' ? 'actualizarParcial' : 'actualizar'],
  esquemaRegistro,
}), {
  metodoEdicion,
  valoresIniciales: crearValoresInicialesFormulario(configuracion),
  esquema,
  adaptarRegistro: ({ nombre, cantidad, activo, importe, fecha }) => ({ contacto: { nombre }, cantidad, activo, importe, fecha }),
  construirPayload({ datos, cambios }) {
    const editados = new Set(cambios.filter(({ tipo }) => tipo !== 'eliminado').map(({ ruta }) => ruta))
    return Object.fromEntries(Object.entries(camposPayload)
      .filter(([ruta]) => metodoEdicion === 'put' || editados.has(ruta))
      .map(([, [clave, obtener]]) => [clave, obtener(datos)]))
  },
})
const { formulario } = recurso
const proteccion = useProteccionFormulario(formulario, { identificarBorrador: (destino) => destino.params.id })
const errorCarga = ref(null)
const resultado = ref(null)
const avisoNavegacion = ref(false)
const consultas = ref([])
const escrituras = ref([])
const consultasObsoletas = ref(0)
const simulacion = crearSolicitudSimulada()
onScopeDispose(simulacion.restaurar)

const respuestasConsulta = {
  prohibido: { estado: 403 },
  ausente: { estado: 404 },
  sinRegistro: { estado: 204 },
  contrato: { cuerpo: { id: null } },
  red: crearErrorApiSimulado('red'),
  tiempo: crearErrorApiSimulado('tiempo'),
}
const respuestasEscritura = {
  duplicado: { estado: 422, cuerpo: { errors: { 'contacto.nombre': ['El nombre ya existe.'] } } },
  conflicto: { estado: 409 },
  contrato: { cuerpo: { id: null } },
  sinContenido: { estado: 204 },
  tiempo: crearErrorApiSimulado('tiempo'),
  cancelada: crearErrorApiSimulado('cancelacion'),
}

clienteApi.defaults.adapter = async (config) => {
  const id = decodeURIComponent(config.url.split('/').at(-1))
  const consulta = config.method === 'get'
  const almacenado = obtenerRegistroPrueba(id)
  const registro = almacenado ?? {
    id, nombre: `Registro ${id}`, cantidad: 0, activo: false,
    importe: '9007199254740993.23', fecha: id === 'vacio' ? null : '2024-02-29', interno: 'Solo servidor',
  }
  let respuesta
  if (consulta) {
    consultas.value = [...consultas.value, id]
    const fallo = ruta.query.consulta
    respuesta = Object.hasOwn(respuestasConsulta, fallo) && consultas.value.length === 1
      ? respuestasConsulta[fallo] : { cuerpo: registro }
  } else {
    const datos = JSON.parse(config.data)
    escrituras.value = [...escrituras.value, { metodo: config.method.toUpperCase(), id, datos }]
    if (!Object.hasOwn(respuestasEscritura, ruta.query.escritura)
      || ruta.query.escritura === 'sinContenido') {
      const normalizados = {
        nombre: datos.nombre ?? registro.nombre,
        cantidad: Object.hasOwn(datos, 'cantidad') ? datos.cantidad : registro.cantidad,
        activo: Object.hasOwn(datos, 'activo') ? datos.activo : registro.activo,
        importe: Object.hasOwn(datos, 'importe') ? datos.importe : registro.importe,
      }
      guardarRegistroPrueba(id, normalizados)
    }
    const fallo = ruta.query.escritura
    respuesta = Object.hasOwn(respuestasEscritura, fallo) ? respuestasEscritura[fallo] : { cuerpo: { ...registro, ...datos } }
  }
  simulacion.responder(respuesta)
  const diferida = consulta ? id === 'lento' || ruta.query.cargaLenta === 'si' : ruta.query.editarDurante === 'si'
  const espera = diferida ? 1250 : 340
  const [procesada] = await Promise.allSettled([
    simulacion.adaptador(config),
    new Promise((resolver) => setTimeout(resolver, espera)),
  ])
  if (consulta && config.signal.aborted) consultasObsoletas.value += 1
  if (procesada.status === 'rejected') throw procesada.reason
  return procesada.value
}

function cargar(id = ruta.params.id) {
  resultado.value = null
  avisoNavegacion.value = false
  if (!esIdentificadorRecurso(id)) {
    recurso.restablecer()
    errorCarga.value = { estado: 400, claveMensaje: 'errores.api.solicitudIncorrecta' }
    return
  }
  errorCarga.value = null
  return recurso.iniciarEdicion(id)
}

watch(() => ruta.params.id, (id) => {
  if (['editar', 'editar-registro'].includes(ruta.name)) cargar(id)
}, { immediate: true })

async function guardar() {
  if (!recurso.listo.value || !formulario.modificado.value || recurso.guardando.value) return
  resultado.value = null
  avisoNavegacion.value = false
  const respuesta = await recurso.guardar()
  if (!respuesta) return

  resultado.value = respuesta
  if (ruta.query.notificar === 'si') notificaciones.notificarExito({ mensaje: t('mensajes.registroActualizado') })
  if (formulario.modificado.value) return

  const destino = ruta.query.despues === 'listado'
    ? { name: ruta.name === 'editar-registro' ? 'registros' : 'listado' }
    : ruta.query.despues === 'detalle' ? {
      name: ruta.query.bloquear === 'si' ? 'detalle-bloqueado'
        : ruta.name === 'editar-registro' ? 'detalle-registro' : 'detalle',
      params: { id: recurso.identificador.value },
    } : null
  if (!destino) return
  try {
    const resuelta = router.resolve(destino)
    if (resuelta.matched.length && !isNavigationFailure(await router.push(destino))) return
  } catch {
    // La escritura confirmada se conserva aunque el destino no se pueda abrir.
  }
  avisoNavegacion.value = true
}

function restablecer() {
  formulario.restablecer()
  recurso.limpiarErrorGuardado()
}
</script>

<template>
  <PaginaEdicion
    clave-titulo="acciones.editar" clave-descripcion="formulario.camposObligatorios" icono="editar"
    :referencia="errorCarga ? undefined : ruta.params.id" :configuracion="configuracion" :recurso="recurso"
    :proteccion="proteccion" :acciones="acciones" :error-carga="errorCarga" :guardado-confirmado="Boolean(resultado)"
    :permitir-reintentar-carga="!errorCarga" permitir-recargar-conflicto
    @guardar="guardar" @restablecer="restablecer"
    @salir="router.push({ name: ruta.name === 'editar-registro' ? 'registros' : 'listado' })"
    @reintentar-carga="cargar()"
  >
    <template #navegacion>
      <RouterLink :to="{ name: 'editar', params: { id: 'ABC-01' }, query: ruta.query }">Editar ABC-01</RouterLink>
      <RouterLink :to="{ name: 'editar', params: { id: 'vacio' }, query: ruta.query }">Editar sin fecha</RouterLink>
    </template>
    <AlertaBase v-if="avisoNavegacion" variante="advertencia" :mensaje="t('formulario.navegacionTrasEdicionFallida')" />
    <button v-if="ruta.query.editarDurante === 'si'" type="button"
      @click="formulario.establecerValor('contacto.nombre', 'Cambio posterior')">Cambiar desde otra sección</button>
    <button v-if="ruta.query.cancelarConsulta === 'si' && recurso.cargando.value" type="button"
      @click="recurso.cancelar()">Cancelar consulta</button>
    <output data-testid="consultas">{{ consultas.join(',') }}</output>
    <output data-testid="obsoletas">{{ consultasObsoletas }}</output>
    <output data-testid="escrituras">{{ JSON.stringify(escrituras) }}</output>
    <output data-testid="cambios">{{ formulario.camposModificados.value.join(',') }}</output>
    <output v-if="resultado" data-testid="resultado">{{ resultado.estado }}</output>
  </PaginaEdicion>
</template>

<style scoped>
output { overflow-wrap: anywhere; }
</style>
