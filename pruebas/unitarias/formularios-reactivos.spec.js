// @vitest-environment jsdom
import { effectScope, defineComponent, h, nextTick, ref } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import { z } from 'zod'
import PrimeVue from 'primevue/config'
import { useFormulario } from '@/compartido/composables/useFormulario'
import { useFormularioRecurso } from '@/compartido/composables/useFormularioRecurso'
import { useCambiosFormulario } from '@/compartido/composables/useCambiosFormulario'
import { useErroresFormulario } from '@/compartido/composables/useErroresFormulario'
import { crearServicioRecurso } from '@/servicios/recursos'
import DialogoFormulario from '@/compartido/componentes/interacciones/DialogoFormulario.vue'
import EntradaTexto from '@/compartido/componentes/formularios/EntradaTexto.vue'
import { crearI18nPrueba } from '../utilidades/crearI18nPrueba'
import { montarComponente } from '../utilidades/montarComponente'
import { crearErrorApiSimulado, crearSolicitudSimulada } from '../utilidades/solicitudSimulada'

let simulacion
const servicio = () => crearServicioRecurso({ recurso: 'registros' })
function simular(...respuestas) {
  simulacion = crearSolicitudSimulada({ respuestas })
  return simulacion.solicitudes
}

afterEach(() => simulacion?.restaurar())

function diferir() {
  let resolver
  const promesa = new Promise((resolve) => { resolver = resolve })
  return { promesa, resolver }
}

it('copia valores, admite arreglos y conserva valores falsos y archivos', () => {
  const archivo = new Blob(['contenido'])
  const iniciales = { lista: [{ cantidad: 0, confirmado: false, nota: null }], archivo }
  const formulario = useFormulario({ valoresIniciales: iniciales })
  const otro = useFormulario({ valoresIniciales: iniciales })
  formulario.establecerValor('lista.0.nota', '')
  formulario.tocarCampo('lista.0.nota')
  expect(formulario.obtenerValor('lista.0.cantidad')).toBe(0)
  expect(formulario.obtenerValor('lista.0.confirmado')).toBe(false)
  expect(formulario.obtenerValor('lista.0.nota')).toBe('')
  expect(otro.obtenerValor('lista.0.nota')).toBeNull()
  expect(iniciales.lista[0].nota).toBeNull()
  expect(formulario.obtenerDatos().archivo).toBe(archivo)
  expect(formulario.camposTocados.value).toEqual(['lista.0.nota'])
  expect(formulario.camposModificados.value).toEqual(['lista.0.nota'])
  formulario.establecerValor('lista.0.nota', null)
  expect(formulario.modificado.value).toBe(false)
  formulario.restablecer()
  expect(formulario.camposTocados.value).toEqual([])
})

it('rechaza rutas peligrosas, campos ausentes y la longitud interna de arreglos', () => {
  const formulario = useFormulario({ valoresIniciales: { lista: [{}] } })
  for (const ruta of ['__proto__.prueba', 'constructor.prototype.prueba', 'lista..0', 'lista.3.valor', 'lista.length']) {
    expect(() => formulario.establecerValor(ruta, true)).toThrow(TypeError)
  }
  expect(() => formulario.obtenerValor('lista.0.prototype')).toThrow(TypeError)
  expect(() => formulario.establecerValores(JSON.parse('{"__proto__":{"prueba":true}}'))).toThrow(TypeError)
  expect({}.prueba).toBeUndefined()
  expect(formulario.obtenerValor('lista.0.ausente')).toBeUndefined()
})

it('compara sin depender del orden de propiedades y distingue altas, bajas y cambios de tipo', () => {
  const datos = ref({ clave: '0', lista: [0], eliminado: false })
  const cambios = useCambiosFormulario(datos)
  datos.value = { eliminado: false, lista: [0], clave: '0' }
  expect(cambios.modificado.value).toBe(false)
  datos.value = { clave: 0, lista: [0, 1], añadido: null }
  expect(cambios.obtenerCambios()).toEqual([
    { ruta: 'clave', tipo: 'modificado', anterior: '0', valor: 0 },
    { ruta: 'lista', tipo: 'modificado', anterior: [0], valor: [0, 1] },
    { ruta: 'eliminado', tipo: 'eliminado', anterior: false },
    { ruta: 'añadido', tipo: 'agregado', valor: null },
  ])
  expect(cambios.tieneCambio('lista.1')).toBe(true)
  cambios.restablecerCambios()
  expect(cambios.modificado.value).toBe(false)
})

