const secciones = Object.freeze([
  { id: 'general', claveTitulo: 'crm.clientes.formulario.general', orden: 10, columnas: 2 },
  { id: 'contacto', claveTitulo: 'crm.clientes.formulario.contacto', orden: 20, columnas: 2 },
  { id: 'comercial', claveTitulo: 'crm.clientes.formulario.comercial', orden: 30, columnas: 2 },
])
const campo = (id, ruta, clave, seccion = 'general', opciones = {}) => ({ id, ruta, claveEtiqueta: `crm.clientes.campos.${clave}`, tipo: 'texto', seccion, ...opciones })

export function crearConfiguracionFormularioCliente(relaciones, traducir) {
  return {
    columnas: 2, secciones,
    campos: [
      { id: 'tipo-cliente', ruta: 'tipoCliente', claveEtiqueta: 'crm.clientes.campos.tipo', tipo: 'selector', seccion: 'general', valorInicial: 'individual', opciones: [
        { valor: 'individual', etiqueta: traducir('crm.clientes.tipos.individual') },
        { valor: 'corporativo', etiqueta: traducir('crm.clientes.tipos.corporativo') },
      ] },
      campo('nombre', 'nombre', 'nombre', 'general', { columnas: 2, visible: ({ valores }) => valores.tipoCliente === 'individual' }),
      campo('razon-social', 'razonSocial', 'razonSocial', 'general', { columnas: 2, visible: ({ valores }) => valores.tipoCliente === 'corporativo' }),
      { id: 'empresa', ruta: 'empresaComercial', claveEtiqueta: 'crm.clientes.campos.empresa', tipo: 'selector', seccion: 'general', opciones: () => relaciones.opcionesEmpresas.value, deshabilitado: () => !relaciones.disponibleEmpresas.value, propiedades: { permitirLimpiar: true, filtrable: true } },
      campo('categoria', 'categoriaComercial', 'categoria'), campo('estado', 'estado', 'estado'),
      campo('correo', 'datosContacto.correoElectronico', 'correo', 'contacto', { propiedades: { tipo: 'email', autocomplete: 'email' } }),
      campo('telefono', 'datosContacto.telefono', 'telefono', 'contacto', { propiedades: { tipo: 'tel', autocomplete: 'tel' } }),
      campo('pais', 'pais', 'pais', 'contacto'), campo('direccion', 'direccion.linea1', 'direccion', 'contacto', { columnas: 2 }),
      campo('identificacion', 'identificacionFiscal', 'identificacionFiscal', 'comercial'),
      campo('moneda', 'monedaPreferida', 'monedaPreferida', 'comercial', { propiedades: { longitudMaxima: 3 } }),
      campo('ejecutivo', 'ejecutivoResponsable', 'ejecutivo', 'comercial'),
      campo('observaciones', 'observaciones', 'observaciones', 'comercial', { tipo: 'areaTexto', columnas: 2, propiedades: { filas: 4 } }),
    ],
  }
}
