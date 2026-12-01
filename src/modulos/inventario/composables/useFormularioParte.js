import { computed, watch } from 'vue'
import { z } from 'zod'
import { useSesion } from '@/compartido/composables/useSesion'
import { ParteInventarioEscrituraSchema } from '../contratos/inventario.contratos'
import { REFERENCIAS_PARTES, configurarFormularioParte, valoresParte } from '../configuraciones/partes-inventario.configuracion'
import { useRecursoInventario } from './useRecursoInventario'

const textoFormulario = z.preprocess((valor) => typeof valor === 'string' && !valor.trim() ? null : valor,
  ParteInventarioEscrituraSchema.shape.descripcion)
const esquema = ParteInventarioEscrituraSchema.extend({ descripcion: textoFormulario, unidadMedida: textoFormulario })

export function useReferenciasPartes() {
  const { contextoEmpresarial } = useSesion()
  return Object.fromEntries(Object.entries(REFERENCIAS_PARTES).map(([campo, recurso]) => {
    const catalogo = useRecursoInventario(recurso, { porPagina: 100 })
    const coleccion = catalogo.coleccion.coleccion
    watch([contextoEmpresarial, catalogo.disponibilidad], () => {
      if (catalogo.disponibilidad.value === 'configurado') void catalogo.coleccion.cargar()
    }, { immediate: true })
    return [campo, {
      disponible: computed(() => catalogo.disponibilidad.value === 'configurado' && coleccion.estado.value === 'exitoso'),
      opciones: computed(() => coleccion.registros.value.map(({ id, nombre }) => ({ valor: id, etiqueta: nombre }))),
    }]
  }))
}

export function useFormularioParte() {
  const referencias = useReferenciasPartes()
  const recurso = useRecursoInventario('partes', {
    modo: 'formulario',
    esquema,
    valoresIniciales: valoresParte(),
    metodoEdicion: 'patch',
    adaptarRegistro: valoresParte,
    construirPayload: ({ datos }) => ({
      numeroParte: datos.numeroParte,
      descripcion: datos.descripcion,
      unidadMedida: datos.unidadMedida,
      ...Object.fromEntries(Object.keys(referencias)
        .filter((campo) => referencias[campo].disponible.value)
        .map((campo) => [campo, datos[campo]])),
    }),
  })
  return {
    recurso,
    configuracion: configurarFormularioParte(referencias, recurso.formulario),
    puedeGuardar: computed(() => recurso.disponibilidad.value === 'demostracion'),
    errorNoDisponible: { tipo: 'disponibilidad', claveMensaje: 'inventario.servicioNoDisponible' },
  }
}
