import { z } from 'zod'
import {
  RegistroInventarioCandidatoNormalizadoSchema,
  RegistroInventarioHeredadoCandidatoSchema,
} from '../contratos/inventario-heredado.contratos'

const MAXIMA_LONGITUD_DECIMAL = 1000

function decimalExacto(valor) {
  // Los números fraccionarios de JavaScript pueden haber perdido precisión antes de llegar aquí.
  const texto = typeof valor === 'string' ? valor.trim() : Number.isSafeInteger(valor) ? String(valor) : ''
  if (texto.length > MAXIMA_LONGITUD_DECIMAL) return null
  const coincidencia = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(texto)
  if (!coincidencia) return null

  const [, signo, entero, fraccion = '', potencia = '0'] = coincidencia
  const digitos = entero + fraccion
  const exponente = Number(potencia)
  if (!digitos || Math.abs(exponente) > MAXIMA_LONGITUD_DECIMAL) return null

  const posicion = entero.length + exponente
  const parteEntera = posicion <= 0 ? '0' : digitos.slice(0, posicion).padEnd(posicion, '0')
  const parteDecimal = posicion <= 0 ? '0'.repeat(-posicion) + digitos : digitos.slice(posicion)
  return (signo === '-' ? '-' : '') + parteEntera.replace(/^0+(?=\d)/, '') + (parteDecimal ? `.${parteDecimal}` : '')
}

function textoObservado(valor) {
  return typeof valor === 'string' ? valor.trim() : Number.isSafeInteger(valor) ? String(valor) : null
}

function observar(registro, campo, interpretar = textoObservado) {
  if (!Object.hasOwn(registro, campo)) return { estado: 'ausente' }
  const original = registro[campo]
  if (original === null) return { estado: 'nulo' }
  if (typeof original === 'string') {
    const texto = original.trim()
    if (!texto) return { estado: 'vacio' }
    if (/^n\/a$/i.test(texto)) return { estado: 'noAplica' }
  }

  const valor = interpretar(original)
  return valor === null ? { estado: 'invalido' } : { estado: 'valido', valor }
}

function proyectarRegistro(original) {
  return RegistroInventarioCandidatoNormalizadoSchema.parse({
    origen: { identificador: original.id, estado: 'pendienteVerificacion' },
    catalogoTecnico: {
      numeroParte: observar(original, 'PartNumber'),
      descripcion: observar(original, 'Description'),
      fabricante: observar(original, 'Manufacturer'),
      modeloMotor: observar(original, 'EngineType'),
      modeloAeronave: observar(original, 'AircraftType'),
      numeroParteAlternativo: observar(original, 'AlternatePartNumber'),
      intercambiabilidadConfirmada: null,
    },
    existenciasFisicas: {
      cantidad: observar(original, 'Quantity', decimalExacto),
      unidadMedida: observar(original, 'UoM'),
      condicion: observar(original, 'ConditionCode'),
      numeroSerie: null,
      lote: null,
      almacen: null,
      ubicacion: null,
      disponibilidadConfirmada: null,
    },
    informacionComercial: {
      precio: observar(original, 'PRICE', decimalExacto),
      or: observar(original, 'OR', decimalExacto),
      ex: observar(original, 'EX', decimalExacto),
      valorNucleo: observar(original, 'CORE VALUE', decimalExacto),
      moneda: null,
    },
    certificacion: {
      tipo: observar(original, 'CERT TYPE'),
      verificacion: 'noVerificada',
      aeronavegabilidadConfirmada: null,
    },
    metadatos: {
      folio: observar(original, 'codigofolio'),
      creadoEn: observar(original, 'created_at'),
      actualizadoEn: observar(original, 'updated_at'),
    },
    original,
  })
}

export function normalizarRegistroInventarioHeredado(entrada) {
  return proyectarRegistro(RegistroInventarioHeredadoCandidatoSchema.parse(entrada))
}

export function normalizarColeccionInventarioHeredado(entradas) {
  return z.array(RegistroInventarioHeredadoCandidatoSchema).parse(entradas).map(proyectarRegistro)
}
