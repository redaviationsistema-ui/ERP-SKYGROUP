import { obtenerModuloPorId } from '@/modulos'
import { indicadoresPorIdentificador } from './indicadores.configuracion'

const definiciones = Object.freeze([
  { moduloId: 'crm', identificadoresIndicadores: ['indicador-clientes'] },
  { moduloId: 'ventas', identificadoresIndicadores: ['indicador-ventas'] },
  { moduloId: 'inventario', identificadoresIndicadores: ['indicador-inventario'] },
  { moduloId: 'compras', identificadoresIndicadores: ['indicador-compras'] },
  { moduloId: 'finanzas', identificadoresIndicadores: ['indicador-cuentas-por-cobrar', 'indicador-cuentas-por-pagar'] },
  { moduloId: 'facturacion', identificadoresIndicadores: [] },
  { moduloId: 'recursos-humanos', identificadoresIndicadores: [] },
  { moduloId: 'proyectos', identificadoresIndicadores: [] },
])

export const resumenesModulosPanel = Object.freeze(definiciones.map((definicion, indice) => {
  const modulo = obtenerModuloPorId(definicion.moduloId)
  if (!modulo) throw new Error(`No existe el módulo configurado para resumen: ${definicion.moduloId}.`)
  const indicadores = definicion.identificadoresIndicadores.map((id) => {
    const indicador = indicadoresPorIdentificador[id]
    if (!indicador) throw new Error(`No existe el indicador configurado para el resumen: ${id}.`)
    return indicador
  })
  return Object.freeze({
    identificador: modulo.id,
    modulo,
    identificadoresIndicadores: Object.freeze(indicadores.map(({ identificador }) => identificador)),
    indicadores,
    requisitosAutorizacion: modulo.requisitosAutorizacion ?? null,
    requiereContextoEmpresarial: modulo.requiereEmpresa,
    orden: (indice + 1) * 10,
  })
}))

export const resumenesPorModuloPanel = Object.freeze(Object.fromEntries(
  resumenesModulosPanel.map((resumen) => [resumen.identificador, resumen]),
))
