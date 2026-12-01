import { filtroLineaNegocio } from './clasificacion-comercial.configuracion'

import { filtrosPipeline } from './pipeline.configuracion'

export const oportunidadesFiltros = Object.freeze(filtrosPipeline.map((filtro) => (
  filtro.identificador === 'etapaComercial' ? Object.freeze({ ...filtro, tipo: 'texto' }) : filtro
)))
