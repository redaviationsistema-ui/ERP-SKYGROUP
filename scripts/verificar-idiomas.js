import { readFileSync } from 'node:fs'

const cargarDiccionario = (archivo) => {
  const ruta = new URL(`../src/idiomas/${archivo}`, import.meta.url)
  return JSON.parse(readFileSync(ruta, 'utf8'))
}

function obtenerClaves(objeto, prefijo = '', resultado = new Map()) {
  for (const [clave, valor] of Object.entries(objeto)) {
    const ruta = prefijo ? `${prefijo}.${clave}` : clave
    if (valor !== null && typeof valor === 'object' && !Array.isArray(valor)) {
      resultado.set(ruta, { tipo: 'objeto', valor: null })
      obtenerClaves(valor, ruta, resultado)
    } else {
      resultado.set(ruta, { tipo: Array.isArray(valor) ? 'arreglo' : typeof valor, valor })
    }
  }
  return resultado
}

function obtenerInterpolaciones(texto) {
  return [...new Set([...texto.matchAll(/\{(\w+)\}/g)].map((coincidencia) => coincidencia[1]))].sort()
}

function obtenerVariantes(texto) {
  return texto.split('|').map((parte) => parte.trim())
}

function validarDiccionarios() {
  const espanol = cargarDiccionario('es-MX.json')
  const ingles = cargarDiccionario('en-US.json')
  const clavesEspanol = obtenerClaves(espanol)
  const clavesIngles = obtenerClaves(ingles)
  const errores = []

  for (const [clave, entrada] of clavesEspanol) {
    if (!clavesIngles.has(clave)) {
      errores.push(`Falta en inglés: ${clave}`)
      continue
    }
    const traduccion = clavesIngles.get(clave)
    if (entrada.tipo !== traduccion.tipo) {
      errores.push(`Estructura incompatible: ${clave}`)
      continue
    }
    if (entrada.tipo === 'objeto') continue
    if (entrada.tipo !== 'string') {
      errores.push(`Tipo de traducción inválido: ${clave}`)
      continue
    }
    if (!entrada.valor.trim()) errores.push(`Traducción española vacía: ${clave}`)
    if (!traduccion.valor.trim()) errores.push(`Traducción inglesa vacía: ${clave}`)
    const parametrosEspanol = obtenerInterpolaciones(entrada.valor)
    const parametrosIngles = obtenerInterpolaciones(traduccion.valor)
    if (JSON.stringify(parametrosEspanol) !== JSON.stringify(parametrosIngles)) {
      errores.push(`Interpolaciones incompatibles: ${clave}`)
    }
    const variantesEspanol = obtenerVariantes(entrada.valor)
    const variantesIngles = obtenerVariantes(traduccion.valor)
    if (variantesEspanol.length !== variantesIngles.length) {
      errores.push(`Variantes de pluralización incompatibles: ${clave}`)
    } else {
      variantesEspanol.forEach((variante, indice) => {
        const varianteIngles = variantesIngles[indice]
        if (!variante || !varianteIngles) errores.push(`Variante vacía: ${clave} (${indice + 1})`)
        if (JSON.stringify(obtenerInterpolaciones(variante)) !== JSON.stringify(obtenerInterpolaciones(varianteIngles))) {
          errores.push(`Interpolaciones incompatibles en variante: ${clave} (${indice + 1})`)
        }
      })
    }
  }
  for (const clave of clavesIngles.keys()) {
    if (!clavesEspanol.has(clave)) errores.push(`Falta en español: ${clave}`)
  }

  const modulosRequeridos = ['autenticacion', 'panel', 'crm', 'ventas', 'inventario', 'compras', 'finanzas', 'facturacion', 'recursosHumanos', 'proyectos', 'activos', 'documentacion', 'reportes', 'administracion', 'configuracion', 'plataforma', 'pdf']
  for (const modulo of modulosRequeridos) {
    const clave = `modulos.${modulo}`
    for (const [idioma, claves] of [['es-MX', clavesEspanol], ['en-US', clavesIngles]]) {
      const entrada = claves.get(clave)
      if (entrada?.tipo !== 'string' || !entrada.valor.trim()) errores.push(`Módulo ausente o inválido en ${idioma}: ${modulo}`)
    }
  }

  const contarTraducciones = (claves) => [...claves.values()].filter((entrada) => entrada.tipo === 'string').length
  console.log('=== VERIFICACIÓN DE IDIOMAS ===')
  console.log(`Traducciones es-MX: ${contarTraducciones(clavesEspanol)}`)
  console.log(`Traducciones en-US: ${contarTraducciones(clavesIngles)}`)
  console.log(`Errores encontrados: ${errores.length}`)
  if (errores.length) {
    errores.forEach((error) => console.error(`- ${error}`))
    process.exitCode = 1
    return
  }
  console.log('Paridad de claves: CORRECTA')
  console.log('Interpolaciones comprobadas: CORRECTAS')
  console.log('Variantes de pluralización: CORRECTAS')
  console.log('Traducciones vacías: NINGUNA')
  console.log('Claves de módulos requeridas: 17/17')
  console.log('RESULTADO: APROBADO')
}

try {
  validarDiccionarios()
} catch (error) {
  console.error('Error al verificar los diccionarios:', error.message)
  process.exitCode = 1
}