it('valida dependencias, errores generales y rutas anidadas, y separa transformaciones', async () => {
  const esquema = z.object({
    nombre: z.string().trim().min(2, 'Nombre breve'),
    lista: z.array(z.object({ clave: z.string().min(1, 'Clave requerida') })),
  }).superRefine((datos, contexto) => {
    if (datos.nombre !== datos.lista[0]?.clave) contexto.addIssue({ code: 'custom', message: 'Los valores deben coincidir' })
  })
  const formulario = useFormulario({ valoresIniciales: { nombre: '  a  ', lista: [{ clave: '' }] }, esquema })
  const parcial = await formulario.validarCampo('lista.0.clave')
  expect(parcial.errores).toMatchObject({ 'lista.0.clave': ['Clave requerida'], '': ['Los valores deben coincidir'] })
  expect(formulario.valido.value).toBe(false)
  await formulario.validar()
  expect(formulario.obtenerErroresCampo('nombre')).toEqual(['Nombre breve'])
  formulario.establecerValores({ nombre: '  abc  ', lista: [{ clave: 'abc' }] })
  expect((await formulario.validar()).datos.nombre).toBe('abc')
  expect(formulario.obtenerValor('nombre')).toBe('  abc  ')
  expect(formulario.valido.value).toBe(true)
})

it('descarta una validación asíncrona obsoleta y aplica las políticas de campo explícitas', async () => {
  const anterior = diferir()
  const esquema = z.object({ clave: z.string().refine(async (dato) => dato === 'viejo' ? anterior.promesa : true, 'Inválido') })
  const formulario = useFormulario({ valoresIniciales: { clave: 'viejo' }, esquema, politicaValidacion: 'alSalir' })
  const validacion = formulario.tocarCampo('clave')
  expect(formulario.validando.value).toBe(true)
  formulario.establecerValor('clave', 'nuevo')
  await formulario.tocarCampo('clave')
  anterior.resolver(false)
  expect(await validacion).toEqual({ obsoleta: true })
  expect(formulario.errores.value).toEqual({})
  const alCambiar = useFormulario({ valoresIniciales: { clave: 'a' }, esquema: z.object({ clave: z.string().min(2, 'Breve') }), politicaValidacion: 'alCambiar' })
  await alCambiar.establecerValor('clave', '')
  expect(alCambiar.obtenerPrimerError()).toBe('Breve')
})

it('conserva errores 422 múltiples y limpia solo los campos relacionados', () => {
  const formulario = useFormulario({ valoresIniciales: { datos: [{ nombre: '' }], externo: '' } })
  const error = { response: { status: 422, data: { errors: { 'datos.0.nombre': ['A', 'B'], externo: ['C'] }, message: 'detalle técnico' } } }
  expect(formulario.aplicarErroresServidor(error)).toBe(true)
  expect(formulario.obtenerErroresCampo('datos.0.nombre')).toEqual(['A', 'B'])
  formulario.establecerValor('datos.0.nombre', 'Nuevo')
  expect(formulario.errores.value).toEqual({ externo: ['C'] })
  const errores = useErroresFormulario()
  errores.establecerErrorCampo('', 'Resumen', 'general')
  expect(errores.erroresGenerales.value).toEqual(['Resumen'])
})

it('crea explícitamente, rechaza una validación inválida y conserva valores ante 422', async () => {
  const solicitudes = simular({ estado: 422, cuerpo: { errors: { nombre: ['Ocupado'] } } }, { estado: 201, cuerpo: { id: 8 } })
  const recurso = useFormularioRecurso(servicio(), { valoresIniciales: { nombre: '' }, esquema: z.object({ nombre: z.string().min(1) }) })
  recurso.iniciarCreacion()
  await recurso.guardar()
  expect(solicitudes).toHaveLength(0)
  recurso.formulario.establecerValor('nombre', 'Prueba')
  await recurso.guardar()
  expect(recurso.erroresCampos.value.nombre).toEqual(['Ocupado'])
  expect(recurso.formulario.obtenerValor('nombre')).toBe('Prueba')
  await recurso.guardar()
  expect(recurso.resultado.value.estado).toBe(201)
  expect(recurso.formulario.modificado.value).toBe(false)
  expect(solicitudes.map(({ metodo }) => metodo)).toEqual(['POST', 'POST'])
})

it.each(['put', 'patch'])('edita el identificador cero mediante %s y descarta escrituras en consulta', async (metodoEdicion) => {
  const solicitudes = simular({ cuerpo: { nombre: 'Original', adicional: true } }, { estado: 204, cuerpo: '' }, { cuerpo: { nombre: 'Nuevo' } })
  const recurso = useFormularioRecurso(servicio(), {
    metodoEdicion,
    adaptarRegistro: ({ nombre }) => ({ nombre }),
    ...(metodoEdicion === 'patch' ? { construirPayload: ({ cambios }) => Object.fromEntries(cambios.map(({ ruta, valor }) => [ruta, valor])) } : {}),
  })
  await recurso.iniciarEdicion(0)
  recurso.formulario.establecerValor('nombre', 'Nuevo')
  await recurso.guardar()
  expect(recurso.identificador.value).toBe(0)
  expect(recurso.resultado.value).toMatchObject({ estado: 204, datos: null })
  expect(JSON.parse(solicitudes[1].cuerpo)).toEqual({ nombre: 'Nuevo' })
  expect(solicitudes[1].metodo).toBe(metodoEdicion.toUpperCase())
  await recurso.iniciarConsulta(0)
  await recurso.guardar()
  expect(solicitudes).toHaveLength(3)
})

