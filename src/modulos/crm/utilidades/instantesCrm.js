function partesDeInstante(instante, zonaHoraria) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: zonaHoraria,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(instante)
  return Object.fromEntries(partes.filter(({ type }) => type !== 'literal').map(({ type, value }) => [type, Number(value)]))
}

export function presentarInstanteLocal(valor, zonaHoraria) {
  if (!valor || !zonaHoraria) return ''
  const instante = new Date(valor)
  if (Number.isNaN(instante.getTime())) return ''
  const partes = partesDeInstante(instante, zonaHoraria)
  const dos = (numero) => String(numero).padStart(2, '0')
  return `${String(partes.year).padStart(4, '0')}-${dos(partes.month)}-${dos(partes.day)}T${dos(partes.hour)}:${dos(partes.minute)}`
}

export function convertirInstanteLocal(valor, zonaHoraria) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(valor) || !zonaHoraria) throw new TypeError('La fecha y hora local o la zona horaria empresarial no son válidas.')
  const [fecha, hora] = valor.split('T')
  const [anio, mes, dia] = fecha.split('-').map(Number)
  const [horaLocal, minuto] = hora.split(':').map(Number)
  const destino = Date.UTC(anio, mes - 1, dia, horaLocal, minuto)
  let estimado = destino
  for (let intento = 0; intento < 4; intento += 1) {
    const representado = partesDeInstante(new Date(estimado), zonaHoraria)
    const utcRepresentado = Date.UTC(representado.year, representado.month - 1, representado.day, representado.hour, representado.minute)
    estimado += destino - utcRepresentado
  }
  const verificacion = partesDeInstante(new Date(estimado), zonaHoraria)
  if (verificacion.year !== anio || verificacion.month !== mes || verificacion.day !== dia || verificacion.hour !== horaLocal || verificacion.minute !== minuto) {
    throw new RangeError('La hora local no existe en la zona horaria empresarial por el cambio de horario estacional.')
  }
  return new Date(estimado).toISOString()
}
