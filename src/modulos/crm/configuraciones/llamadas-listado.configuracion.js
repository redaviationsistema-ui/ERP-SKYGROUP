export const llamadasListado = Object.freeze({
  columnas: Object.freeze([
    { identificador: 'asunto', campo: 'asunto', claveTitulo: 'crm.llamadas.campos.asunto', ordenable: true },
    { identificador: 'relacion', campo: 'empresa.nombre', claveTitulo: 'crm.llamadas.campos.relaciones' },
    { identificador: 'direccion', campo: 'direccion', claveTitulo: 'crm.llamadas.campos.direccion' },
    { identificador: 'responsable', campo: 'responsableComercial.nombre', claveTitulo: 'crm.llamadas.campos.responsable' },
    { identificador: 'programacion', campo: 'fechaHoraProgramada', claveTitulo: 'crm.llamadas.campos.programada', ordenable: true },
    { identificador: 'duracion', campo: 'duracionConfirmadaSegundos', claveTitulo: 'crm.llamadas.campos.duracion' },
    { identificador: 'resultado', campo: 'resultado', claveTitulo: 'crm.llamadas.campos.resultado' },
    { identificador: 'estado', campo: 'estado', claveTitulo: 'crm.llamadas.campos.estado' },
  ]),
})
