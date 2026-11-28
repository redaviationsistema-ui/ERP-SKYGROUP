<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Paginator from 'primevue/paginator'
import IconoBase from '@/compartido/componentes/iconografia/IconoBase.vue'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import SelectorIdioma from '@/compartido/componentes/navegacion/SelectorIdioma.vue'
import NavegacionModulos from '@/compartido/componentes/navegacion/NavegacionModulos.vue'
import { useMenuLateral } from '@/compartido/composables/useMenuLateral'
import { usePreferencias } from '@/compartido/composables/usePreferencias'

const { t } = useI18n({ useScope: 'global' })
const contadorPrimeVue = ref(0)
const contadorIconografia = ref(0)
const contadorDensidades = ref(0)
const fechaDiagnosticoPrimeVue = ref(new Date(2026, 8, 15))
const primeraFilaPrimeVue = ref(0)
const formatos = useFormatosRegionales()
const monedaEjemplo = ref('USD')
const zonaHorariaEjemplo = ref('UTC')
const ejemplosRegionales = Object.freeze({ numero: 1250000, entero: 1250.75, decimal: 1250.75, importe: 1250000.50, porcentaje: 0.15, fecha: '2026-11-27', instante: '2026-11-27T18:30:00Z', horaCalendario: '14:30:45', valorNoDisponible: null })
const fechaHoraFormateada = computed(() => formatos.formatearFechaHora(ejemplosRegionales.instante, zonaHorariaEjemplo.value))
const { menuLateralColapsado, menuMovilAbierto, alternarMenuLateral, alternarMenuMovil } = useMenuLateral()
const { tema, idioma, densidad, cambiarTema, cambiarDensidad, restablecerPreferencias } = usePreferencias()

function actualizarPaginaPrimeVue(evento) {
  primeraFilaPrimeVue.value = evento.first
}
</script>

