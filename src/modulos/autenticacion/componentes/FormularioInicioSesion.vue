<script setup>
import { computed, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import { useAutenticacion } from '@/modulos/autenticacion/composables/useAutenticacion'
import { CredencialesInicioSesionSchema } from '@/modulos/autenticacion/contratos/autenticacion.contratos'
import { useFormulario } from '@/compartido/composables/useFormulario'
import EntradaTexto from '@/compartido/componentes/formularios/EntradaTexto.vue'
import EntradaContrasena from '@/compartido/componentes/formularios/EntradaContrasena.vue'
import BotonBase from '@/compartido/componentes/botones/BotonBase.vue'
import AlertaBase from '@/compartido/componentes/notificaciones/AlertaBase.vue'

const { t } = useI18n({ useScope: 'global' })
const emitir = defineEmits(['autenticacion-confirmada'])
const autenticacion = useAutenticacion()
const formulario = useFormulario({
  valoresIniciales: { correo: '', contrasena: '' },
  esquema: CredencialesInicioSesionSchema,
  politicaValidacion: 'alEnviar',
})
const cargando = computed(() => autenticacion.estaAutenticando.value || formulario.enviando.value)
const mensajeError = computed(() => {
  const error = autenticacion.error.value
  if (!error || error.cancelado) return ''
  if (error.tipo === 'configuracion') return t('autenticacion.servicioNoDisponible')
  if ([401, 403, 419].includes(error.estado) || ['credencialesInvalidas', 'noAutenticado', 'sesionExpirada'].includes(error.tipo)) {
    return t('autenticacion.errorAcceso')
  }
  return t(error.claveMensaje || 'errores.api.inesperado')
})
const estadoAcceso = computed(() => {
  const mensajes = {
    noInicializada: 'estadoNoConfirmado',
    verificando: 'verificandoSesion',
    noAutenticada: 'sinSesionActiva',
    autenticando: 'autenticando',
    autenticada: 'sesionConfirmada',
    cerrando: 'cerrandoSesion',
    noVerificable: 'sesionNoVerificable',
  }
  return t(`autenticacion.${mensajes[autenticacion.estado.value] || 'estadoNoConfirmado'}`)
})
const demostracionDisponible = import.meta.env.DEV === true
  && import.meta.env.PROD === false
  && import.meta.env.MODE === 'development'
  && import.meta.env.VITE_MODO_DEMOSTRACION === 'true'

function erroresCampo(nombre) {
  const errores = formulario.obtenerErroresCampo(nombre)
  if (!errores.length) return []
  const valor = formulario.valores.value[nombre]
  if (nombre === 'correo') return [valor ? t('validaciones.correoInvalido') : t('validaciones.requerido')]
  if (nombre === 'contrasena') return [t('validaciones.requerido')]
  return []
}

function cambiarCampo(nombre, valor) {
  formulario.establecerValor(nombre, valor)
  formulario.limpiarErrores('general')
  formulario.limpiarErrores('servidor')
  autenticacion.limpiarError()
}

async function enviar() {
  if (cargando.value) return
  await formulario.enviar(async (datos) => {
    try {
      const confirmada = await autenticacion.iniciarSesion({
        correo: datos.correo,
        contrasena: datos.contrasena,
      })
      if (confirmada) emitir('autenticacion-confirmada')
      return confirmada
    } finally {
      formulario.establecerValor('contrasena', '')
    }
  })
}

async function ingresarDemostracion() {
  if (import.meta.env.DEV !== true
    || import.meta.env.PROD !== false
    || import.meta.env.MODE !== 'development'
    || import.meta.env.VITE_MODO_DEMOSTRACION !== 'true'
    || cargando.value) return
  formulario.limpiarErrores('general')
  formulario.limpiarErrores('servidor')
  autenticacion.limpiarError()
  const confirmada = await autenticacion.iniciarSesionDemostracion()
  if (confirmada) emitir('autenticacion-confirmada')
  formulario.establecerValor('contrasena', '')
}

onBeforeUnmount(() => formulario.establecerValor('contrasena', ''))
</script>

<template>
  <form class="formulario-inicio-sesion" novalidate @submit.prevent="enviar">
    <p class="formulario-inicio-sesion__estado" role="status" aria-live="polite">{{ estadoAcceso }}</p>

    <AlertaBase
      v-if="mensajeError"
      variante="peligro"
      :titulo="t('autenticacion.errorTitulo')"
      :mensaje="mensajeError"
      class="formulario-inicio-sesion__alerta"
    />

    <EntradaTexto
      id="inicio-sesion-correo"
      :model-value="formulario.valores.value.correo"
      :etiqueta="t('autenticacion.correo')"
      :error="erroresCampo('correo')"
      :deshabilitado="cargando"
      nombre-campo="correo"
      tipo="correo"
      autocomplete="username"
      inputmode="email"
      autocapitalize="none"
      spellcheck="false"
      obligatorio
      @update:model-value="cambiarCampo('correo', $event)"
      @blur="formulario.tocarCampo('correo')"
    />

    <EntradaContrasena
      id="inicio-sesion-contrasena"
      :model-value="formulario.valores.value.contrasena"
      :etiqueta="t('autenticacion.contrasena')"
      :error="erroresCampo('contrasena')"
      :deshabilitado="cargando"
      nombre-campo="contrasena"
      autocomplete="current-password"
      :indicador-fortaleza="false"
      :etiqueta-mostrar="t('autenticacion.mostrarContrasena')"
      :etiqueta-ocultar="t('autenticacion.ocultarContrasena')"
      obligatorio
      @update:model-value="cambiarCampo('contrasena', $event)"
      @blur="formulario.tocarCampo('contrasena')"
    />

    <p v-if="formulario.erroresGenerales.value.length" class="formulario-inicio-sesion__error" role="alert">
      {{ formulario.erroresGenerales.value[0] }}
    </p>

    <BotonBase
      tipo="submit"
      icono="autenticacion"
      :etiqueta="cargando ? t('autenticacion.autenticando') : t('autenticacion.acceder')"
      :cargando="cargando"
      :deshabilitado="cargando"
      ancho-completo
    />
    <BotonBase
      v-if="demostracionDisponible"
      tipo="button"
      variante="secundario"
      icono="modulos.panel"
      :etiqueta="t('autenticacion.ingresarDemostracion')"
      :cargando="autenticacion.estaAutenticando.value"
      :deshabilitado="cargando"
      ancho-completo
      data-testid="ingresar-demostracion"
      @click="ingresarDemostracion"
    />
    <RouterLink class="formulario-inicio-sesion__recuperacion" :to="{ name: 'autenticacion-recuperar-contrasena' }">
      {{ t('autenticacion.olvidasteContrasena') }}
    </RouterLink>
  </form>
</template>

<style scoped>
.formulario-inicio-sesion { display: grid; gap: var(--erp-espacio-5); }
.formulario-inicio-sesion__estado { margin: 0; color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
.formulario-inicio-sesion__alerta { margin: 0; }
.formulario-inicio-sesion__error { margin: 0; color: var(--erp-color-error); font-size: var(--erp-texto-sm); }
.formulario-inicio-sesion__recuperacion { justify-self: center; color: var(--erp-color-primario); font-size: var(--erp-texto-sm); font-weight: 600; text-underline-offset: .2em; }
.formulario-inicio-sesion__recuperacion:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 3px; border-radius: var(--erp-radio-sm); }
</style>
