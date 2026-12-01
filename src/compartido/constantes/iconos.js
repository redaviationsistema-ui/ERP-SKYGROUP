import {
  UserPlus,
  Target,
  Inbox,
  Headset,
  Globe,
  BadgeCheck,
  ArrowLeft,
  ArrowRight,
  Ban,
  Boxes,
  Building2,
  ChartNoAxesCombined,
  Check,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  CircleX,
  ClipboardList,
  Clock3,
  Cloud,
  Download,
  Ellipsis,
  Eye,
  FileInput,
  FileOutput,
  FileText,
  Files,
  FolderKanban,
  Info,
  KeyRound,
  LayoutDashboard,
  ListFilter,
  LoaderCircle,
  Menu,
  Minus,
  Monitor,
  Moon,
  Pencil,
  Plus,
  Printer,
  ReceiptText,
  RefreshCw,
  Save,
  Search,
  Settings2,
  ShieldAlert,
  ShoppingCart,
  Sun,
  TriangleAlert,
  TrendingDown,
  TrendingUp,
  UserRoundCog,
  UsersRound,
  Wallet,
  X,
} from '@lucide/vue'

export const CATALOGO_ICONOS = Object.freeze({
  modulos: Object.freeze({
    autenticacion: KeyRound,
    panel: LayoutDashboard,
    crm: UsersRound,
    ventas: ShoppingCart,
    inventario: Boxes,
    compras: ClipboardList,
    finanzas: Wallet,
    facturacion: ReceiptText,
    recursosHumanos: UserRoundCog,
    proyectos: FolderKanban,
    activos: Building2,
    documentacion: Files,
    reportes: ChartNoAxesCombined,
    administracion: Settings2,
    configuracion: Settings2,
    plataforma: Cloud,
    pdf: FileText,
  }),
  acciones: Object.freeze({
    agregar: Plus,
    editar: Pencil,
    eliminar: CircleX,
    consultar: Eye,
    buscar: Search,
    filtrar: ListFilter,
    guardar: Save,
    descargar: Download,
    importar: FileInput,
    exportar: FileOutput,
    imprimir: Printer,
    actualizar: RefreshCw,
    cerrar: X,
    cancelar: CircleX,
    confirmar: CircleCheck,
    regresar: ArrowLeft,
    siguiente: ArrowRight,
    menu: Menu,
    opciones: Ellipsis,
  }),
  temas: Object.freeze({
    claro: Sun,
    oscuro: Moon,
    automatico: Monitor,
  }),
  estados: Object.freeze({
    correcto: Check,
    advertencia: TriangleAlert,
    error: CircleAlert,
    informacion: Info,
    pendiente: Clock3,
    restringido: ShieldAlert,
    cargando: LoaderCircle,
    cancelado: Ban,
    desconocido: CircleHelp,
  }),
  indicadores: Object.freeze({
    calificacion: BadgeCheck,
    web: Globe,
    atencion: Headset,
    solicitudes: Inbox,
    oportunidad: Target,
    captacion: UserPlus,
    aumento: TrendingUp,
    disminucion: TrendingDown,
    neutral: Minus,
  }),
})

const ICONO_RESPALDO = CATALOGO_ICONOS.estados.desconocido
const GRUPOS_ICONOS = Object.freeze([
  CATALOGO_ICONOS.modulos,
  CATALOGO_ICONOS.acciones,
  CATALOGO_ICONOS.estados,
  CATALOGO_ICONOS.indicadores,
  CATALOGO_ICONOS.temas,
])

/**
 * Resuelve un icono por nombre semántico, con o sin prefijo de grupo.
 * Los nombres desconocidos siempre reciben el icono CircleHelp.
 * @param {string} nombre
 * @returns {import('vue').Component}
 */
export function obtenerIcono(nombre) {
  if (typeof nombre !== 'string') return ICONO_RESPALDO

  const [grupoSolicitado, nombreSolicitado] = nombre.split('.', 2)
  const grupoNombrado = CATALOGO_ICONOS[grupoSolicitado]

  if (grupoNombrado && Object.hasOwn(grupoNombrado, nombreSolicitado)) {
    return grupoNombrado[nombreSolicitado]
  }

  for (const grupo of GRUPOS_ICONOS) {
    if (Object.hasOwn(grupo, nombre) && grupo[nombre]) return grupo[nombre]
  }

  return ICONO_RESPALDO
}
