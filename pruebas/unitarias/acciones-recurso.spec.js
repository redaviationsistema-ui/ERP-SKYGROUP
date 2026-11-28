// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import {
  copiarIdentificadoresSeleccionados,
  prepararAcciones,
  accionDisponible,
} from '@/compartido/contratos/acciones.contratos'
import { useAccionesMasivas } from '@/compartido/composables/useAccionesMasivas'
import { useAccionesRecurso } from '@/compartido/composables/useAccionesRecurso'

describe('acciones empresariales', () => {
  it('prepara acciones individuales y evalúa disponibilidad local', () => {
    const acciones = prepararAcciones([
      { id: 'detalle', claveEtiqueta: 'acciones.verDetalle', tipo: 'individual' },
      { id: 'eliminar', confirmar: true, disponible: ({ bloqueado }) => !bloqueado },
    ], 'individual')
    expect(acciones).toHaveLength(2)
    expect(accionDisponible(acciones[1], { bloqueado: false })).toBe(true)
    expect(accionDisponible(acciones[1], { bloqueado: true })).toBe(false)
  })

  it('conserva tipos diferentes, cero y texto en selecciones masivas', () => {
    expect(copiarIdentificadoresSeleccionados([0, '0', 0, 'ABC-01', '0']))
      .toEqual([0, '0', 'ABC-01'])
  })

  it('coordina eliminaciones individuales secuencialmente y se detiene ante incertidumbre', async () => {
    const llamadas = []
    const masivas = useAccionesMasivas({
      individualesExplicitas: true,
      ejecutarIndividual: async (id) => {
        llamadas.push(id)
        if (id === 0) return { confirmado: true }
        if (id === '0') return { incierto: true }
        return { confirmado: true }
      },
    })
    await masivas.ejecutar([0, '0', 'ABC-01'], { id: 'eliminar' })
    expect(llamadas).toEqual([0, '0'])
    expect(masivas.resultado.value.confirmados).toEqual([{ identificador: 0 }])
    expect(masivas.resultado.value.inciertos).toEqual([{ identificador: '0' }])
    expect(masivas.resultado.value.noEjecutados).toEqual([{ identificador: 'ABC-01' }])
  })

  it('usa una única recarga al finalizar acciones masivas confirmadas', async () => {
    const recargar = vi.fn(async () => true)
    const masivas = useAccionesMasivas({
      operacionMasiva: async (ids) => ({ confirmados: ids }),
      recargar,
    })
    await masivas.ejecutar([0, '0'], { id: 'eliminar' })
    expect(recargar).toHaveBeenCalledTimes(1)
    expect(masivas.resultado.value.confirmados).toHaveLength(2)
  })

  it('coordina una eliminación individual y su recarga posterior', async () => {
    const recargar = vi.fn(async () => true)
    const actualizarSeleccion = vi.fn()
    const servicio = {
      eliminar: vi.fn(async (id) => ({ estado: 204, datos: null, identificador: id })),
    }
    const acciones = useAccionesRecurso(servicio, { recargar, actualizarSeleccion })
    acciones.seleccionar({ id: 0 }, 0)
    await acciones.solicitar({ id: 'eliminar', tipo: 'individual', confirmar: false }, { id: 0 }, 0)
    expect(servicio.eliminar.mock.calls[0][0]).toBe(0)
    expect(recargar).toHaveBeenCalledTimes(1)
    expect(actualizarSeleccion).toHaveBeenCalledTimes(1)
  })
})
