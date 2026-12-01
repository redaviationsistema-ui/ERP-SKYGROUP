<script setup>
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import ContenedorPagina from '@/layouts/componentes/ContenedorPagina.vue'
import EncabezadoPagina from '@/compartido/componentes/estructura/EncabezadoPagina.vue'
import NavegacionCategorias from '@/compartido/componentes/navegacion/NavegacionCategorias.vue'
import EstadoVacio from '@/compartido/componentes/estados/EstadoVacio.vue'
import TarjetaBase from '@/compartido/componentes/tarjetas/TarjetaBase.vue'
import WidgetPanel from '@/modulos/panel/componentes/WidgetPanel.vue'
import { useAutorizacion } from '@/compartido/composables/useAutorizacion'
import { useContextoEmpresarial } from '@/compartido/composables/useContextoEmpresarial'
import { INDICADORES_INVENTARIO } from '../configuraciones/inventario.configuracion'
import { useNavegacionInventario } from '../composables/useNavegacionInventario'

const ruta = useRoute()
const { t } = useI18n()
const { puede } = useAutorizacion()
const { empresaActiva, sucursalActiva, contextoConfirmado, estaCambiando } = useContextoEmpresarial()
const { grupos, secciones } = useNavegacionInventario()
const autorizada = computed(() => !estaCambiando.value
  && ruta.matched.every(({ meta }) => puede(meta.requisitosAutorizacion)))
const indicadores = computed(() => INDICADORES_INVENTARIO.filter(({ recursos }) =>
  secciones.value.some(({ id }) => recursos.includes(id))))
const accesos = computed(() => grupos.value.map(({ secciones: opciones }) => opciones[0]))
</script>

<template>
  <ContenedorPagina data-modulo-id="inventario" data-testid="vista-inventario">
    <template v-if="autorizada">
      <EncabezadoPagina v-if="ruta.name === 'inventario'" aeronautico :titulo="t('modulos.inventario')"
        :descripcion="t('inventario.descripcion')" icono="modulos.inventario">
        <template #contenido-adicional>
          <dl class="contexto-inventario" data-testid="contexto-inventario">
            <div>
              <dt>{{ t('contexto.empresa') }}</dt>
              <dd>{{ empresaActiva?.nombre ?? contextoConfirmado?.empresaId }}</dd>
            </div>
            <div>
              <dt>{{ t('contexto.sucursal') }}</dt>
              <dd>{{ sucursalActiva?.nombre ?? contextoConfirmado?.sucursalId }}</dd>
            </div>
          </dl>
        </template>
      </EncabezadoPagina>

      <NavegacionCategorias v-if="grupos.length" :etiqueta="t('inventario.navegacion')" :grupos="grupos" />
      <template v-if="ruta.name === 'inventario'">
        <p class="aviso-inventario" role="status">{{ t('inventario.servicioNoDisponible') }}</p>
        <div v-if="indicadores.length" class="indicadores-inventario" data-testid="indicadores-inventario">
          <WidgetPanel v-for="indicador in indicadores" :key="indicador.id" compacto
            :titulo="t(`inventario.indicadores.${indicador.id}`)" :icono="indicador.icono"
            estado="noDisponible" :identificador-kpi="`inventario-${indicador.id}`" />
        </div>
        <TarjetaBase :titulo="t('inventario.accesos')">
          <ul v-if="accesos.length" class="accesos-inventario">
            <li v-for="acceso in accesos" :key="acceso.id">
              <RouterLink class="acceso-inventario" :to="{ name: acceso.nombreRuta }">{{ acceso.titulo }}</RouterLink>
            </li>
          </ul>
          <p v-else class="aviso-inventario">{{ t('inventario.sinAccesos') }}</p>
        </TarjetaBase>
      </template>
      <RouterView v-else />
    </template>
    <EstadoVacio v-else :titulo="t('panel.estados.noAutorizado')" icono="estados.restringido" />
  </ContenedorPagina>
</template>

<style scoped>
.contexto-inventario, .accesos-inventario { display: flex; flex-wrap: wrap; gap: var(--erp-espacio-2) var(--erp-espacio-4); margin: 0; padding: 0; }
.contexto-inventario div { min-width: 0; overflow-wrap: anywhere; }
.contexto-inventario dt, .aviso-inventario { color: var(--erp-color-texto-secundario); font-size: var(--erp-texto-sm); }
.contexto-inventario dd { margin: 0; font-weight: 600; }
.aviso-inventario { margin: 0; }
.indicadores-inventario { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: var(--erp-separacion-elementos); }
.accesos-inventario { list-style: none; }
.acceso-inventario {
  display: inline-flex;
  align-items: center;
  min-height: var(--erp-altura-boton);
  padding: var(--erp-espacio-1) var(--erp-espacio-3);
  color: var(--erp-corporativo-azul-tinta);
  background: var(--erp-corporativo-blanco);
  border: 1px solid var(--erp-corporativo-dorado);
  border-radius: var(--erp-radio-control);
  font-size: var(--erp-texto-sm);
  text-decoration: none;
}
.acceso-inventario:hover { background: var(--erp-corporativo-azul-hielo); }
.acceso-inventario:focus-visible { outline: 2px solid var(--erp-color-borde-activo); outline-offset: 2px; }
@media (pointer: coarse) { .acceso-inventario { min-height: 44px; } }
</style>
