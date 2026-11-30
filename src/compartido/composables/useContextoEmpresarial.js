import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useAlmacenContextoEmpresarial } from '@/almacenes/contexto-empresarial.almacen'

export function useContextoEmpresarial() {
  const almacen = useAlmacenContextoEmpresarial()
  const {
    contextoConfirmado,
    empresaActiva,
    sucursalActiva,
    empresaProvisional,
    sucursalProvisional,
    monedaActiva,
    zonaHorariaActiva,
    estadoCambio,
    estaCambiando,
    error,
  } = storeToRefs(almacen)
  const existeContextoConfirmado = computed(() => contextoConfirmado.value?.empresaId !== null
    && contextoConfirmado.value?.empresaId !== undefined && !estaCambiando.value)

  return {
    contextoConfirmado,
    existeContextoConfirmado,
    empresaActiva,
    sucursalActiva,
    empresaProvisional,
    sucursalProvisional,
    monedaActiva,
    zonaHorariaActiva,
    estadoCambio,
    estaCambiando,
    error,
    confirmarContexto: almacen.confirmarContexto,
    verificarContextoActivo: almacen.verificarContextoActivo,
  }
}
