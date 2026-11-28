import { rutaActivos } from '@/modulos/activos/rutas'
import { rutaAdministracion } from '@/modulos/administracion/rutas'
import { rutaAutenticacion } from '@/modulos/autenticacion/rutas'
import { rutaCompras } from '@/modulos/compras/rutas'
import { rutaConfiguracion } from '@/modulos/configuracion/rutas'
import { rutaCrm } from '@/modulos/crm/rutas'
import { rutaDocumentacion } from '@/modulos/documentacion/rutas'
import { rutaFacturacion } from '@/modulos/facturacion/rutas'
import { rutaFinanzas } from '@/modulos/finanzas/rutas'
import { rutaInventario } from '@/modulos/inventario/rutas'
import { rutaPanel } from '@/modulos/panel/rutas'
import { rutaPlataforma } from '@/modulos/plataforma/rutas'
import { rutaProyectos } from '@/modulos/proyectos/rutas'
import { rutaRecursosHumanos } from '@/modulos/recursos-humanos/rutas'
import { rutaReportes } from '@/modulos/reportes/rutas'
import { rutaVentas } from '@/modulos/ventas/rutas'

/** Rutas derivadas de los metadatos de los módulos; PDF es transversal. */
export const rutasModulos = Object.freeze([
  rutaAutenticacion,
  rutaPanel,
  rutaCrm,
  rutaVentas,
  rutaInventario,
  rutaCompras,
  rutaFinanzas,
  rutaFacturacion,
  rutaRecursosHumanos,
  rutaProyectos,
  rutaActivos,
  rutaDocumentacion,
  rutaReportes,
  rutaAdministracion,
  rutaConfiguracion,
  rutaPlataforma,
])
