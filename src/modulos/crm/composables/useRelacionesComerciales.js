import { computed, onMounted, ref, watch } from 'vue'
import { useEmpresas } from './useEmpresas'
import { useClientes } from './useClientes'
import { useProspectos } from './useProspectos'
import { useContactos } from './useContactos'
import { useOportunidades } from './useOportunidades'
import { useLlamadas } from './useLlamadas'
import { useSeguimientos } from './useSeguimientos'
import { useActividades } from './useActividades'
import { useEstadoCrm } from './useEstadoCrm'
import { servicioEmpresas, servicioClientes, servicioProspectos, servicioContactos, servicioOportunidades, servicioLlamadas, servicioSeguimientos, servicioActividades, servicioTareas } from '../servicios'

function opciones(registros, nombre) {
  return registros.map((registro) => ({ valor: String(registro.id), etiqueta: registro[nombre] ?? registro.razonSocial ?? registro.nombre ?? String(registro.id) }))
}

/** Consultas limitadas y contextuales para relaciones; el motor común cancela e invalida respuestas obsoletas. */
export function useRelacionesComerciales({ incluirEmpresas = true, incluirClientes = true, incluirProspectos = false, incluirContactos = false, incluirOportunidades = false, incluirLlamadas = false, incluirSeguimientos = false, incluirActividades = false, incluirResponsables = false } = {}) {
  const { sesion, demostracion } = useEstadoCrm()
  const empresas = useEmpresas({ porPagina: 10, tamanosPermitidos: [10] })
  const clientes = useClientes({ porPagina: 10, tamanosPermitidos: [10] })
  const prospectos = useProspectos({ porPagina: 10, tamanosPermitidos: [10] })
  const contactos = useContactos({ porPagina: 10, tamanosPermitidos: [10] })
  const oportunidades = useOportunidades({ porPagina: 10, tamanosPermitidos: [10] })
  const llamadas = useLlamadas({ porPagina: 10, tamanosPermitidos: [10] })
  const seguimientos = useSeguimientos({ porPagina: 10, tamanosPermitidos: [10] })
  const actividades = useActividades({ porPagina: 10, tamanosPermitidos: [10] })
  const responsables = ref([])
  const puedeConsultarEmpresas = computed(() => demostracion.value || servicioEmpresas.disponible)
  const puedeConsultarClientes = computed(() => demostracion.value || servicioClientes.disponible)
  const puedeConsultarProspectos = computed(() => demostracion.value || servicioProspectos.disponible)
  const puedeConsultarContactos = computed(() => demostracion.value || servicioContactos.disponible)
  const puedeConsultarOportunidades = computed(() => demostracion.value || servicioOportunidades.disponible)
  const puedeConsultarLlamadas = computed(() => demostracion.value || servicioLlamadas.disponible)
  const puedeConsultarSeguimientos = computed(() => demostracion.value || servicioSeguimientos.disponible)
  const puedeConsultarActividades = computed(() => demostracion.value || servicioActividades.disponible)
  const puedeConsultarResponsables = computed(() => demostracion.value && servicioTareas.disponible === false)

  async function cargar() {
    const operaciones = []
    if (incluirEmpresas && puedeConsultarEmpresas.value) operaciones.push(empresas.cargar().catch(() => undefined))
    if (incluirClientes && puedeConsultarClientes.value) operaciones.push(clientes.cargar().catch(() => undefined))
    if (incluirProspectos && puedeConsultarProspectos.value) operaciones.push(prospectos.cargar().catch(() => undefined))
    if (incluirContactos && puedeConsultarContactos.value) operaciones.push(contactos.cargar().catch(() => undefined))
    if (incluirOportunidades && puedeConsultarOportunidades.value) operaciones.push(oportunidades.cargar().catch(() => undefined))
    if (incluirLlamadas && puedeConsultarLlamadas.value) operaciones.push(llamadas.cargar().catch(() => undefined))
    if (incluirSeguimientos && puedeConsultarSeguimientos.value) operaciones.push(seguimientos.cargar().catch(() => undefined))
    if (incluirActividades && puedeConsultarActividades.value) operaciones.push(actividades.cargar().catch(() => undefined))
    if (incluirResponsables && puedeConsultarResponsables.value) operaciones.push(servicioTareas.listarResponsables().then(({ datos }) => { responsables.value = datos }).catch(() => { responsables.value = [] }))
    await Promise.all(operaciones)
  }

  onMounted(cargar)
  watch(() => sesion.contextoEmpresarial.value?.empresaId, (actual, anterior) => {
    if (actual !== anterior) void cargar()
  })

  return {
    empresas,
    clientes,
    prospectos,
    opcionesEmpresas: computed(() => opciones(empresas.coleccion.registros.value, 'nombreComercial')),
    opcionesClientes: computed(() => opciones(clientes.coleccion.registros.value, 'razonSocial')),
    opcionesProspectos: computed(() => opciones(prospectos.coleccion.registros.value, 'nombre')),
    opcionesContactos: computed(() => contactos.coleccion.registros.value.map((registro) => ({ valor: String(registro.id), etiqueta: [registro.nombre, registro.apellidos].filter(Boolean).join(' ') || String(registro.id) }))),
    opcionesOportunidades: computed(() => opciones(oportunidades.coleccion.registros.value, 'titulo')),
    opcionesLlamadas: computed(() => opciones(llamadas.coleccion.registros.value, 'asunto')),
    opcionesSeguimientos: computed(() => opciones(seguimientos.coleccion.registros.value, 'asunto')),
    opcionesActividades: computed(() => opciones(actividades.coleccion.registros.value, 'asunto')),
    opcionesResponsables: computed(() => responsables.value.map(({ id, nombre }) => ({ valor: id, etiqueta: nombre }))),
    disponibleResponsables: puedeConsultarResponsables,
    cargandoEmpresas: empresas.coleccion.cargando,
    cargandoClientes: clientes.coleccion.cargando,
    cargandoProspectos: prospectos.coleccion.cargando,
    cargandoContactos: contactos.coleccion.cargando,
    cargandoOportunidades: oportunidades.coleccion.cargando,
    disponibleEmpresas: puedeConsultarEmpresas,
    disponibleClientes: puedeConsultarClientes,
    disponibleProspectos: puedeConsultarProspectos,
    disponibleContactos: puedeConsultarContactos,
    disponibleOportunidades: puedeConsultarOportunidades,
    cargar,
  }
}
