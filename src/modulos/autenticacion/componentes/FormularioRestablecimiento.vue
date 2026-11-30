<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAutenticacion } from '@/modulos/autenticacion/composables/useAutenticacion'
import { RestablecimientoContrasenaSchema } from '@/modulos/autenticacion/contratos/autenticacion.contratos'
import { useFormulario } from '@/compartido/composables/useFormulario'
import EntradaTexto from '@/compartido/componentes/formularios/EntradaTexto.vue'
import EntradaContrasena from '@/compartido/componentes/formularios/EntradaContrasena.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import AlertaBase from '@/compartido/componentes/notificaciones/AlertaBase.vue'

const propiedades = defineProps({
  token: { type: String, default: '' },
  correoInicial: { type: String, default: '' },
})
const emitir = defineEmits(['restablecimiento-confirmado'])
const { t } = useI18n({ useScope: 'global' })
const autenticacion = useAutenticacion()
const formulario = useFormulario({
  valoresIniciales: {
    correo: propiedades.correoInicial,
    token: propiedades.token,
    contrasena: '',
    confirmacionContrasena: '',
  },
  esquema: RestablecimientoContrasenaSchema,
  politicaValidacion: 'alEnviar',
})
const ocupado = computed(() => formulario.enviando.value)
const mensajeError = ref('')
let controladorSolicitud = null

function cambiarCampo(nombre, valor) {
  formulario.establecerValor(nombre, valor)
  formulario.limpiarErrores('general')
  formulario.limpiarErrores('servidor')
  mensajeError.value = ''
}

function erroresCampo(nombre) {
  if (!formulario.obtenerErroresCampo(nombre).length) return []
  const valor = formulario.valores.value[nombre]
  if (nombre === 'correo') return [valor ? t('validaciones.correoInvalido') : t('validaciones.requerido')]
  if ((nombre === 'contrasena' || nombre === 'confirmacionContrasena') && !valor) return [t('validaciones.requerido')]
  if (nombre === 'confirmacionContrasena') return [t('autenticacion.contrasenasNoCoinciden')]
  return []
}

function mensajeSeguro(error, senal) {
  if (senal.aborted || error?.api?.cancelado || error?.name === 'AbortError') return ''
  if (error?.tipo === 'configuracion' || error?.api?.tipo === 'configuracion') return t('autenticacion.servicioNoDisponible')
  if (error?.api?.estado === 429) return t(error.api.claveMensaje || 'errores.api.demasiadasSolicitudes')
  return t('autenticacion.errorRestablecimiento')
}

async function enviar() {
  if (ocupado.value) return
  mensajeError.value = ''
  await formulario.enviar(async (datos) => {
    controladorSolicitud = new AbortController()
    const controlador = controladorSolicitud
    try {
      await autenticacion.restablecerContrasena({
        correo: datos.correo,
        token: datos.token,
        contrasena: datos.contrasena,
        confirmacionContrasena: datos.confirmacionContrasena,
      }, { signal: controlador.signal })
      formulario.establecerValores({ correo: '', token: '', contrasena: '', confirmacionContrasena: '' })
      emitir('restablecimiento-confirmado')
      return true
    } catch (error) {
      mensajeError.value = mensajeSeguro(error, controlador.signal)
      return false
    } finally {
      controladorSolicitud = null
    }
  })
}

onBeforeUnmount(() => {
  controladorSolicitud?.abort()
  formulario.establecerValores({ correo: '', token: '', contrasena: '', confirmacionContrasena: '' })
})
</script>

<template>
  <div class="formulario-restablecimiento">
    <AlertaBase
      v-if="mensajeError"
      variante="peligro"
      :titulo="t('autenticacion.errorRestablecimientoTitulo')"
      :mensaje="mensajeError"
      role="alert"
    />
    <form novalidate @submit.prevent="enviar">
      <p class="formulario-restablecimiento__descripcion">{{ t('autenticacion.descripcionRestablecimiento') }}</p>
      <EntradaTexto
        id="restablecimiento-correo"
        :model-value="formulario.valores.value.correo"
        :etiqueta="t('autenticacion.correo')"
        :error="erroresCampo('correo')"
        :deshabilitado="ocupado"
        nombre-campo="correo"
        tipo="correo"
        autocomplete="email"
        inputmode="email"
        autocapitalize="none"
        spellcheck="false"
        obligatorio
        @update:model-value="cambiarCampo('correo', $event)"
      />
      <EntradaContrasena
        id="restablecimiento-contrasena"
        :model-value="formulario.valores.value.contrasena"
        :etiqueta="t('autenticacion.nuevaContrasena')"
        :error="erroresCampo('contrasena')"
        :deshabilitado="ocupado"
        nombre-campo="contrasena"
        autocomplete="new-password"
        :indicador-fortaleza="false"
        :etiqueta-mostrar="t('autenticacion.mostrarContrasena')"
        :etiqueta-ocultar="t('autenticacion.ocultarContrasena')"
        obligatorio
        @update:model-value="cambiarCampo('contrasena', $event)"
      />
      <EntradaContrasena
        id="restablecimiento-confirmacion"
        :model-value="formulario.valores.value.confirmacionContrasena"
        :etiqueta="t('autenticacion.confirmarContrasena')"
        :error="erroresCampo('confirmacionContrasena')"
        :deshabilitado="ocupado"
        nombre-campo="confirmacionContrasena"
        autocomplete="new-password"
        :indicador-fortaleza="false"
        :etiqueta-mostrar="t('autenticacion.mostrarContrasena')"
        :etiqueta-ocultar="t('autenticacion.ocultarContrasena')"
        obligatorio
        @update:model-value="cambiarCampo('confirmacionContrasena', $event)"
      />
      <BotonBase
        tipo="submit"
        icono="autenticacion"
        :etiqueta="t('autenticacion.botonRestablecer')"
        :cargando="ocupado"
        :deshabilitado="ocupado"
        ancho-completo
      />
    </form>
  </div>
</template>

<style scoped>
.formulario-restablecimiento { display: grid; gap: var(--erp-espacio-5); }
form { display: grid; gap: var(--erp-espacio-5); }
.formulario-restablecimiento__descripcion { margin: 0; color: var(--erp-color-texto-secundario); line-height: 1.55; }
</style>
