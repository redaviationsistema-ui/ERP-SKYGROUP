<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSesion } from '@/compartido/composables/useSesion'
import { useContextoEmpresarial } from '@/compartido/composables/useContextoEmpresarial'
import { usePreferencias } from '@/compartido/composables/usePreferencias'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import ContenedorPagina from '@/layouts/componentes/ContenedorPagina.vue'
import EncabezadoPagina from '@/compartido/componentes/estructura/EncabezadoPagina.vue'
import SeccionBase from '@/compartido/componentes/estructura/SeccionBase.vue'
import TarjetaBase from '@/compartido/componentes/tarjetas/TarjetaBase.vue'
import EstadoBase from '@/compartido/componentes/estados/EstadoBase.vue'

const { t } = useI18n()
const sesion = useSesion()
const contexto = useContextoEmpresarial()
const preferencias = usePreferencias()
const formatos = useFormatosRegionales()

const usuario = computed(() => sesion.usuarioActual.value)
const empresa = computed(() => contexto.empresaActiva.value?.nombre
  || contexto.empresaActiva.value?.razonSocial
  || contexto.empresaActiva.value?.codigo
  || contexto.contextoConfirmado.value?.empresaId
  || t('contexto.sinConfirmar'))
const sucursal = computed(() => contexto.sucursalActiva.value?.nombre
  || contexto.sucursalActiva.value?.codigo
  || contexto.contextoConfirmado.value?.sucursalId
  || t('contexto.sinSucursal'))
const expira = computed(() => sesion.expiraEn.value
  ? formatos.formatearFechaHora(sesion.expiraEn.value)
  : t('estados.noDisponible'))
const roles = computed(() => Array.isArray(sesion.roles.value) ? sesion.roles.value : [])
</script>

<template>
  <ContenedorPagina class="vista-mi-cuenta" data-testid="vista-mi-cuenta">
    <EncabezadoPagina
      :titulo="t('navegacion.miCuenta')"
      :descripcion="t('cuenta.descripcion')"
      icono="modulos.autenticacion"
    />

    <SeccionBase :titulo="t('cuenta.identidad')" icono="modulos.autenticacion">
      <TarjetaBase>
        <dl class="vista-mi-cuenta__datos">
          <div><dt>{{ t('cuenta.nombre') }}</dt><dd>{{ usuario?.nombre || t('estados.noDisponible') }}</dd></div>
          <div><dt>{{ t('cuenta.correo') }}</dt><dd>{{ usuario?.correo || t('estados.noDisponible') }}</dd></div>
          <div><dt>{{ t('cuenta.identificador') }}</dt><dd>{{ usuario?.id ?? t('estados.noDisponible') }}</dd></div>
          <div><dt>{{ t('cuenta.roles') }}</dt><dd>
            <ul v-if="roles.length"><li v-for="rol in roles" :key="rol">{{ rol }}</li></ul>
            <span v-else>{{ t('estados.noDisponible') }}</span>
          </dd></div>
        </dl>
      </TarjetaBase>
    </SeccionBase>

    <SeccionBase :titulo="t('cuenta.contexto')" icono="modulos.activos">
      <TarjetaBase>
        <dl class="vista-mi-cuenta__datos">
          <div><dt>{{ t('contexto.empresa') }}</dt><dd>{{ empresa }}</dd></div>
          <div><dt>{{ t('contexto.sucursal') }}</dt><dd>{{ sucursal }}</dd></div>
          <div><dt>{{ t('contexto.moneda') }}</dt><dd>{{ contexto.monedaActiva.value || t('estados.noDisponible') }}</dd></div>
          <div><dt>{{ t('contexto.zonaHoraria') }}</dt><dd>{{ contexto.zonaHorariaActiva.value || t('estados.noDisponible') }}</dd></div>
          <div><dt>{{ t('contexto.estado') }}</dt><dd>
            <EstadoBase
              :etiqueta="contexto.existeContextoConfirmado.value ? t('contexto.confirmado') : t('contexto.sinConfirmar')"
              :variante="contexto.existeContextoConfirmado.value ? 'exito' : 'advertencia'"
            />
          </dd></div>
        </dl>
      </TarjetaBase>
    </SeccionBase>

    <SeccionBase :titulo="t('cuenta.preferencias')" icono="configuracion">
      <TarjetaBase>
        <dl class="vista-mi-cuenta__datos">
          <div><dt>{{ t('preferencias.idioma') }}</dt><dd>{{ t('preferencias.' + preferencias.idioma.value) }}</dd></div>
          <div><dt>{{ t('preferencias.tema') }}</dt><dd>{{ t('preferencias.' + preferencias.tema.value) }}</dd></div>
          <div><dt>{{ t('preferencias.densidad') }}</dt><dd>{{ t('preferencias.' + preferencias.densidad.value) }}</dd></div>
        </dl>
      </TarjetaBase>
    </SeccionBase>

    <SeccionBase :titulo="t('cuenta.sesion')" icono="estados.informacion">
      <TarjetaBase>
        <dl class="vista-mi-cuenta__datos">
          <div><dt>{{ t('cuenta.estadoSesion') }}</dt><dd>{{ sesion.estaAutenticado.value ? t('cuenta.sesionActiva') : t('estados.noDisponible') }}</dd></div>
          <div><dt>{{ t('cuenta.expiracionSesion') }}</dt><dd>{{ expira }}</dd></div>
        </dl>
      </TarjetaBase>
    </SeccionBase>
  </ContenedorPagina>
</template>

<style scoped>
.vista-mi-cuenta { grid-template-columns: minmax(0, 1fr); }
.vista-mi-cuenta__datos { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr)); gap: var(--erp-espacio-4); margin: 0; }
.vista-mi-cuenta__datos > div { display: grid; align-content: start; gap: var(--erp-espacio-1); min-width: 0; }
.vista-mi-cuenta__datos dt { color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
.vista-mi-cuenta__datos dd { min-width: 0; margin: 0; overflow-wrap: anywhere; }
.vista-mi-cuenta__datos ul { display: flex; flex-wrap: wrap; gap: var(--erp-espacio-2); margin: 0; padding: 0; list-style: none; }
.vista-mi-cuenta__datos li { padding: var(--erp-espacio-1) var(--erp-espacio-2); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie-secundaria); }
</style>
