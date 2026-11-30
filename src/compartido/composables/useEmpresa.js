import { computed, toValue } from 'vue'
import { storeToRefs } from 'pinia'
import { useAlmacenContextoEmpresarial } from '@/almacenes/contexto-empresarial.almacen'

function normalizar(valor) {
  return String(valor ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}

export function useEmpresa(consulta = '') {
  const almacen = useAlmacenContextoEmpresarial()
  const { empresasDisponibles, empresaActiva, empresaProvisional, empresaProvisionalId, estadoEmpresas, error } = storeToRefs(almacen)
  const empresasEncontradas = computed(() => {
    const termino = normalizar(toValue(consulta))
    if (!termino) return empresasDisponibles.value
    return empresasDisponibles.value.filter((empresa) => [empresa.nombre, empresa.razonSocial, empresa.codigo, empresa.id]
      .some((valor) => normalizar(valor).includes(termino)))
  })

  async function seleccionarEmpresa(identificador) {
    if (!almacen.seleccionarEmpresaProvisional(identificador)) return false
    await almacen.cargarSucursales(identificador)
    return true
  }

  return {
    empresasDisponibles,
    empresasEncontradas,
    empresaActiva,
    empresaProvisional,
    empresaProvisionalId,
    estadoEmpresas,
    error,
    cargarEmpresas: almacen.cargarEmpresas,
    seleccionarEmpresa,
  }
}
