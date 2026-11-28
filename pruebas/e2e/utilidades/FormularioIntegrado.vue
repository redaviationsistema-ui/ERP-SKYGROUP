<script setup>
import { computed, ref, onScopeDispose } from 'vue'
import { useI18n } from 'vue-i18n'
import { BotonBase } from '@/compartido/componentes/botones'
import { CampoBase, CasillaBase, EntradaFecha, EntradaMoneda, EntradaNumero, EntradaTexto, SelectorBase } from '@/compartido/componentes/formularios'
import { DialogoFormulario } from '@/compartido/componentes/interacciones'
import { EstadoError } from '@/compartido/componentes/estados'
import { AlertaBase } from '@/compartido/componentes/notificaciones'
import { useSolicitud } from '@/compartido/composables/useSolicitud'
import { clienteApi } from '@/servicios/api/cliente'
import { crearRespuestaApiSimulada, crearSolicitudSimulada } from '../../utilidades/solicitudSimulada'

const { t } = useI18n()
const abierto = ref(false)
const guardado = ref(false)
const envios = ref(0)
const modificado = ref(false)
const valoresIniciales = { nombre: '', cantidad: 1, importe: '10.00', fecha: '2026-11-28', categoria: null, activo: false }
const valores = ref({ ...valoresIniciales })
const opciones = [{ etiqueta: 'General', valor: 'general' }, { etiqueta: 'Especial', valor: 'especial' }]

const simulacion = crearSolicitudSimulada({ respuestas: [
  crearRespuestaApiSimulada({ estado: 422, cuerpo: { errors: { nombre: ['El nombre ya existe.'] } } }),
  crearRespuestaApiSimulada({ cuerpo: { data: { id: 1 } } }),
] })
onScopeDispose(simulacion.restaurar)

const { ejecutar, cargando, error, restablecer } = useSolicitud((datos, { signal }) =>
  clienteApi.post('/pruebas/ficha', datos, { signal }))
const errores = computed(() => error.value?.erroresCampos ?? {})

function abrir() {
  restablecer()
  valores.value = { ...valoresIniciales }
  modificado.value = false
  guardado.value = false
  abierto.value = true
}

async function guardar() {
  const respuesta = await ejecutar(valores.value)
  envios.value = simulacion.solicitudes.length
  if (respuesta) {
    guardado.value = true
    abierto.value = false
  }
}
</script>

<template>
  <BotonBase etiqueta="Abrir ficha integrada" @click="abrir" />
  <span data-testid="envios-ficha">{{ envios }}</span>
  <AlertaBase v-if="guardado" variante="exito" :mensaje="t('mensajes.guardadoCorrectamente')" />

  <DialogoFormulario
    v-model="abierto"
    titulo="Ficha integrada"
    :modificado="modificado"
    :guardando="cargando"
    :errores="errores"
    @guardar="guardar"
  >
    <template #errores>
      <EstadoError v-if="error" :error="error" />
    </template>
    <CampoBase grupo etiqueta="Datos de prueba" @input="modificado = true">
      <div class="formulario-integrado">
        <EntradaTexto v-model="valores.nombre" nombre-campo="nombre" etiqueta="Nombre de ficha" :error="errores" autofocus />
        <EntradaNumero v-model="valores.cantidad" etiqueta="Cantidad" />
        <EntradaMoneda v-model="valores.importe" etiqueta="Importe" moneda="MXN" />
        <EntradaFecha v-model="valores.fecha" etiqueta="Fecha" />
        <SelectorBase v-model="valores.categoria" etiqueta="Categoría" :opciones="opciones" @update:model-value="modificado = true" />
        <CasillaBase v-model="valores.activo" etiqueta="Activa" @update:model-value="modificado = true" />
      </div>
    </CampoBase>
  </DialogoFormulario>
</template>

<style scoped>
.formulario-integrado { display: grid; width: 100%; gap: var(--erp-separacion-elementos); }
</style>
