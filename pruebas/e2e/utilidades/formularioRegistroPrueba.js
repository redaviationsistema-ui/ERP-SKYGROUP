import { z } from 'zod'
import { validarDecimalCanonico, validarFechaCalendario } from '@/compartido/contratos/formularios.contratos'

export const configuracion = {
  secciones: [{ id: 'general', claveTitulo: 'formulario.datosGenerales', columnas: 2 }],
  campos: [
    { id: 'nombre', ruta: 'contacto.nombre', tipo: 'texto', claveEtiqueta: 'formulario.nombre',
      obligatorio: true, valorInicial: '', seccion: 'general' },
    { id: 'cantidad', ruta: 'cantidad', tipo: 'numero', claveEtiqueta: 'tabla.cantidad', valorInicial: 0, seccion: 'general' },
    { id: 'activo', ruta: 'activo', tipo: 'casilla', claveEtiqueta: 'estados.activo', valorInicial: false, seccion: 'general',
      visible: ({ modo }) => modo !== 'crear' },
    { id: 'importe', ruta: 'importe', tipo: 'moneda', claveEtiqueta: 'tabla.importe', valorInicial: null, seccion: 'general',
      propiedades: { moneda: 'USD' }, visible: ({ modo }) => modo !== 'crear' },
    { id: 'fecha', ruta: 'fecha', tipo: 'fecha', claveEtiqueta: 'tabla.fecha', valorInicial: null, seccion: 'general',
      soloLectura: ({ modo }) => modo === 'editar', visible: ({ modo }) => modo !== 'crear' },
  ],
}

export const esquema = z.object({
  contacto: z.object({ nombre: z.string().trim().min(1, 'Introduce un nombre.') }),
  cantidad: z.number().nonnegative(),
  activo: z.boolean(),
  importe: z.string().refine((valor) => validarDecimalCanonico(valor)).nullable(),
  fecha: z.string().refine(validarFechaCalendario).nullable(),
})
