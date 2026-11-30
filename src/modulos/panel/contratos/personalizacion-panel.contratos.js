import { z } from 'zod'

export const VERSION_DISTRIBUCION_PANEL = 1
export const COLUMNAS_WIDGET_PANEL = Object.freeze([1, 2, 3, 4, 6, 12])

const WidgetDistribucionSchema = z.object({
  identificador: z.string().min(1).max(120),
  orden: z.number().int().min(0).max(1000),
  visible: z.boolean(),
  dimensiones: z.object({
    columnas: z.number().int().refine((valor) => COLUMNAS_WIDGET_PANEL.includes(valor)),
    filas: z.literal(1),
  }).strict(),
}).strict()

export const DistribucionPanelSchema = z.object({
  version: z.literal(VERSION_DISTRIBUCION_PANEL),
  widgets: z.array(WidgetDistribucionSchema).max(100),
}).strict().superRefine((distribucion, contexto) => {
  const identificadores = new Set()
  for (const [indice, widget] of distribucion.widgets.entries()) {
    if (identificadores.has(widget.identificador)) {
      contexto.addIssue({ code: 'custom', path: ['widgets', indice, 'identificador'], message: 'Identificador de widget duplicado.' })
    }
    identificadores.add(widget.identificador)
  }
})

export function validarDistribucionPanel(distribucion) {
  return DistribucionPanelSchema.safeParse(distribucion)
}
