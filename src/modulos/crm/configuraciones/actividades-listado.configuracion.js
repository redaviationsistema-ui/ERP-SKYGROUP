export const actividadesListado = Object.freeze({ columnas: Object.freeze([
  { identificador: 'tipo', campo: 'tipo', claveTitulo: 'crm.actividades.campos.tipo' },
  { identificador: 'asunto', campo: 'asunto', claveTitulo: 'crm.actividades.campos.asunto', ordenable: true },
  { identificador: 'fecha', campo: 'fechaHora', claveTitulo: 'crm.actividades.campos.fechaHora', ordenable: true },
  { identificador: 'relacion', campo: 'empresa.nombre', claveTitulo: 'crm.actividades.campos.relacion' },
  { identificador: 'resultado', campo: 'resultado', claveTitulo: 'crm.actividades.campos.resultado' },
  { identificador: 'estado', campo: 'estado', claveTitulo: 'crm.actividades.campos.estado' },
]) })