it('bloquea antes de validar y no envía una versión editada durante la validación', async () => {
  const validacion = diferir()
  const crear = vi.fn()
  const recurso = useFormularioRecurso({ crear }, {
    valoresIniciales: { nombre: 'A' },
    esquema: z.object({ nombre: z.string().refine(() => validacion.promesa) }),
  })
  const envio = recurso.guardar()
  expect(recurso.guardando.value).toBe(true)
  await recurso.guardar()
  recurso.formulario.establecerValor('nombre', 'B')
  validacion.resolver(true)
  await envio
  expect(crear).not.toHaveBeenCalled()
})

it('conserva modificaciones posteriores al envío y usa la línea base confirmada', async () => {
  const respuesta = diferir()
  const enviada = diferir()
  const crear = vi.fn((datos) => { enviada.resolver(datos); return respuesta.promesa })
  const recurso = useFormularioRecurso({ crear }, {
    valoresIniciales: { nombre: 'Inicial' }, adaptarRegistro: ({ nombre }) => ({ nombre }), politicaLineaBase: 'servidor',
  })
  recurso.formulario.establecerValor('nombre', 'Enviado')
  const guardado = recurso.guardar()
  expect(await enviada.promesa).toEqual({ nombre: 'Enviado' })
  recurso.formulario.establecerValor('nombre', 'Posterior')
  respuesta.resolver({ estado: 201, datos: { nombre: 'Confirmado' } })
  await guardado
  expect(recurso.formulario.valoresIniciales.value.nombre).toBe('Confirmado')
  expect(recurso.formulario.obtenerValor('nombre')).toBe('Posterior')
  expect(recurso.formulario.modificado.value).toBe(true)
})

it('distingue conflictos, timeout y cancelación sin borrar el formulario', async () => {
  const solicitudes = simular({ estado: 409 }, crearErrorApiSimulado('tiempo'), crearErrorApiSimulado('cancelacion'))
  const recurso = useFormularioRecurso(servicio(), { valoresIniciales: { nombre: 'Prueba' } })
  await recurso.guardar()
  expect(recurso.error.value.estado).toBe(409)
  await recurso.guardar()
  expect(recurso.incertidumbre.value).toBe(true)
  await recurso.guardar()
  expect(recurso.incertidumbre.value).toBe(true)
  expect(recurso.resultado.value).toBeNull()
  expect(recurso.formulario.obtenerValor('nombre')).toBe('Prueba')
  expect(solicitudes).toHaveLength(3)
})

it('cancela una escritura al desmontar e ignora su respuesta tardía', async () => {
  const respuesta = diferir()
  const enviada = diferir()
  const ambito = effectScope()
  const recurso = ambito.run(() => useFormularioRecurso({
    crear: (_, { signal }) => { enviada.resolver(signal); return respuesta.promesa },
  }))
  const guardado = recurso.guardar()
  const signal = await enviada.promesa
  ambito.stop()
  expect(signal.aborted).toBe(true)
  respuesta.resolver({ estado: 201 })
  expect(await guardado).toBeUndefined()
  expect(recurso.resultado.value).toBeNull()
})

it('conecta errores 422 reactivos después de enviar y descarte con el diálogo existente', async () => {
  const solicitudes = simular({ estado: 422, cuerpo: { errors: { nombre: ['Disponible en otro registro'] } } })
  let recurso
  const prueba = defineComponent({
    setup() {
      recurso = useFormularioRecurso(servicio(), { valoresIniciales: { nombre: '' } })
      const abierto = ref(true)
      const formulario = recurso.formulario
      return () => h(DialogoFormulario, {
        modelValue: abierto.value, 'onUpdate:modelValue': (valor) => { abierto.value = valor },
        modificado: formulario.modificado.value, guardando: recurso.guardando.value, errores: recurso.erroresCampos.value,
        onDescartar: recurso.restablecer, onGuardar: () => recurso.guardar(),
      }, {
        default: () => h(EntradaTexto, {
          nombreCampo: 'nombre', etiqueta: 'Nombre', modelValue: formulario.valores.value.nombre,
          'onUpdate:modelValue': (valor) => formulario.establecerValor('nombre', valor), error: formulario.errores.value,
        }),
      })
    },
  })
  const { desmontar } = await montarComponente(prueba, {
    attachTo: document.body, internacionalizacion: crearI18nPrueba(), complementos: [PrimeVue],
  })
  recurso.formulario.establecerValor('nombre', 'Prueba')
  await nextTick()
  document.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  await expect.poll(() => document.querySelector('input').getAttribute('aria-invalid')).toBe('true')
  expect(solicitudes).toHaveLength(1)
  document.querySelector('button[aria-label="Cerrar"]').click()
  await nextTick()
  expect(document.body.textContent).toContain('¿Descartar los cambios?')
  desmontar()
})
