<script setup>
import { computed, onScopeDispose, ref, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import FormularioDinamico from '@/compartido/componentes/formularios/FormularioDinamico.vue'
import DialogoFormulario from '@/compartido/componentes/interacciones/DialogoFormulario.vue'
import ConfirmacionBase from '@/compartido/componentes/interacciones/ConfirmacionBase.vue'
import SelectorIdioma from '@/compartido/componentes/navegacion/SelectorIdioma.vue'
import { useAlmacenPreferencias } from '@/almacenes/preferencias.almacen'
import { aplicarTema, resolverTema } from '@/compartido/utilidades/temas'
import { aplicarDensidad } from '@/compartido/utilidades/densidades'
import { crearValoresInicialesFormulario } from '@/compartido/contratos/formulario-dinamico.contratos'
import { useFormularioRecurso } from '@/compartido/composables/useFormularioRecurso'
import { clienteApi } from '@/servicios/api/cliente'
import { obtenerClaveMensajeErrorApi } from '@/servicios/api/errores'
import { crearServicioRecurso } from '@/servicios/recursos'
import { crearSolicitudSimulada } from '../../utilidades/solicitudSimulada'
import { configuracion } from './configuracionFormularioPrueba'

const { t } = useI18n()
const preferencias = useAlmacenPreferencias()
watchEffect(() => aplicarTema(resolverTema(preferencias.tema)))
watchEffect(() => aplicarDensidad(preferencias.densidad))

const iniciales = crearValoresInicialesFormulario(configuracion)
const registro = crearValoresInicialesFormulario(configuracion, { contactos: [{ nombre: 'Registro existente' }] })
const simulacion = crearSolicitudSimulada()
onScopeDispose(simulacion.restaurar)
const ultimaSolicitud = ref('')
clienteApi.defaults.adapter = async (config) => {
  const consulta = config.method === 'get'
  const nombre = consulta ? '' : JSON.parse(config.data).contactos[0].nombre
  const errores = { 'contactos.0.nombre': ['El nombre ya existe.', 'Usa una referencia distinta.'] }
  simulacion.responder(consulta ? { cuerpo: registro }
    : nombre === 'Duplicado' ? { estado: 422, cuerpo: { errors: errores } }
      : nombre === 'Conflicto' ? { estado: 409, cuerpo: { message: 'Traza interna de prueba' } }
        : { estado: 204 })
  const respuesta = simulacion.adaptador(config)
  ultimaSolicitud.value = config.method.toUpperCase()
  return Promise.allSettled([respuesta, new Promise((resolver) => setTimeout(resolver, 180))]).then(([resultado]) => {
    if (resultado.status === 'rejected') throw resultado.reason
    return resultado.value
  })
}

const recurso = useFormularioRecurso(crearServicioRecurso({ recurso: 'registros', operaciones: ['consultar', 'crear', 'actualizar'] }), {
  valoresIniciales: iniciales,
  esquema: z.looseObject({ contactos: z.array(z.looseObject({ nombre: z.string().min(1, 'Introduce un nombre.') })) })
    .refine(({ contactos }) => contactos[0]?.nombre !== 'General', { message: 'Revisa los datos generales.' }),
  construirPayload: ({ datos }) => datos,
})
const { formulario, modo, cargando, guardando, error } = recurso
const acciones = { guardar: true, cancelar: true, restablecer: true }
const confirmarDescarte = ref(false)
const dialogo = ref(false)
const confirmado = ref(false)
const guardados = ref(0)
const errorPublico = computed(() => error.value ? { '': [t(obtenerClaveMensajeErrorApi(error.value))] } : {})

function abrir(nuevoModo, enDialogo = false) {
  confirmado.value = false
  dialogo.value = enDialogo
  if (nuevoModo === 'crear') return recurso.iniciarCreacion()
  return nuevoModo === 'editar' ? recurso.iniciarEdicion(0) : recurso.iniciarConsulta(0)
}

async function guardar() {
  if (guardando.value) return
  confirmado.value = false
  const enviadas = simulacion.solicitudes.length
  const resultado = await recurso.guardar()
  guardados.value += simulacion.solicitudes.length - enviadas
  confirmado.value = Boolean(resultado)
}

function restablecer() {
  confirmado.value = false
  formulario.restablecer()
}
function cancelar() {
  if (formulario.modificado.value) confirmarDescarte.value = true
  else restablecer()
}
function descartar() {
  restablecer()
  confirmarDescarte.value = false
}
</script>

<template>
  <main class="fixture-formulario">
    <nav>
      <button type="button" @click="abrir('crear')">{{ t('acciones.crear') }}</button>
      <button type="button" @click="abrir('editar')">{{ t('acciones.editar') }}</button>
      <button type="button" @click="abrir('consultar')">{{ t('acciones.consultar') }}</button>
      <button type="button" @click="abrir('editar', true)">Edición en diálogo</button>
      <button type="button" @click="preferencias.cambiarTema('oscuro')">{{ t('preferencias.oscuro') }}</button>
      <button type="button" @click="preferencias.cambiarDensidad('amplia')">{{ t('preferencias.amplia') }}</button>
      <SelectorIdioma />
    </nav>

    <FormularioDinamico
      v-if="!dialogo"
      :configuracion="configuracion" :formulario="formulario" :modo="modo" :cargando="cargando"
      :guardando="guardando" :guardado-confirmado="confirmado" :acciones="acciones" :errores="errorPublico"
      @guardar="guardar" @cancelar="cancelar" @restablecer="restablecer"
    >
      <template #campo-referencia="{ id, valor, readonly, disabled, invalid, describedBy }">
        <input :id="id" :value="valor ?? ''" :readonly="readonly" :disabled="disabled"
          :aria-invalid="invalid || undefined" :aria-describedby="describedBy">
      </template>
    </FormularioDinamico>

    <DialogoFormulario
      v-model="dialogo" titulo="Edición en diálogo" omitir-validacion-nativa :modo="modo" :guardando="guardando"
      :modificado="formulario.modificado.value" @guardar="guardar" @descartar="restablecer"
    >
      <FormularioDinamico
        :configuracion="configuracion" :formulario="formulario" :modo="modo" :cargando="cargando"
        :guardando="guardando" :guardado-confirmado="confirmado" :errores="errorPublico" como-contenido
      >
        <template #campo-referencia="{ id, valor }"><input :id="id" :value="valor ?? ''" readonly></template>
      </FormularioDinamico>
    </DialogoFormulario>

    <ConfirmacionBase v-model="confirmarDescarte" :titulo="t('interacciones.descartarCambios')"
      :etiqueta-confirmar="t('interacciones.descartar')" @confirmar="descartar" />
    <output data-testid="guardados">{{ guardados }}</output>
    <output data-testid="valores">{{ JSON.stringify(formulario.valores.value) }}</output>
    <output data-testid="solicitud">{{ ultimaSolicitud }}</output>
  </main>
</template>

<style scoped>
.fixture-formulario { display: grid; gap: var(--erp-separacion-elementos); padding: var(--erp-padding-contenedor); }
.fixture-formulario nav { display: flex; flex-wrap: wrap; align-items: center; gap: var(--erp-separacion-elementos); }
.fixture-formulario output { overflow-wrap: anywhere; }
</style>
