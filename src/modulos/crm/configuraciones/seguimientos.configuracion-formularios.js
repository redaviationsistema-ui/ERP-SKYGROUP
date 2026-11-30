import { prioridadesSeguimiento, tiposSeguimiento } from './seguimientos.configuracion'
import { tiposActividad, resultadosActividad } from './actividades.configuracion'

export function crearConfiguracionSeguimiento(relaciones, t, modo = 'crear') {
  return {
    columnas: 2,
    secciones: [
      { id: 'general', claveTitulo: 'crm.seguimientos.secciones.general', orden: 10, columnas: 2 },
      { id: 'relaciones', claveTitulo: 'crm.seguimientos.secciones.relaciones', orden: 20, columnas: 2 },
      { id: 'programacion', claveTitulo: 'crm.seguimientos.secciones.programacion', orden: 30, columnas: 2 },
      { id: 'resultado', claveTitulo: 'crm.seguimientos.secciones.resultado', orden: 40, columnas: 2 },
    ],
    campos: [
      { id: 'asunto', ruta: 'asunto', claveEtiqueta: 'crm.seguimientos.campos.asunto', tipo: 'texto', obligatorio: true, columnas: 2, seccion: 'general' },
      { id: 'descripcion', ruta: 'descripcion', claveEtiqueta: 'crm.seguimientos.campos.descripcion', tipo: 'areaTexto', columnas: 2, seccion: 'general' },
      { id: 'tipo', ruta: 'tipo', claveEtiqueta: 'crm.seguimientos.campos.tipo', tipo: 'selector', seccion: 'general', opciones: tiposSeguimiento.map(({ id, clave }) => ({ valor: id, etiqueta: t(clave) })) },
      { id: 'prioridad', ruta: 'prioridad', claveEtiqueta: 'crm.seguimientos.campos.prioridad', tipo: 'selector', seccion: 'general', opciones: prioridadesSeguimiento.map(({ id, clave }) => ({ valor: id, etiqueta: t(clave) })) },
      ...[['empresa', 'opcionesEmpresas'], ['cliente', 'opcionesClientes'], ['contacto', 'opcionesContactos'], ['prospecto', 'opcionesProspectos'], ['oportunidad', 'opcionesOportunidades'], ['llamada', 'opcionesLlamadas']].map(([id, fuente]) => ({ id, ruta: id, claveEtiqueta: `crm.seguimientos.campos.${id}`, tipo: 'selector', seccion: 'relaciones', opciones: () => relaciones[fuente].value, propiedades: { filtrable: true, permitirLimpiar: true } })),
      { id: 'fechaHoraProgramada', ruta: 'fechaHoraProgramada', claveEtiqueta: 'crm.seguimientos.campos.fechaHoraProgramada', tipo: 'personalizado', seccion: 'programacion' },
      { id: 'proximoSeguimiento', ruta: 'proximoSeguimiento', claveEtiqueta: 'crm.seguimientos.campos.proximoSeguimiento', tipo: 'personalizado', seccion: 'programacion' },
      { id: 'responsable', ruta: 'responsableComercial', claveEtiqueta: 'crm.seguimientos.campos.responsable', tipo: 'selector', seccion: 'programacion', opciones: [], deshabilitado: true },
      ...(modo === 'crear' ? [{ id: 'estado', ruta: 'estado', claveEtiqueta: 'crm.seguimientos.campos.estado', tipo: 'selector', seccion: 'programacion', opciones: ['pendiente', 'programado'].map((id) => ({ valor: id, etiqueta: t(`crm.seguimientos.estados.${id}`) })) }] : []),
      { id: 'observaciones', ruta: 'observaciones', claveEtiqueta: 'crm.seguimientos.campos.observaciones', tipo: 'areaTexto', columnas: 2, seccion: 'resultado' },
    ],
  }
}

export function crearConfiguracionActividad(relaciones, t) {
  return {
    columnas: 2,
    secciones: [
      { id: 'general', claveTitulo: 'crm.actividades.secciones.general', orden: 10, columnas: 2 },
      { id: 'relaciones', claveTitulo: 'crm.actividades.secciones.relaciones', orden: 20, columnas: 2 },
      { id: 'resultado', claveTitulo: 'crm.actividades.secciones.resultado', orden: 30, columnas: 2 },
    ],
    campos: [
      { id: 'tipo', ruta: 'tipo', claveEtiqueta: 'crm.actividades.campos.tipo', tipo: 'selector', seccion: 'general', opciones: tiposActividad.map(({ id, clave }) => ({ valor: id, etiqueta: t(clave) })) },
      { id: 'asunto', ruta: 'asunto', claveEtiqueta: 'crm.actividades.campos.asunto', tipo: 'texto', obligatorio: true, columnas: 2, seccion: 'general' },
      { id: 'descripcion', ruta: 'descripcion', claveEtiqueta: 'crm.actividades.campos.descripcion', tipo: 'areaTexto', columnas: 2, seccion: 'general' },
      { id: 'fechaHora', ruta: 'fechaHora', claveEtiqueta: 'crm.actividades.campos.fechaHora', tipo: 'personalizado', seccion: 'general' },
      ...[['empresa', 'opcionesEmpresas'], ['cliente', 'opcionesClientes'], ['contacto', 'opcionesContactos'], ['prospecto', 'opcionesProspectos'], ['oportunidad', 'opcionesOportunidades'], ['llamada', 'opcionesLlamadas'], ['seguimiento', 'opcionesSeguimientos']].map(([id, fuente]) => ({ id, ruta: id, claveEtiqueta: `crm.actividades.campos.${id}`, tipo: 'selector', seccion: 'relaciones', opciones: () => relaciones[fuente].value, propiedades: { filtrable: true, permitirLimpiar: true } })),
      { id: 'responsable', ruta: 'responsableComercial', claveEtiqueta: 'crm.actividades.campos.responsable', tipo: 'selector', seccion: 'resultado', opciones: [], deshabilitado: true },
      { id: 'resultado', ruta: 'resultado', claveEtiqueta: 'crm.actividades.campos.resultado', tipo: 'selector', seccion: 'resultado', opciones: [{ valor: '', etiqueta: t('crm.actividades.resultados.sinResultado') }, ...resultadosActividad.map(({ id, clave }) => ({ valor: id, etiqueta: t(clave) }))] },
      { id: 'observaciones', ruta: 'observaciones', claveEtiqueta: 'crm.actividades.campos.observaciones', tipo: 'areaTexto', columnas: 2, seccion: 'resultado' },
    ],
  }
}
