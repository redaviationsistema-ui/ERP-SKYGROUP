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
import { autenticacionConfiguracion } from '@/modulos/autenticacion/configuraciones/autenticacion.configuracion'
import { modoDemostracionDisponible } from '@/aplicacion/configuracion/demostracion'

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
const demostracionDisponible = modoDemostracionDisponible
const recuperacionDisponible = !demostracionDisponible
  && autenticacionConfiguracion.rutas.solicitarRecuperacionContrasena
  && autenticacionConfiguracion.rutas.restablecerContrasena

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
  if (demostracionDisponible || cargando.value) return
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
  if (!demostracionDisponible || cargando.value) return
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
      v-if="!demostracionDisponible"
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
      v-if="!demostracionDisponible"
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
      v-if="!demostracionDisponible"
      tipo="submit"
      class="formulario-inicio-sesion__enviar"
      :icono="cargando ? '' : 'autenticacion'"
      :aria-busy="cargando"
      :etiqueta="cargando ? t('autenticacion.autenticando') : t('autenticacion.acceder')"
      :cargando="cargando"
      :deshabilitado="cargando"
      ancho-completo
    />
    <BotonBase
      v-if="demostracionDisponible"
      tipo="button"
      class="formulario-inicio-sesion__enviar"
      :icono="cargando ? '' : 'autenticacion'"
      :aria-busy="cargando"
      :etiqueta="cargando ? t('autenticacion.autenticando') : t('autenticacion.acceder')"
      :cargando="autenticacion.estaAutenticando.value"
      :deshabilitado="cargando"
      ancho-completo
      data-testid="ingresar-demostracion"
      @click="ingresarDemostracion"
    />
    <RouterLink v-if="recuperacionDisponible" class="formulario-inicio-sesion__recuperacion" :to="{ name: 'autenticacion-recuperar-contrasena' }">
      {{ t('autenticacion.olvidasteContrasena') }}
    </RouterLink>
  </form>
</template>

<style scoped>
.formulario-inicio-sesion { display: grid; gap: var(--erp-espacio-5); }
.formulario-inicio-sesion__estado { margin: 0; color: var(--acceso-secundario); font-size: var(--erp-texto-sm); }
.formulario-inicio-sesion__alerta { margin: 0; }
.formulario-inicio-sesion__error { margin: 0; color: var(--erp-color-error); font-size: var(--erp-texto-sm); }
.formulario-inicio-sesion__recuperacion { justify-self: center; color: var(--erp-color-primario); font-size: var(--erp-texto-sm); font-weight: 600; text-underline-offset: .2em; }
.formulario-inicio-sesion__recuperacion:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 3px; border-radius: var(--erp-radio-sm); }
.formulario-inicio-sesion__enviar {
  min-block-size: 3.625rem;
  gap: .75rem;
  border: 1px solid var(--acceso-borde);
  border-radius: var(--acceso-radio-boton);
  color: var(--acceso-boton-texto);
  background: var(--acceso-blanco);
  box-shadow: 0 8px 24px var(--acceso-sombra);
  font-size: 1rem;
  font-weight: 650;
  transition: background-color var(--acceso-transicion), box-shadow var(--acceso-transicion), transform var(--acceso-transicion);
}
@media (hover: hover) {
  .formulario-inicio-sesion__enviar:enabled:hover {
    background: var(--acceso-boton-hover);
    box-shadow: 0 0 0 1px var(--acceso-dorado), 0 8px 24px var(--acceso-sombra);
    transform: translateY(-1px);
  }
}
.formulario-inicio-sesion__enviar:enabled:active { transform: none; }
.formulario-inicio-sesion__enviar:focus-visible { outline: 2px solid var(--acceso-foco); outline-offset: 4px; }
.formulario-inicio-sesion__enviar:disabled { opacity: .55; cursor: not-allowed; }
.formulario-inicio-sesion__enviar[aria-busy="true"]::before {
  content: '';
  inline-size: 1rem;
  block-size: 1rem;
  border: 2px solid currentColor;
  border-inline-end-color: transparent;
  border-radius: 50%;
  animation: acceso-giro .7s linear infinite;
}
@keyframes acceso-giro { to { transform: rotate(360deg); } }
.formulario-inicio-sesion :deep(.p-inputtext) {
  min-block-size: 2.75rem;
  color: var(--acceso-texto);
  background: color-mix(in srgb, var(--acceso-fondo) 75%, transparent);
  border-radius: .65rem;
}
.formulario-inicio-sesion :deep(.p-password) { position: relative; }
.formulario-inicio-sesion :deep(.p-password .p-inputtext) { padding-inline-end: 3rem; }
.formulario-inicio-sesion :deep(.entrada-contrasena__alternar) {
  position: absolute;
  inset-block: 0;
  inset-inline-end: 0;
  inline-size: 2.75rem;
}
.formulario-inicio-sesion :deep(.entrada-contrasena__alternar:focus-visible) {
  outline-color: var(--acceso-foco);
  outline-offset: -3px;
}
.formulario-inicio-sesion :deep(.p-inputtext:focus-visible) { outline: 2px solid var(--acceso-foco); outline-offset: 1px; }
</style>
