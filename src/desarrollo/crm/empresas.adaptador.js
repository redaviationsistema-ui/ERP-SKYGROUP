import { EmpresaLecturaSchema } from '@/modulos/crm/contratos/empresas.contratos'
import { EmpresaCreacionSchema } from '@/modulos/crm/contratos/empresas.contratos'
import { registrarMutacionComercial } from './historial-comercial.demostracion'

const datosIniciales = [
  { id: 'demo-empresa-1', razonSocial: 'Comercial Horizonte de Demostración', nombreComercial: 'Horizonte Demo', identificacionFiscal: 'DEMO-001', pais: 'MX', sectorEmpresarial: 'Servicios', estado: 'activa', correoElectronico: 'contacto@horizonte-demo.invalid', telefono: '+52 55 0000 0001', sitioWeb: 'https://horizonte-demo.invalid', direccion: { linea1: 'Avenida de Prueba 100', localidad: 'Ciudad de México', region: 'Ciudad de México', codigoPostal: '00000', pais: 'MX' }, responsableComercial: 'Equipo local de demostración', observaciones: 'Registro ficticio para pruebas locales.' },
  { id: 'demo-empresa-2', razonSocial: 'Industrias Muestra del Norte', nombreComercial: 'Muestra Norte', identificacionFiscal: 'DEMO-002', pais: 'US', sectorEmpresarial: 'Manufactura', estado: 'prospecto', correoElectronico: 'ventas@muestra-norte.invalid', telefono: '+1 000 000 0002', sitioWeb: null, direccion: { linea1: 'Calle Ejemplo 20', localidad: 'Ciudad de Prueba', region: 'Región Demo', codigoPostal: null, pais: 'US' }, responsableComercial: 'Equipo local de demostración', observaciones: null },
  { id: 'demo-empresa-3', razonSocial: 'Servicios Modelo del Centro', nombreComercial: 'Modelo Centro', identificacionFiscal: null, pais: 'MX', sectorEmpresarial: 'Tecnología', estado: 'inactiva', correoElectronico: null, telefono: null, sitioWeb: null, direccion: { linea1: null, localidad: 'Localidad Demo', region: null, codigoPostal: null, pais: 'MX' }, responsableComercial: null, observaciones: null },
].map((registro) => EmpresaLecturaSchema.parse(registro))
const almacenes = new Map()
const secuencias = new Map()
const instanteDemo = '2026-01-15T12:00:00.000Z'
const identificarContexto = (contexto) => typeof contexto === 'object' && contexto !== null ? contexto.empresaId : contexto
function obtener(contexto) {
  if (contexto == null) throw new Error('Se requiere un contexto activo para la demostración local.')
  const clave = String(identificarContexto(contexto))
  if (!almacenes.has(clave)) almacenes.set(clave, datosIniciales.map((registro) => structuredClone(registro)))
  return almacenes.get(clave)
}
function revisar(signal) { if (signal?.aborted) { const error = new Error('Operación local cancelada.'); error.name = 'AbortError'; throw error } }
function noEncontrado() { return Object.assign(new Error('El registro no existe en la demostración local.'), { api: { tipo: 'noEncontrado', estado: 404, claveMensaje: 'errores.api.noEncontrado' } }) }

export const empresasDemostracionAdaptador = Object.freeze({
  async listar(contexto, parametros = {}, { signal } = {}) {
    revisar(signal)
    let registros = obtener(contexto).filter((registro) => {
      const busqueda = String(parametros.search ?? '').toLocaleLowerCase()
      return (!busqueda || `${registro.razonSocial} ${registro.nombreComercial ?? ''}`.toLocaleLowerCase().includes(busqueda))
        && Object.entries(parametros.filter ?? {}).every(([clave, valor]) => String(registro[clave] ?? '').toLocaleLowerCase() === String(valor).toLocaleLowerCase())
    })
    for (const parte of String(parametros.sort ?? '').split(',').filter(Boolean).reverse()) {
      const descendente = parte.startsWith('-')
      const campo = descendente ? parte.slice(1) : parte
      registros = [...registros].sort((a, b) => String(a[campo] ?? '').localeCompare(String(b[campo] ?? ''), 'es', { sensitivity: 'base' }) * (descendente ? -1 : 1))
    }
    const porPagina = Math.max(1, Math.min(Number(parametros.per_page) || 25, 100))
    const total = registros.length
    const ultimaPagina = Math.max(1, Math.ceil(total / porPagina))
    const paginaActual = Math.min(Math.max(1, Number(parametros.page) || 1), ultimaPagina)
    const datos = registros.slice((paginaActual - 1) * porPagina, paginaActual * porPagina)
    revisar(signal)
    return { datos, estado: 200, paginacion: { tipo: 'completa', paginaActual, porPagina, total, ultimaPagina, tieneAnterior: paginaActual > 1, tieneSiguiente: paginaActual < ultimaPagina, desde: total ? (paginaActual - 1) * porPagina + 1 : 0, hasta: Math.min(paginaActual * porPagina, total) } }
  },
  async consultar(contexto, id, { signal } = {}) { revisar(signal); const dato = obtener(contexto).find((registro) => String(registro.id) === String(id)); if (!dato) throw noEncontrado(); return { datos: structuredClone(dato), estado: 200 } },
  async crear(contexto, datos, { signal } = {}) {
    revisar(signal)
    const validos = EmpresaCreacionSchema.parse(datos)
    const clave = String(identificarContexto(contexto))
    const id = (secuencias.get(clave) ?? 3) + 1
    secuencias.set(clave, id)
    const registro = EmpresaLecturaSchema.parse({ ...validos, id: `demo-empresa-${id}`, metadatos: { creadoEn: instanteDemo, actualizadoEn: instanteDemo } })
    obtener(contexto).push(registro)
    registrarMutacionComercial(contexto, 'empresas', null, registro, 'registroCreado')
    return { datos: structuredClone(registro), estado: 201 }
  },
  async actualizar(contexto, id, datos, { signal } = {}) {
    revisar(signal)
    const registros = obtener(contexto)
    const indice = registros.findIndex((registro) => String(registro.id) === String(id))
    if (indice < 0) throw noEncontrado()
    const anterior = registros[indice]
    const registro = EmpresaLecturaSchema.parse({ ...registros[indice], ...datos, id: registros[indice].id, metadatos: { ...registros[indice].metadatos, actualizadoEn: instanteDemo } })
    registros[indice] = registro
    registrarMutacionComercial(contexto, 'empresas', anterior, registro)
    return { datos: structuredClone(registro), estado: 200 }
  },
})
