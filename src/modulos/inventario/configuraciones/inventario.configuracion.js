const consulta = ['consultar']
const mantenimiento = [...consulta, 'crear', 'editar', 'desactivar']
const registro = [...consulta, 'registrar']

// Las áreas separan las referencias técnicas, las existencias físicas, los precios y la trazabilidad.
const categorias = [
  ['catalogo', 'catalogoTecnico', mantenimiento, ['partes', 'motores', 'componentes', 'partes-alternativas']],
  ['informacionTecnica', 'catalogoTecnico', mantenimiento, ['fabricantes', 'modelos-aeronaves', 'modelos-motores', 'compatibilidad']],
  ['certificaciones', 'certificacionYTrazabilidad', mantenimiento, ['condiciones', 'certificaciones', 'documentacion-tecnica']],
  ['precios', 'informacionComercial', mantenimiento, ['precios', 'modalidades-comerciales', 'core-value']],
  ['almacenes', 'existenciasFisicas', mantenimiento, ['almacenes', 'ubicaciones']],
  ['almacenes', 'existenciasFisicas', consulta, ['existencias']],
  ['almacenes', 'existenciasFisicas', [...consulta, 'crear', 'cancelar'], ['reservas']],
  ['movimientos', 'certificacionYTrazabilidad', registro, ['entradas', 'salidas', 'transferencias', 'ajustes']],
  ['analisis', 'certificacionYTrazabilidad', consulta, ['historial', 'trazabilidad', 'reportes']],
]

export const GRUPOS_INVENTARIO = Object.freeze([...new Set(categorias.map(([grupo]) => grupo))])

export const SECCIONES_INVENTARIO = Object.freeze(categorias.flatMap(([grupo, area, operaciones, recursos]) =>
  recursos.map((id) => Object.freeze({
    id,
    grupo,
    area,
    claveTitulo: `inventario.secciones.${id}`,
    nombreRuta: `inventario-${id}`,
    permisos: Object.freeze(Object.fromEntries(operaciones.map((operacion) =>
      [operacion, `inventario.${id}.${operacion}`]))),
  }))))

export const REQUISITOS_INVENTARIO = Object.freeze({
  permiso: 'inventario.consultar',
  alcanceEmpresarial: 'sucursal',
})

export const INDICADORES_INVENTARIO = Object.freeze([
  { id: 'catalogo', icono: 'inventario', recursos: ['partes', 'motores', 'componentes', 'partes-alternativas'] },
  { id: 'existencias', icono: 'inventario', recursos: ['existencias'] },
  { id: 'disponibilidad', icono: 'acciones.consultar', recursos: ['existencias'] },
  { id: 'reservas', icono: 'indicadores.solicitudes', recursos: ['reservas'] },
  { id: 'certificaciones', icono: 'documentacion', recursos: ['certificaciones', 'documentacion-tecnica', 'condiciones'] },
  { id: 'almacenes', icono: 'inventario', recursos: ['almacenes', 'ubicaciones'] },
  { id: 'movimientos', icono: 'estados.pendiente', recursos: ['entradas', 'salidas', 'transferencias', 'ajustes'] },
])
