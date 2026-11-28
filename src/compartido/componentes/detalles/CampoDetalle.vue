<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useFormatosRegionales } from '@/compartido/composables/useFormatosRegionales'
import { validarDecimalCanonico } from '@/compartido/contratos/formularios.contratos'
import EstadoBase from '../estados/EstadoBase.vue'

const propiedades = defineProps({
  campo: { type: Object, required: true },
  valor: {},
  registro: { type: Object, default: () => ({}) },
})
const { t } = useI18n()
const regional = useFormatosRegionales()
const ausente = computed(() => propiedades.campo.valorAusente ?? '—')

function decimalExacto(valor, opciones) {
  if (!validarDecimalCanonico(valor)) return ausente.value
  const precision = valor.includes('.') ? valor.split('.')[1].length : 0
  return new Intl.NumberFormat(regional.idioma.value, {
    ...opciones,
    maximumFractionDigits: Math.max(precision, opciones.minimumFractionDigits ?? 0),
  }).format(valor)
}

const texto = computed(() => {
  const campo = propiedades.campo
  const valor = propiedades.valor
  if (valor == null) return ausente.value
  if (typeof campo.formato === 'function') return campo.formato(valor, propiedades.registro, regional.idioma.value)

  const opciones = typeof campo.formato === 'object' && campo.formato !== null ? campo.formato : {}
  switch (campo.tipo) {
    case 'texto':
    case 'textoLargo':
    case 'identificador':
      return typeof valor === 'string' || typeof valor === 'number' || typeof valor === 'boolean' ? String(valor) : ausente.value
    case 'numero':
      return typeof valor === 'number' ? regional.formatearNumero(valor) : ausente.value
    case 'decimal':
      return typeof valor === 'string'
        ? decimalExacto(valor, { minimumFractionDigits: opciones.decimales ?? 2 })
        : regional.formatearDecimal(valor, opciones.decimales)
    case 'moneda':
      if (!/^[A-Z]{3}$/.test(opciones.moneda ?? '')) return ausente.value
      if (typeof valor !== 'string') return regional.formatearMoneda(valor, opciones.moneda)
      return decimalExacto(valor, {
        style: 'currency',
        currency: opciones.moneda,
        currencyDisplay: 'code',
        minimumFractionDigits: new Intl.NumberFormat(regional.idioma.value, {
          style: 'currency', currency: opciones.moneda, currencyDisplay: 'code',
        }).resolvedOptions().minimumFractionDigits,
      })
    case 'porcentaje':
      return regional.formatearPorcentaje(valor)
    case 'fecha':
      return regional.formatearFecha(valor, opciones.estilo)
    case 'fechaHora':
      return regional.formatearFechaHora(valor, opciones.zonaHoraria, opciones.estiloFecha, opciones.estiloHora)
    case 'hora':
      return regional.formatearHoraCalendario(valor, opciones.incluirSegundos)
    case 'booleano':
      return typeof valor === 'boolean' ? t(valor ? 'tabla.si' : 'tabla.no') : ausente.value
    case 'multiple':
      return Array.isArray(valor) ? valor.map((elemento) => String(elemento)).join(opciones.separador ?? ', ') : ausente.value
    default:
      return typeof valor === 'string' || typeof valor === 'number' || typeof valor === 'boolean' ? String(valor) : ausente.value
  }
})

const estado = computed(() => {
  if (propiedades.campo.tipo !== 'estado') return null
  const estados = propiedades.campo.opciones?.estados ?? propiedades.campo.formato?.estados
  if (propiedades.valor != null && estados && Object.hasOwn(estados, propiedades.valor)) return estados[propiedades.valor]
  return null
})

const sensible = computed(() => Boolean(propiedades.campo.sensible))
const textoVisible = computed(() => {
  if (!sensible.value) return texto.value
  const politica = typeof propiedades.campo.sensible === 'object' ? propiedades.campo.sensible : {}
  if (politica.ocultar || politica.mascarar !== false) {
    return typeof politica.mascara === 'string' ? politica.mascara : '***'
  }
  return texto.value
})
</script>

<template>
  <EstadoBase v-if="estado" :etiqueta="estado.claveTitulo ? t(estado.claveTitulo) : estado.etiqueta" :variante="estado.variante" :icono="estado.icono" />
  <span v-else-if="$slots.default" class="campo-detalle__personalizado"><slot :valor="valor" :texto="texto" /></span>
  <span v-else class="campo-detalle__texto" :class="{ 'campo-detalle__texto--texto-largo': campo.tipo === 'textoLargo' }">{{ textoVisible }}</span>
</template>
