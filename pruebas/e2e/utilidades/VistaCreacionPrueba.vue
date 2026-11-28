<script setup>
import { onScopeDispose, ref } from 'vue'
import { isNavigationFailure, useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import { configuracion, esquema } from './formularioRegistroPrueba'
import PaginaCreacion from '@/compartido/componentes/crud/PaginaCreacion.vue'
import AlertaBase from '@/compartido/componentes/notificaciones/AlertaBase.vue'
import { useFormularioRecurso } from '@/compartido/composables/useFormularioRecurso'
import { useProteccionFormulario } from '@/compartido/composables/useProteccionFormulario'
import { useNotificaciones } from '@/compartido/composables/useNotificaciones'
import { crearValoresInicialesFormulario } from '@/compartido/contratos/formulario-dinamico.contratos'
import { esIdentificadorRecurso } from '@/compartido/contratos/recursos.contratos'
import { crearServicioRecurso } from '@/servicios/recursos'
import { clienteApi } from '@/servicios/api/cliente'
import { crearErrorApiSimulado, crearSolicitudSimulada } from '../../utilidades/solicitudSimulada'
import { guardarRegistroPrueba } from './estadoRecursoPrueba'

const ruta = useRoute()
const router = useRouter()
const { t } = useI18n()
const notificaciones = useNotificaciones()
const recurso = useFormularioRecurso(crearServicioRecurso({
  recurso: 'registros', operaciones: ['crear'], esquemaRegistro: z.object({ id: z.number().int().nonnegative() }),
}), {
  valoresIniciales: crearValoresInicialesFormulario(configuracion),
  esquema,
  construirPayload: ({ datos }) => ({ nombre: datos.contacto.nombre, cantidad: datos.cantidad }),
})
recurso.iniciarCreacion()
const { formulario, guardando, incertidumbre } = recurso
const proteccion = useProteccionFormulario(formulario)
const resultado = ref(null)
const errorGuardado = ref(null)
const avisoPosterior = ref('')
const solicitudes = ref(0)
const payload = ref('')
const simulacion = crearSolicitudSimulada()
onScopeDispose(simulacion.restaurar)

const respuestas = {
  duplicado: { estado: 422, cuerpo: { errors: { 'contacto.nombre': ['El nombre ya existe.'] } } },
  conflicto: { estado: 409, cuerpo: { message: 'Traza interna de prueba' } },
  contrato: { estado: 201, cuerpo: { id: null } },
  vacia: { estado: 204 },
  normal: { estado: 200, cuerpo: { id: 7 } },
  tiempo: crearErrorApiSimulado('tiempo'),
  red: crearErrorApiSimulado('red'),
  cancelada: crearErrorApiSimulado('cancelacion'),
}

clienteApi.defaults.adapter = async (config) => {
  solicitudes.value += 1
  payload.value = config.data
  const respuesta = ruta.query.respuesta
  simulacion.responder(Object.hasOwn(respuestas, respuesta) ? respuestas[respuesta] : { estado: 201, cuerpo: { id: 0 } })
  const [procesada] = await Promise.allSettled([
    simulacion.adaptador(config),
    new Promise((resolver) => setTimeout(resolver, 350)),
  ])
  if (procesada.status === 'rejected') throw procesada.reason
  if (config.method?.toLowerCase() === 'post') {
    const datos = JSON.parse(config.data)
    guardarRegistroPrueba(0, {
      nombre: datos.nombre,
      cantidad: datos.cantidad,
      activo: false,
      importe: '9007199254740993.23',
      fecha: '2024-02-29',
    })
  }
  return procesada.value
}

async function navegar(destino) {
  try {
    const resuelta = router.resolve(destino)
    if (resuelta.matched.length && !isNavigationFailure(await router.push(destino))) return
  } catch {
    // La escritura ya se confirmó. El resultado permanece disponible en esta página.
  }
  avisoPosterior.value = 'formulario.navegacionTrasCreacionFallida'
}

async function despuesDeGuardar(respuesta) {
  if (ruta.query.notificar === 'si') notificaciones.notificarExito({ mensaje: t('mensajes.registroCreado') })
  // Los cambios hechos después de enviar el POST permanecen como un borrador pendiente.
  if (formulario.modificado.value) return

  switch (ruta.params.despues ?? ruta.query.despues) {
    case 'listado':
      return navegar({ name: ruta.name === 'crear-registro' ? 'registros' : 'listado' })
    case 'detalle': {
      const id = respuesta.datos?.id
      if (!esIdentificadorRecurso(id)) {
        avisoPosterior.value = 'formulario.detalleCreacionSinIdentificador'
        return
      }
      return navegar({
        name: ruta.query.bloquear === 'si' ? 'detalle-bloqueado'
          : ruta.name === 'crear-registro' ? 'detalle-registro' : 'detalle',
        params: { id },
      })
    }
    case 'nuevo':
      recurso.iniciarCreacion()
      resultado.value = null
      return
  }
}

async function guardar() {
  if (guardando.value || resultado.value) return
  errorGuardado.value = null
  avisoPosterior.value = ''
  const respuesta = await recurso.guardar()
  if (!respuesta) {
    errorGuardado.value = recurso.error.value
    return
  }
  resultado.value = respuesta
  await despuesDeGuardar(respuesta)
}

function restablecer() {
  formulario.restablecer()
  errorGuardado.value = null
}
</script>

<template>
  <PaginaCreacion
    clave-titulo="acciones.crear" clave-descripcion="formulario.camposObligatorios" icono="editar"
    :configuracion="configuracion" :formulario="formulario" :proteccion="proteccion"
    :error-guardado="errorGuardado" :guardado-confirmado="Boolean(resultado)" :incertidumbre="incertidumbre"
    @guardar="guardar" @restablecer="restablecer" @salir="router.push({ name: 'listado' })"
  >
    <AlertaBase v-if="avisoPosterior" variante="advertencia" :mensaje="t(avisoPosterior)" />
    <button v-if="ruta.query.editarDurante === 'si'" type="button"
      @click="formulario.establecerValor('contacto.nombre', 'Cambio posterior')">Cambiar desde otra sección</button>
    <output data-testid="solicitudes">{{ solicitudes }}</output>
    <output data-testid="payload">{{ payload }}</output>
    <output v-if="resultado" data-testid="resultado">{{ resultado.estado }}</output>
    <output data-testid="tocados">{{ formulario.camposTocados.value.length }}</output>
  </PaginaCreacion>
</template>
