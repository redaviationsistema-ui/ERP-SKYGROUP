import { prioridadesTarea, tiposTarea } from './tareas.configuracion'

export function crearConfiguracionTarea(relaciones, t, modo = 'crear') {
  const grupos = [
    { id: 'general', campos: ['titulo', 'descripcion', 'tipo', 'prioridad'] },
    { id: 'relaciones', campos: ['empresa', 'cliente', 'contacto', 'prospecto', 'oportunidad', 'llamada', 'seguimiento', 'actividad'] },
    { id: 'programacion', campos: ['inicioPrevisto', 'venceEn'] },
    { id: 'asignacion', campos: modo === 'crear' ? ['responsableAsignado'] : [] },
    { id: 'resultado', campos: ['observaciones'] },
  ]
  const definiciones = {
    titulo: { tipo: 'texto', obligatorio: true }, descripcion: { tipo: 'areaTexto', columnas: 2 },
    tipo: { tipo: 'selector', opciones: tiposTarea.map(({ id, clave }) => ({ valor: id, etiqueta: t(clave) })) },
    prioridad: { tipo: 'selector', opciones: prioridadesTarea.map(({ id, clave }) => ({ valor: id, etiqueta: t(clave) })) },
    ...Object.fromEntries([['empresa', 'opcionesEmpresas'], ['cliente', 'opcionesClientes'], ['contacto', 'opcionesContactos'], ['prospecto', 'opcionesProspectos'], ['oportunidad', 'opcionesOportunidades'], ['llamada', 'opcionesLlamadas'], ['seguimiento', 'opcionesSeguimientos'], ['actividad', 'opcionesActividades']].map(([id, key]) => [id, { tipo: 'selector', opciones: () => relaciones[key]?.value ?? [], propiedades: { filtrable: true, permitirLimpiar: true } }])),
    inicioPrevisto: { tipo: 'personalizado' }, venceEn: { tipo: 'personalizado' },
    responsableAsignado: { tipo: 'selector', opciones: () => relaciones.opcionesResponsables.value, propiedades: { filtrable: true, permitirLimpiar: true }, deshabilitado: !relaciones.disponibleResponsables.value },
    observaciones: { tipo: 'areaTexto', columnas: 2 },
  }
  const seccionesActivas = grupos.filter(({ campos }) => campos.length)
  return { columnas: 2, secciones: seccionesActivas.map(({ id }, index) => ({ id, claveTitulo: `crm.tareas.secciones.${id}`, orden: (index + 1) * 10, columnas: 2 })), campos: seccionesActivas.flatMap(({ id, campos }) => campos.map((campo) => ({ id: campo, ruta: campo, claveEtiqueta: `crm.tareas.campos.${campo}`, seccion: id, ...(definiciones[campo] ?? {}) }))) }
}