<template>
  <main class="contenedor-inicio">
    <section class="panel-inicio">
      <header class="encabezado-inicio">
        <div>
          <span class="etiqueta-sistema">{{ t('sistema.descripcion') }}</span>
          <h1>{{ t('sistema.nombre') }}</h1>
          <p class="descripcion">{{ t('diagnostico.descripcion') }}</p>
        </div>
        <SelectorIdioma />
      </header>
      <div class="informacion-sistema">
        <div class="elemento-informacion"><span>{{ t('diagnostico.frontend') }}</span><strong>{{ t('diagnostico.aplicacionInicializada') }}</strong></div>
        <div class="elemento-informacion"><span>{{ t('preferencias.idioma') }}</span><strong>{{ idioma === 'es-MX' ? t('preferencias.espanol') : t('preferencias.ingles') }}</strong></div>
        <div class="elemento-informacion"><span>{{ t('diagnostico.arquitectura') }}</span><strong>{{ t('diagnostico.modularReutilizable') }}</strong></div>
        <div class="elemento-informacion"><span>{{ t('diagnostico.backend') }}</span><strong>{{ t('diagnostico.pendienteIntegracion') }}</strong></div>
      </div>
      <section
        class="diagnostico"
        aria-labelledby="titulo-registro-modulos"
        data-testid="registro-modulos"
      >
        <h2 id="titulo-registro-modulos">{{ t('diagnostico.modulos.titulo') }}</h2>
        <p>{{ t('diagnostico.modulos.descripcion') }}</p>
        <NavegacionModulos />
      </section>
      <section class="diagnostico diagnostico-primevue" aria-labelledby="titulo-diagnostico-primevue">
        <h2 id="titulo-diagnostico-primevue">{{ t('diagnostico.primevue.titulo') }}</h2>
        <Button
          :label="t('diagnostico.primevue.probarBoton')"
          @click="contadorPrimeVue++"
        />
        <p role="status">
          {{ t('diagnostico.primevue.contador', { cantidad: contadorPrimeVue }) }}
        </p>
      </section>
      <section
        class="diagnostico diagnostico-primevue-locale"
        aria-labelledby="titulo-diagnostico-primevue-locale"
        data-testid="diagnostico-primevue-locale"
      >
        <h2 id="titulo-diagnostico-primevue-locale">{{ t('diagnostico.primevue.locale.titulo') }}</h2>
        <label for="fecha-diagnostico-primevue">{{ t('diagnostico.primevue.locale.fecha') }}</label>
        <DatePicker
          v-model="fechaDiagnosticoPrimeVue"
          input-id="fecha-diagnostico-primevue"
          show-icon
          show-button-bar
        />
        <Paginator
          :first="primeraFilaPrimeVue"
          :rows="5"
          :total-records="12"
          @page="actualizarPaginaPrimeVue"
        />
      </section>
      <section
        aria-labelledby="titulo-diagnostico-tailwind"
        class="diagnostico flex flex-col gap-4"
        data-testid="diagnostico-tailwind"
      >
        <h2 id="titulo-diagnostico-tailwind">
          {{ t('diagnostico.tailwind.titulo') }}
        </h2>

        <div
          class="grid grid-cols-1 gap-4 md:grid-cols-3"
          data-testid="rejilla-diagnostico-tailwind"
        >
          <div class="min-w-0 p-4">
            {{ t('diagnostico.tailwind.distribucion') }}
          </div>

          <div class="min-w-0 p-4">
            {{ t('diagnostico.tailwind.espaciado') }}
          </div>

          <div class="min-w-0 p-4">
            {{ t('diagnostico.tailwind.responsivo') }}
          </div>
        </div>
      </section>
      <section class="diagnostico" aria-labelledby="titulo-diagnostico-iconografia" data-testid="diagnostico-iconografia">
        <h2 id="titulo-diagnostico-iconografia">{{ t('diagnostico.iconografia.titulo') }}</h2>
        <div class="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div class="flex min-w-0 items-center gap-2"><IconoBase nombre="panel" :decorativo="false" :etiqueta="t('modulos.panel')" /><span>{{ t('modulos.panel') }}</span></div>
          <div class="flex min-w-0 items-center gap-2"><IconoBase nombre="ventas" /><span>{{ t('modulos.ventas') }}</span></div>
          <div class="flex min-w-0 items-center gap-2"><IconoBase nombre="inventario" /><span>{{ t('modulos.inventario') }}</span></div>
          <div class="flex min-w-0 items-center gap-2"><IconoBase nombre="guardar" /><span>{{ t('acciones.guardar') }}</span></div>
          <div class="flex min-w-0 items-center gap-2"><IconoBase nombre="eliminar" /><span>{{ t('acciones.eliminar') }}</span></div>
          <div class="flex min-w-0 items-center gap-2"><IconoBase nombre="buscar" /><span>{{ t('acciones.buscar') }}</span></div>
          <div class="flex min-w-0 items-center gap-2"><IconoBase nombre="correcto" :decorativo="false" :etiqueta="t('estados.aprobado')" /><span>{{ t('estados.aprobado') }}</span></div>
          <div class="flex min-w-0 items-center gap-2"><IconoBase nombre="advertencia" :decorativo="false" :etiqueta="t('estados.pendiente')" /><span>{{ t('estados.pendiente') }}</span></div>
        </div>
        <div class="mt-4 flex items-center gap-3">
          <Button :aria-label="t('acciones.guardar')" @click="contadorIconografia++">
            <IconoBase nombre="guardar" />
          </Button>
          <span data-testid="contador-iconografia" aria-live="polite">
            {{ t('diagnostico.primevue.contador', { cantidad: contadorIconografia }) }}
          </span>
        </div>
      </section>
      <section class="diagnostico tokens-visuales" aria-labelledby="titulo-tokens-visuales" data-testid="tokens-visuales">
        <h2 id="titulo-tokens-visuales" class="dark:underline">{{ t('diagnostico.tokensVisibles.titulo') }}</h2>
        <div class="muestras-tokens">
          <div class="muestra-token"><span class="muestra-token__color muestra-token__color--primario" aria-hidden="true">Aa</span><span>{{ t('diagnostico.tokensVisibles.primario') }}</span></div>
          <div class="muestra-token"><span class="muestra-token__color muestra-token__color--superficie" aria-hidden="true"></span><span>{{ t('diagnostico.tokensVisibles.superficie') }}</span></div>
          <div class="muestra-token"><span class="muestra-token__color muestra-token__color--texto" aria-hidden="true">Aa</span><span>{{ t('diagnostico.tokensVisibles.texto') }}</span></div>
          <div class="muestra-token"><span class="muestra-token__color muestra-token__color--borde" aria-hidden="true"></span><span>{{ t('diagnostico.tokensVisibles.borde') }}</span></div>
          <div class="muestra-token"><span class="muestra-token__color muestra-token__color--correcto" aria-hidden="true"></span><span>{{ t('diagnostico.tokensVisibles.correcto') }}</span></div>
          <div class="muestra-token"><span class="muestra-token__color muestra-token__color--advertencia" aria-hidden="true"></span><span>{{ t('diagnostico.tokensVisibles.advertencia') }}</span></div>
          <div class="muestra-token"><span class="muestra-token__color muestra-token__color--error" aria-hidden="true"></span><span>{{ t('diagnostico.tokensVisibles.error') }}</span></div>
        </div>
        <div class="muestra-espaciado-radio">{{ t('diagnostico.tokensVisibles.espaciadoRadio') }}</div>
      </section>
      <section
        class="diagnostico diagnostico-densidad"
        aria-labelledby="titulo-diagnostico-densidades"
        data-testid="diagnostico-densidades"
      >
        <h2 id="titulo-diagnostico-densidades">{{ t('diagnostico.densidades.titulo') }}</h2>
        <p>{{ t('diagnostico.densidades.descripcion') }}</p>
        <label class="diagnostico-densidad__etiqueta" for="campo-densidad">
          {{ t('diagnostico.densidades.campo') }}
          <input
            id="campo-densidad"
            class="diagnostico-densidad__campo"
            type="text"
            :placeholder="t('diagnostico.densidades.placeholder')"
          />
        </label>
        <Button
          class="diagnostico-densidad__boton"
          :label="t('diagnostico.densidades.boton')"
          type="button"
          @click="contadorDensidades++"
        />
        <p aria-live="polite" data-testid="estado-interacciones-densidad">{{ t('diagnostico.densidades.interacciones', { cantidad: contadorDensidades }) }}</p>
        <div class="diagnostico-densidad__tabla-contenedor" tabindex="0" :aria-label="t('diagnostico.densidades.tabla')">
          <table class="diagnostico-densidad__tabla">
            <caption>{{ t('diagnostico.densidades.tabla') }}</caption>
            <thead>
              <tr>
                <th scope="col">{{ t('diagnostico.densidades.referencia') }}</th>
                <th scope="col">{{ t('diagnostico.densidades.descripcionColumna') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>DEMO-001</td>
                <td>{{ t('diagnostico.densidades.registroIlustrativo') }}</td>
              </tr>
              <tr>
                <td>DEMO-002</td>
                <td>{{ t('diagnostico.densidades.textoLargo') }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <section class="diagnostico" aria-labelledby="titulo-diagnostico">
        <h2 id="titulo-diagnostico">{{ t('diagnostico.titulo') }}</h2>
        <dl>
          <div><dt>{{ t('diagnostico.menuLateral') }}</dt><dd>{{ menuLateralColapsado ? t('diagnostico.colapsado') : t('diagnostico.expandido') }}</dd></div>
          <div><dt>{{ t('diagnostico.menuMovil') }}</dt><dd>{{ menuMovilAbierto ? t('diagnostico.abierto') : t('diagnostico.cerrado') }}</dd></div>
          <div><dt>{{ t('diagnostico.temaGuardado') }}</dt><dd>{{ t(`preferencias.${tema}`) }}</dd></div>
          <div><dt>{{ t('diagnostico.idiomaGuardado') }}</dt><dd>{{ idioma === 'es-MX' ? t('preferencias.espanol') : t('preferencias.ingles') }}</dd></div>
          <div><dt>{{ t('diagnostico.densidadGuardada') }}</dt><dd>{{ t(`preferencias.${densidad}`) }}</dd></div>
        </dl>
        <div class="controles">
          <button type="button" @click="alternarMenuLateral">{{ t('diagnostico.alternarMenuLateral') }}</button>
          <button type="button" @click="alternarMenuMovil">{{ t('diagnostico.alternarMenuMovil') }}</button>
          <label>{{ t('diagnostico.temaGuardado') }}
            <select :value="tema" @change="cambiarTema($event.target.value)" :aria-label="t('diagnostico.temaGuardado')">
              <option value="claro">{{ t('preferencias.claro') }}</option><option value="oscuro">{{ t('preferencias.oscuro') }}</option><option value="automatico">{{ t('preferencias.automatico') }}</option>
            </select>
          </label>
          <label>{{ t('diagnostico.densidadGuardada') }}
            <select :value="densidad" @change="cambiarDensidad($event.target.value)" :aria-label="t('diagnostico.densidadGuardada')">
              <option value="compacta">{{ t('preferencias.compacta') }}</option><option value="normal">{{ t('preferencias.normal') }}</option><option value="amplia">{{ t('preferencias.amplia') }}</option>
            </select>
          </label>
          <button type="button" @click="restablecerPreferencias">{{ t('diagnostico.restaurarPreferencias') }}</button>
        </div>
      </section>
      <section class="diagnostico formatos-regionales" aria-labelledby="titulo-formatos">
        <h2 id="titulo-formatos">{{ t('diagnostico.formatosRegionales.titulo') }}</h2>
        <p>{{ t('diagnostico.formatosRegionales.aviso') }}</p>
        <dl>
          <div><dt>{{ t('diagnostico.formatosRegionales.numero') }}</dt><dd>{{ formatos.formatearNumero(ejemplosRegionales.numero) }}</dd></div>
          <div><dt>{{ t('diagnostico.formatosRegionales.entero') }}</dt><dd>{{ formatos.formatearEntero(ejemplosRegionales.entero) }}</dd></div>
          <div><dt>{{ t('diagnostico.formatosRegionales.decimal') }}</dt><dd>{{ formatos.formatearDecimal(ejemplosRegionales.decimal) }}</dd></div>
          <div><dt>{{ t('diagnostico.formatosRegionales.moneda') }}</dt><dd>{{ formatos.formatearMoneda(ejemplosRegionales.importe, monedaEjemplo) }}</dd></div>
          <div><dt>{{ t('diagnostico.formatosRegionales.porcentaje') }}</dt><dd>{{ formatos.formatearPorcentaje(ejemplosRegionales.porcentaje) }}</dd></div>
          <div><dt>{{ t('diagnostico.formatosRegionales.fecha') }}</dt><dd>{{ formatos.formatearFecha(ejemplosRegionales.fecha) }}</dd></div>
          <div><dt>{{ t('diagnostico.formatosRegionales.fechaCorta') }}</dt><dd>{{ formatos.formatearFechaCorta(ejemplosRegionales.fecha) }}</dd></div>
          <div><dt>{{ t('diagnostico.formatosRegionales.fechaLarga') }}</dt><dd>{{ formatos.formatearFechaLarga(ejemplosRegionales.fecha) }}</dd></div>
          <div><dt>{{ t('diagnostico.formatosRegionales.hora') }}</dt><dd>{{ formatos.formatearHora(ejemplosRegionales.instante, zonaHorariaEjemplo) }}</dd></div>
          <div><dt>{{ t('diagnostico.formatosRegionales.fechaHora') }}</dt><dd>{{ fechaHoraFormateada }}</dd></div>
          <div><dt>{{ t('diagnostico.formatosRegionales.horaCalendario') }}</dt><dd>{{ formatos.formatearHoraCalendario(ejemplosRegionales.horaCalendario, true) }}</dd></div>
          <div><dt>{{ t('diagnostico.formatosRegionales.zonaValida') }}</dt><dd>{{ formatos.esZonaHorariaValida(zonaHorariaEjemplo) ? t('diagnostico.formatosRegionales.si') : t('diagnostico.formatosRegionales.no') }}</dd></div>
          <div><dt>{{ t('diagnostico.formatosRegionales.noDisponible') }}</dt><dd>{{ formatos.formatearNumero(ejemplosRegionales.valorNoDisponible) }}</dd></div>
        </dl>
        <div class="controles">
          <label>{{ t('diagnostico.formatosRegionales.monedaEjemplo') }}<select v-model="monedaEjemplo" :aria-label="t('diagnostico.formatosRegionales.monedaEjemplo')"><option v-for="moneda in ['USD', 'MXN', 'EUR', 'GBP', 'CAD', 'JPY', 'CHF']" :key="moneda" :value="moneda">{{ moneda }}</option></select></label>
          <label>{{ t('diagnostico.formatosRegionales.zonaHoraria') }}<select v-model="zonaHorariaEjemplo" :aria-label="t('diagnostico.formatosRegionales.zonaHoraria')"><option v-for="zona in ['UTC', 'America/Mexico_City', 'America/New_York', 'Europe/London', 'Asia/Tokyo']" :key="zona" :value="zona">{{ zona }}</option></select></label>
        </div>
        <p>{{ t('diagnostico.formatosRegionales.sinConversion') }}</p>
      </section>
    </section>
  </main>
</template>

<style scoped>
.encabezado-inicio { display: flex; justify-content: space-between; align-items: start; gap: 20px; }
  .diagnostico { margin-top: 28px; padding-top: var(--erp-espacio-5); border-top: var(--erp-borde-grosor) solid var(--erp-color-borde); }
  .diagnostico h2 { margin: 0 0 var(--erp-espacio-2); color: var(--erp-color-primario); font-size: 19px; }
  .diagnostico p { color: var(--erp-color-texto-secundario); line-height: 1.5; }
.diagnostico dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
  .diagnostico dl div { padding: var(--erp-espacio-3); background: var(--erp-color-superficie-secundaria); border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-md); }
  .diagnostico dt { color: var(--erp-color-texto-secundario); font-size: 13px; }
.diagnostico dd { margin: 5px 0 0; font-weight: 600; }
.controles { display: flex; flex-wrap: wrap; align-items: end; gap: 10px; margin-top: 16px; }
  .controles button, .controles select { min-height: 38px; padding: var(--erp-espacio-2) var(--erp-espacio-3); border: var(--erp-borde-grosor) solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie); color: var(--erp-color-texto); }
  .controles label { display: grid; gap: var(--erp-espacio-1); color: var(--erp-color-texto-secundario); font-size: 13px; }
  .muestras-tokens { display: grid; grid-template-columns: repeat(auto-fit, minmax(125px, 1fr)); gap: var(--erp-espacio-3); }
  .muestra-token { display: flex; min-width: 0; align-items: center; gap: var(--erp-espacio-2); font-size: var(--erp-texto-sm); }
  .muestra-token__color { display: grid; width: var(--erp-espacio-8); height: var(--erp-espacio-8); flex-shrink: 0; place-items: center; border: var(--erp-borde-grosor) solid var(--erp-color-borde); border-radius: var(--erp-radio-sm); }
  .muestra-token__color--primario { color: var(--erp-color-texto-sobre-primario); background: var(--erp-color-primario); }
  .muestra-token__color--superficie { background: var(--erp-color-superficie); }
  .muestra-token__color--texto { color: var(--erp-color-texto); background: var(--erp-color-superficie); }
  .muestra-token__color--borde { background: var(--erp-color-superficie); border: var(--erp-borde-grosor) solid var(--erp-color-borde); outline: var(--erp-borde-grosor) solid var(--erp-color-borde-activo); }
  .muestra-token__color--correcto { background: var(--erp-color-correcto); }
  .muestra-token__color--advertencia { background: var(--erp-color-advertencia); }
  .muestra-token__color--error { background: var(--erp-color-error); }
  .muestra-espaciado-radio { width: fit-content; margin-top: var(--erp-espacio-4); padding: var(--erp-espacio-4); color: var(--erp-color-texto); background: var(--erp-color-superficie-secundaria); border: var(--erp-borde-grosor) solid var(--erp-color-borde-activo); border-radius: var(--erp-radio-md); }
.diagnostico-densidad { display: grid; min-width: 0; gap: var(--erp-separacion-elementos); padding: var(--erp-padding-contenedor); }
.diagnostico-densidad > p { margin: 0; }
.diagnostico-densidad__etiqueta { display: grid; min-width: 0; gap: var(--erp-espacio-1); color: var(--erp-color-texto-secundario); }
.diagnostico-densidad__campo { width: 100%; min-width: 0; min-height: var(--erp-altura-campo); padding: var(--erp-celda-padding-vertical) var(--erp-celda-padding-horizontal); border: var(--erp-borde-grosor) solid var(--erp-color-borde-control); border-radius: var(--erp-radio-md); background: var(--erp-color-superficie); color: var(--erp-color-texto); font: inherit; }
.diagnostico-densidad__campo:focus-visible, .diagnostico-densidad__tabla-contenedor:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
:deep(.diagnostico-densidad__boton) { width: fit-content; max-width: 100%; min-height: var(--erp-altura-boton); height: auto; padding: var(--erp-celda-padding-vertical) var(--erp-celda-padding-horizontal); line-height: 1; white-space: normal; }
.diagnostico-densidad__tabla-contenedor { max-width: 100%; overflow-x: auto; }
.diagnostico-densidad__tabla { width: 100%; min-width: 280px; border-collapse: collapse; table-layout: fixed; }
.diagnostico-densidad__tabla caption { padding: var(--erp-celda-padding-vertical) var(--erp-celda-padding-horizontal); color: var(--erp-color-texto-secundario); text-align: left; }
.diagnostico-densidad__tabla th, .diagnostico-densidad__tabla td { padding: var(--erp-celda-padding-vertical) var(--erp-celda-padding-horizontal); border: var(--erp-borde-grosor) solid var(--erp-color-borde); overflow-wrap: anywhere; text-align: left; }
.diagnostico-densidad__tabla tr { height: var(--erp-altura-fila); }
@media (pointer: coarse) {
  .diagnostico-densidad__campo { min-height: max(var(--erp-altura-campo), 44px); }
  :deep(.diagnostico-densidad__boton) { min-height: max(var(--erp-altura-boton), 44px); }
}
@media (max-width: 600px) { .encabezado-inicio { flex-direction: column; } }
</style>
