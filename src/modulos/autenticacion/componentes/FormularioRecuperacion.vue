<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAutenticacion } from '@/modulos/autenticacion/composables/useAutenticacion'
import { SolicitudRecuperacionContrasenaSchema } from '@/modulos/autenticacion/contratos/autenticacion.contratos'
import { useFormulario } from '@/compartido/composables/useFormulario'
import EntradaTexto from '@/compartido/componentes/formularios/EntradaTexto.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import AlertaBase from '@/compartido/componentes/notificaciones/AlertaBase.vue'

const { t } = useI18n({ useScope: 'global' })
const autenticacion = useAutenticacion()
const formulario = useFormulario({
  valoresIniciales: { correo: '' },
  esquema: SolicitudRecuperacionContrasenaSchema,
  politicaValidacion: 'alEnviar',
})
const ocupado = computed(() => formulario.enviando.value)

let controladorSolicitud = null
const aceptada = defineModel('aceptada', { type: Boolean, default: false })

function cambiarCorreo(valor) {
  formulario.establecerValor('correo', valor)
  formulario.limpiarErrores('general')
  mensajeErrorLocal.value = ''
}

const mensajeErrorLocal = ref('')

function erroresCorreo() {
  if (!formulario.obtenerErroresCampo('correo').length) return []
  return [formulario.valores.value.correo ? t('validaciones.correoInvalido') : t('validaciones.requerido')]
}

async function enviar() {
  if (ocupado.value || aceptada.value) return
  mensajeErrorLocal.value = ''
  await formulario.enviar(async ({ correo }) => {
    controladorSolicitud = new AbortController()
    const controlador = controladorSolicitud
    try {
      await autenticacion.solicitarRecuperacionContrasena({ correo }, { signal: controlador.signal })
      aceptada.value = true
      formulario.establecerValor('correo', '')
      return true
    } catch (error) {
      if (!controlador.signal.aborted && !error?.api?.cancelado && error?.name !== 'AbortError') {
        if (error?.tipo === 'configuracion' || error?.api?.tipo === 'configuracion') {
          mensajeErrorLocal.value = t('autenticacion.servicioNoDisponible')
        } else if (error?.api?.estado === 429) {
          mensajeErrorLocal.value = t(error.api.claveMensaje || 'errores.api.demasiadasSolicitudes')
        } else {
          mensajeErrorLocal.value = t('autenticacion.errorRecuperacion')
        }
      }
      return false
    } finally {
      controladorSolicitud = null
    }
  })
}

onBeforeUnmount(() => {
  controladorSolicitud?.abort()
  formulario.establecerValor('correo', '')
})
</script>

<template>
  <div class="formulario-recuperacion">
    <AlertaBase
      v-if="aceptada"
      variante="exito"
      :titulo="t('autenticacion.solicitudAceptada')"
      :mensaje="t('autenticacion.recuperacionAceptada')"
      role="status"
    />
    <AlertaBase
      v-else-if="mensajeErrorLocal"
      variante="peligro"
      :titulo="t('autenticacion.errorTitulo')"
      :mensaje="mensajeErrorLocal"
      role="alert"
    />
    <form v-if="!aceptada" novalidate @submit.prevent="enviar">
      <p class="formulario-recuperacion__descripcion">{{ t('autenticacion.descripcionRecuperacion') }}</p>
      <EntradaTexto
        id="recuperacion-correo"
        :model-value="formulario.valores.value.correo"
        :etiqueta="t('autenticacion.correo')"
        :error="erroresCorreo()"
        :deshabilitado="ocupado"
        nombre-campo="correo"
        tipo="correo"
        autocomplete="email"
        inputmode="email"
        autocapitalize="none"
        spellcheck="false"
        obligatorio
        @update:model-value="cambiarCorreo"
      />
      <BotonBase
        tipo="submit"
        icono="autenticacion"
        :etiqueta="t('autenticacion.enviarInstrucciones')"
        :cargando="ocupado"
        :deshabilitado="ocupado"
        ancho-completo
      />
    </form>
  </div>
</template>

<style scoped>
.formulario-recuperacion { display: grid; gap: var(--erp-espacio-5); }
form { display: grid; gap: var(--erp-espacio-5); }
.formulario-recuperacion__descripcion { margin: 0; color: var(--erp-color-texto-secundario); line-height: 1.55; }
</style>
