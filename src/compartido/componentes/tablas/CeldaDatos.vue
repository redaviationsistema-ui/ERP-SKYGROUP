<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import EstadoBase from '../estados/EstadoBase.vue'
import { useFormatosRegionales } from '../../composables/useFormatosRegionales'
import { validarDecimalCanonico } from '../../contratos/formularios.contratos'

const propiedades = defineProps({
  columna: { type: Object, required: true },
  valor: {},
  registro: { type: Object, required: true },
})
const { t } = useI18n()
const regional = useFormatosRegionales()
const ausente = computed(() => propiedades.columna.valorAusente ?? '—')
const estado = computed(() => {
  const estados = propiedades.columna.formato?.estados
  return propiedades.columna.tipo === 'estado' && propiedades.valor != null && estados && Object.hasOwn(estados, propiedades.valor)
    ? estados[propiedades.valor] : undefined
})

function decimalExacto(valor, opciones) {
  if (!validarDecimalCanonico(valor)) return ausente.value
  const precision = valor.split('.')[1]?.length ?? 0
  return new Intl.NumberFormat(regional.idioma.value, { ...opciones, maximumFractionDigits: Math.max(precision, opciones.minimumFractionDigits ?? 0) }).format(valor)
}

const texto = computed(() => {
  const { columna, valor, registro } = propiedades
  if (valor == null) return ausente.value
  if (typeof columna.formato === 'function') return columna.formato(valor, registro, regional.idioma.value)
  const opciones = columna.formato ?? {}
  switch (columna.tipo) {
    case 'numero': return regional.formatearNumero(valor)
    case 'decimal': return typeof valor === 'string'
      ? decimalExacto(valor, { minimumFractionDigits: opciones.decimales ?? 2 })
      : regional.formatearDecimal(valor, opciones.decimales)
    case 'moneda': {
      if (!/^[A-Z]{3}$/.test(opciones.moneda ?? '')) return ausente.value
      if (typeof valor !== 'string') return regional.formatearMoneda(valor, opciones.moneda)
      const formato = { style: 'currency', currency: opciones.moneda, currencyDisplay: 'code' }
      return decimalExacto(valor, {
        ...formato, minimumFractionDigits: new Intl.NumberFormat(regional.idioma.value, formato).resolvedOptions().minimumFractionDigits,
      })
    }
    case 'porcentaje': return regional.formatearPorcentaje(valor)
    case 'fecha': return regional.formatearFecha(valor, opciones.estilo)
    case 'fechaHora': return regional.formatearFechaHora(valor, opciones.zonaHoraria, opciones.estilo)
    case 'hora': return regional.formatearHoraCalendario(valor, opciones.incluirSegundos)
    case 'booleano': return typeof valor === 'boolean' ? t(valor ? 'tabla.si' : 'tabla.no') : ausente.value
    default: return ['string', 'number', 'boolean'].includes(typeof valor) ? String(valor) : ausente.value
  }
})
</script>

<template>
  <EstadoBase v-if="estado" :etiqueta="estado.claveTitulo ? t(estado.claveTitulo) : estado.etiqueta" :variante="estado.variante" :icono="estado.icono" />
  <span v-else>{{ texto }}</span>
</template>
