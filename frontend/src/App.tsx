import React, { useEffect, useState, useCallback, useMemo } from 'react';
import QRCode from 'qrcode';
import { apiRequest } from './api';
import { ReportsModule, type ReportSubmoduleId } from './ReportsModule';
import {
  Building2,
  Warehouse as WarehouseIcon,
  Users,
  Package,
  Truck,
  ArrowLeftRight,
  Stethoscope,
  ShoppingCart,
  LayoutDashboard,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  RefreshCw,
  History,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Tags,
  ClipboardCheck,
  Wallet,
  Receipt,
  UserCheck,
  Layers,
  LogOut,
  X,
  Search,
  PawPrint,
  Clock,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  DollarSign,
  Menu,
  Bell,
  Check,
  Filter,
  Eye,
  EyeOff,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  MapPin,
  FileText,
  ChevronLeft,
  ArrowUpRight,
  ArrowDownRight,
  Trash2,
  ExternalLink,
  Info,
  Camera,
  QrCode,
  Upload,
  Edit3,
  Image as ImageIcon,
  Lock,
  Shield,
  Palette,
  ChevronsLeft,
  ChevronsRight,
  Scissors,
  Activity,
  BarChart3,
  TrendingUp,
  Smartphone,
  Download
} from 'lucide-react';

// Función para comprimir imágenes en el navegador antes de guardar (HTML5 Canvas)
export const compressImage = (file: File, maxWidth = 350, quality = 0.75): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) => {
      const img = new Image();
      img.src = e.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } else {
          resolve(e.target?.result as string);
        }
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

// Tipos de submódulos estructurados
export type SubmoduleId =
  | 'dash_kpis'
  | 'cli_calendar_view'
  | 'cli_appointments'
  | 'cli_consultations'
  | 'cli_pets'
  | 'cli_clients'
  | 'inv_stocks'
  | 'inv_transfers'
  | 'inv_kardex'
  | 'pur_entries'
  | 'pur_suppliers'
  | 'pos_terminal'
  | 'pos_sales'
  | 'pos_cash_movements'
  | 'pos_cash'
  | 'cat_products'
  | 'cat_services'
  | 'cat_categories'
  | 'rep_sales'
  | 'rep_profitability'
  | 'rep_purchases'
  | 'rep_inventory'
  | 'rep_cash'
  | 'org_branches'
  | 'org_warehouses'
  | 'org_users'
  | 'org_roles';

interface SubmoduleItem {
  id: SubmoduleId;
  label: string;
  description: string;
  icon: any;
  badge?: string;
}

interface ModuleGroup {
  id: string;
  label: string;
  icon: any;
  submodules: SubmoduleItem[];
}

const MODULE_GROUPS: ModuleGroup[] = [
  {
    id: 'mod_dashboard',
    label: 'Inicio',
    icon: LayoutDashboard,
    submodules: [
      {
        id: 'dash_kpis',
        label: 'Resumen General',
        description: 'Métricas consolidadas, próximas citas y estado de sucursales en Bolivia',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    id: 'mod_appointments',
    label: 'Calendario y Citas',
    icon: Calendar,
    submodules: [
      {
        id: 'cli_calendar_view',
        label: 'Calendario Visual',
        description: 'Programación gráfica de cirugías, atenciones y turnos en quirófanos',
        icon: Calendar,
      },
      {
        id: 'cli_appointments',
        label: 'Agenda y Turnos',
        description: 'Listado tabular de turnos con filtros de fecha y estado',
        icon: ClipboardCheck,
      },
    ],
  },
  {
    id: 'mod_clinical',
    label: 'Atención Clínica',
    icon: Stethoscope,
    submodules: [
      {
        id: 'cli_consultations',
        label: 'Consultas & SOAP',
        description: 'Historia clínica, diagnóstico, recetas médicas y consumo de fármacos',
        icon: Stethoscope,
      },
      {
        id: 'cli_pets',
        label: 'Pacientes (Mascotas)',
        description: 'Registro de pacientes, especie, raza, peso, microchip y antecedentes',
        icon: PawPrint,
      },
      {
        id: 'cli_clients',
        label: 'Propietarios (Clientes)',
        description: 'Padrón de tutores con CI/NIT para facturación y WhatsApp',
        icon: Users,
      },
    ],
  },
  {
    id: 'mod_inventory',
    label: 'Inventario & Almacenes',
    icon: WarehouseIcon,
    submodules: [
      {
        id: 'inv_stocks',
        label: 'Stock por Almacén y Lote',
        description: 'Existencias físicas con control FEFO de caducidad y costo promedio CPP',
        icon: Layers,
        badge: 'FEFO',
      },
      {
        id: 'inv_transfers',
        label: 'Traspasos entre Sucursales',
        description: 'Envíos de insumos y medicamentos entre almacenes y farmacias',
        icon: ArrowLeftRight,
      },
      {
        id: 'inv_kardex',
        label: 'Kardex Valorizado',
        description: 'Libro de movimientos valorados en Bolivianos (Bs.)',
        icon: History,
      },
    ],
  },
  {
    id: 'mod_purchases',
    label: 'Compras & Proveedores',
    icon: Truck,
    submodules: [
      {
        id: 'pur_entries',
        label: 'Recepción de Proveedores',
        description: 'Ingreso de compras, registro de precio de compra por lote y costo CPP',
        icon: Truck,
      },
      {
        id: 'pur_suppliers',
        label: 'Directorio de Proveedores',
        description: 'Laboratorios veterinarios e importadoras autorizadas',
        icon: UserCheck,
      },
    ],
  },
  {
    id: 'mod_pos',
    label: 'Caja & Facturación',
    icon: ShoppingCart,
    submodules: [
      {
        id: 'pos_terminal',
        label: 'Punto de Venta (POS)',
        description: 'Terminal de cobro rápido en Efectivo, QR Simple o Tarjeta',
        icon: ShoppingCart,
      },
      {
        id: 'pos_sales',
        label: 'Comprobantes de Venta',
        description: 'Historial de notas de venta emitidas con cálculo de margen bruto',
        icon: Receipt,
      },
      {
        id: 'pos_cash_movements',
        label: 'Ingresos y Egresos',
        description: 'Control de flujo de caja, gastos operativos y cobros directos',
        icon: ArrowLeftRight,
      },
      {
        id: 'pos_cash',
        label: 'Apertura y Cierre de Caja',
        description: 'Arqueo de turnos por sucursal y control de efectivo',
        icon: Wallet,
      },
    ],
  },
  {
    id: 'mod_catalog',
    label: 'Catálogo de Precios',
    icon: Package,
    submodules: [
      {
        id: 'cat_products',
        label: 'Medicamentos e Insumos',
        description: 'Fármacos y productos físicos con precio de compra y precio de venta unificado',
        icon: Package,
      },
      {
        id: 'cat_services',
        label: 'Servicios Clínicos',
        description: 'Aranceles médicos, consultas, cirugías y estética en Bs.',
        icon: Stethoscope,
      },
      {
        id: 'cat_categories',
        label: 'Categorías',
        description: 'Clasificación taxonómica de productos y prestaciones',
        icon: Tags,
      },
    ],
  },
  {
    id: 'mod_reports',
    label: 'Reportes',
    icon: BarChart3,
    submodules: [
      {
        id: 'rep_sales',
        label: 'Ventas',
        description: 'Gráficos de ventas netas, costo y utilidad bruta por período',
        icon: TrendingUp,
      },
      {
        id: 'rep_profitability',
        label: 'Rentabilidad',
        description: 'Márgenes por producto, servicio y utilidad neta estimada',
        icon: DollarSign,
      },
      {
        id: 'rep_purchases',
        label: 'Compras',
        description: 'Inversión a proveedores por período y laboratorio',
        icon: Truck,
      },
      {
        id: 'rep_inventory',
        label: 'Inventario',
        description: 'Valorización CPP por almacén y semáforo de vencimientos FEFO',
        icon: Layers,
      },
      {
        id: 'rep_cash',
        label: 'Caja',
        description: 'Flujo comparativo de ingresos, egresos y arqueos de caja',
        icon: Wallet,
      },
    ],
  },
  {
    id: 'mod_organization',
    label: 'Configuración & Sucursales',
    icon: Building2,
    submodules: [
      {
        id: 'org_branches',
        label: 'Sucursales',
        description: 'Sedes y clínicas de la veterinaria en Bolivia',
        icon: Building2,
      },
      {
        id: 'org_warehouses',
        label: 'Almacenes por Sucursal',
        description: 'Depósitos, farmacias satélites y almacén central',
        icon: WarehouseIcon,
      },
      {
        id: 'org_users',
        label: 'Usuarios y Sedes',
        description: 'Personal de la empresa y sucursales asignadas',
        icon: Users,
      },
      {
        id: 'org_roles',
        label: 'Roles y Permisos',
        description: 'Privilegios de lectura, edición y cobro por módulo',
        icon: ShieldCheck,
      },
    ],
  },
];

export interface PermissionAction {
  id: string;
  action: 'view' | 'create' | 'edit' | 'delete';
  label: string;
  description: string;
}

export interface PermissionModule {
  id: string;
  name: string;
  icon: any;
  description: string;
  actions: PermissionAction[];
}

export const PERMISSION_MODULES: PermissionModule[] = [
  {
    id: 'clinic',
    name: 'Atención Médica & Citas Clínicas',
    icon: Stethoscope,
    description: 'Historias clínicas, citas, consultas SOAP, fichas de pacientes y cirugías',
    actions: [
      { id: 'clinic_view', action: 'view', label: 'Ver / Acceso', description: 'Ver agenda, fichas y atenciones' },
      { id: 'clinic_create', action: 'create', label: 'Crear', description: 'Crear citas y atenciones' },
      { id: 'clinic_edit', action: 'edit', label: 'Editar', description: 'Editar diagnósticos y SOAP' },
      { id: 'clinic_delete', action: 'delete', label: 'Eliminar', description: 'Anular citas o fichas' },
    ],
  },
  {
    id: 'inventory',
    name: 'Inventario, Almacenes & Lotes FEFO',
    icon: WarehouseIcon,
    description: 'Existencias físicas, lotes con vencimiento, traspasos y libro de Kardex',
    actions: [
      { id: 'inventory_view', action: 'view', label: 'Ver / Acceso', description: 'Ver existencias y lotes FEFO' },
      { id: 'inventory_create', action: 'create', label: 'Crear', description: 'Registrar entradas y ajustes' },
      { id: 'inventory_edit', action: 'edit', label: 'Editar', description: 'Transferir entre almacenes' },
      { id: 'inventory_delete', action: 'delete', label: 'Eliminar', description: 'Anular movimientos' },
    ],
  },
  {
    id: 'purchases',
    name: 'Compras & Proveedores',
    icon: Truck,
    description: 'Recepción de insumos por proveedor, costo CPP y directorio de laboratorios',
    actions: [
      { id: 'purchases_view', action: 'view', label: 'Ver / Acceso', description: 'Ver compras y proveedores' },
      { id: 'purchases_create', action: 'create', label: 'Crear', description: 'Ingresar compras y proveedores' },
      { id: 'purchases_edit', action: 'edit', label: 'Editar', description: 'Modificar datos de proveedores' },
      { id: 'purchases_delete', action: 'delete', label: 'Eliminar', description: 'Anular compras registradas' },
    ],
  },
  {
    id: 'pos',
    name: 'Caja, POS & Finanzas',
    icon: ShoppingCart,
    description: 'Cobros en Efectivo/QR, notas de venta, aperturas y arqueos de caja',
    actions: [
      { id: 'pos_view', action: 'view', label: 'Ver / Acceso', description: 'Ver terminal POS, ventas e ingresos' },
      { id: 'pos_sell', action: 'create', label: 'Cobrar / Vender', description: 'Emitir ventas en efectivo o QR' },
      { id: 'pos_edit', action: 'edit', label: 'Turnos', description: 'Abrir y cerrar turnos de caja' },
      { id: 'pos_delete', action: 'delete', label: 'Egresos', description: 'Registrar o anular gastos de caja' },
    ],
  },
  {
    id: 'catalog',
    name: 'Catálogo de Precios & Fármacos',
    icon: Package,
    description: 'Precios de venta únicos en Bs., aranceles clínicos y categorías',
    actions: [
      { id: 'catalog_view', action: 'view', label: 'Ver / Acceso', description: 'Ver medicamentos y aranceles' },
      { id: 'catalog_create', action: 'create', label: 'Crear', description: 'Registrar fármacos o tarifas' },
      { id: 'catalog_edit', action: 'edit', label: 'Editar', description: 'Modificar precios y costos' },
      { id: 'catalog_delete', action: 'delete', label: 'Eliminar', description: 'Dar de baja productos o servicios' },
    ],
  },
  {
    id: 'reports',
    name: 'Reportes & Analítica Gráfica',
    icon: BarChart3,
    description: 'Gráficos comparativos de ventas, rentabilidad, compras, inventario y caja',
    actions: [
      { id: 'reports_view', action: 'view', label: 'Ver / Acceso', description: 'Visualizar gráficos y métricas gerenciales' },
      { id: 'reports_export', action: 'create', label: 'Exportar / Imprimir', description: 'Descargar reportes en CSV o imprimir' },
    ],
  },
  {
    id: 'organization',
    name: 'Configuración, Sucursales & Seguridad',
    icon: Building2,
    description: 'Gestión de filiales, almacenes, usuarios, roles y permisos de acceso',
    actions: [
      { id: 'settings_view', action: 'view', label: 'Ver / Acceso', description: 'Ver sucursales y usuarios' },
      { id: 'settings_create', action: 'create', label: 'Crear', description: 'Crear nuevas filiales y usuarios' },
      { id: 'settings_manage', action: 'edit', label: 'Editar', description: 'Modificar configuraciones y roles' },
      { id: 'settings_delete', action: 'delete', label: 'Eliminar', description: 'Desactivar accesos o filiales' },
    ],
  },
];

// Componente Modal Universal elegante y profesional
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}

function Modal({ isOpen, onClose, title, subtitle, children, maxWidth = 'max-w-xl' }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div 
        className="fixed inset-0 transition-opacity" 
        onClick={onClose} 
      />
      <div className={`relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-800 text-slate-800 dark:text-slate-100 w-full ${maxWidth} overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-150`}>
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
          <div>
            <h3 className="font-bold text-slate-800 dark:text-white text-sm flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0d828a]" />
              {title}
            </h3>
            {subtitle && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}

// Componente de paginación estandarizado idéntico al sistema de referencia
const TablePagination: React.FC<{ total: number; pageSize?: number }> = ({ total, pageSize = 10 }) => {
  return (
    <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between sm:justify-end gap-6 text-sm text-slate-500 dark:text-slate-400 bg-white/50 dark:bg-slate-900/50">
      <div className="flex items-center gap-2">
        <span className="text-xs sm:text-sm">Elementos por página:</span>
        <select
          defaultValue={pageSize}
          className="border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg px-2.5 py-1 text-xs outline-none focus:border-[#0d828a]"
        >
          <option value="10">10</option>
          <option value="25">25</option>
          <option value="50">50</option>
          <option value="100">100</option>
        </select>
      </div>
      <div className="text-xs sm:text-sm font-medium">
        1-{Math.min(pageSize, Math.max(1, total))} de {Math.max(1, total)}
      </div>
      <div className="flex items-center gap-1 text-slate-400">
        <button type="button" className="p-1 hover:text-slate-600 dark:hover:text-slate-200 disabled:opacity-30 transition" disabled title="Primera página">
          <ChevronsLeft className="w-4 h-4" />
        </button>
        <button type="button" className="p-1 hover:text-slate-600 dark:hover:text-slate-200 disabled:opacity-30 transition" disabled title="Anterior">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button type="button" className="p-1 hover:text-slate-600 dark:hover:text-slate-200 disabled:opacity-30 transition" disabled title="Siguiente">
          <ChevronRight className="w-4 h-4" />
        </button>
        <button type="button" className="p-1 hover:text-slate-600 dark:hover:text-slate-200 disabled:opacity-30 transition" disabled title="Última página">
          <ChevronsRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);
  const [loginEmail, setLoginEmail] = useState<string>('admin@vetbolivia.bo');
  const [loginPassword, setLoginPassword] = useState<string>('admin123');
  const [showPassword, setShowPassword] = useState<boolean>(false);

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('vet_theme') === 'dark';
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('vet_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('vet_theme', 'light');
    }
  }, [isDarkMode]);

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [hoveredGroupId, setHoveredGroupId] = useState<string | null>(null);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<any>(null);
  const [isStandaloneApp, setIsStandaloneApp] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as any).standalone)
    );
  });
  const [showInstallPopover, setShowInstallPopover] = useState<boolean>(false);

  // Personalización del Tema y Barra Lateral (según guía del usuario)
  const [primaryColor, setPrimaryColor] = useState<string>(() => {
    const saved = localStorage.getItem('vet_primary_color') || '#0d828a';
    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--primary-color', saved);
    }
    return saved;
  });

  useEffect(() => {
    document.documentElement.style.setProperty('--primary-color', primaryColor);
    localStorage.setItem('vet_primary_color', primaryColor);
  }, [primaryColor]);
  const [sidebarIncludeColor, setSidebarIncludeColor] = useState<boolean>(() => {
    return localStorage.getItem('vet_sidebar_include_color') !== 'false';
  });
  const [menuStyle, setMenuStyle] = useState<'floating' | 'normal'>(() => {
    return (localStorage.getItem('vet_menu_style') as any) || 'floating';
  });
  const [showThemePopover, setShowThemePopover] = useState<boolean>(false);
  const [activeSubmodule, setActiveSubmodule] = useState<SubmoduleId>('dash_kpis');

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    const handleAppInstalled = () => {
      setDeferredInstallPrompt(null);
      setIsStandaloneApp(true);
      setShowInstallPopover(false);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const isIosDevice =
    typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);

  const handleTriggerPwaInstall = async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const choice = await deferredInstallPrompt.userChoice;
    if (choice?.outcome === 'accepted') {
      setDeferredInstallPrompt(null);
      setShowInstallPopover(false);
    }
  };

  const navigateToSubmodule = (subId: SubmoduleId) => {
    setActiveSubmodule(subId);
    setHoveredGroupId(null);
    setMobileMenuOpen(false);
  };
  const [homeViewMode, setHomeViewMode] = useState<'tiles' | 'summary'>('tiles');
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({
    mod_dashboard: false,
    mod_appointments: false,
    mod_clinical: false,
    mod_inventory: false,
    mod_purchases: false,
    mod_pos: false,
    mod_catalog: false,
    mod_reports: false,
    mod_organization: false,
  });

  const [selectedBranchId, setSelectedBranchId] = useState<string>('all');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [branches, setBranches] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [purchaseEntries, setPurchaseEntries] = useState<any[]>([]);
  const [warehouseStocks, setWarehouseStocks] = useState<any[]>([]);
  const [kardex, setKardex] = useState<any[]>([]);
  const [transfers, setTransfers] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [pets, setPets] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [consultations, setConsultations] = useState<any[]>([]);
  const [sales, setSales] = useState<any[]>([]);
  const [cashRegisters, setCashRegisters] = useState<any[]>([]);
  const [cashMovements, setCashMovements] = useState<any[]>([]);
  const [movementTypeFilter, setMovementTypeFilter] = useState<'all' | 'ingreso' | 'egreso'>('all');
  const [viewReceiptData, setViewReceiptData] = useState<{ title: string; image: string; info?: string } | null>(null);
  const [rolesList, setRolesList] = useState<any[]>([]);
  const [qrSettings, setQrSettings] = useState<any>({
    qr_image: '',
    bank_name: 'Banco Unión / BCP',
    account_holder: 'Veterinaria Bolivia S.R.L.',
    account_nit: '1028495023',
  });
  const [posCategoryFilter, setPosCategoryFilter] = useState<string>('all');
  const [dashboardData, setDashboardData] = useState<any>(null);

  const [loading, setLoading] = useState<boolean>(false);
  const [toast, setToast] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);

  // Filtros de búsqueda locales para las tablas
  const [tableSearch, setTableSearch] = useState<string>('');
  const [serviceCategoryFilter, setServiceCategoryFilter] = useState<string>('');
  const [serviceCurrencyFilter, setServiceCurrencyFilter] = useState<string>('all');
  const [serviceModalityFilter, setServiceModalityFilter] = useState<string>('all');

  // Estados para el Calendario Visual Interactivo de Cirugías y Atenciones
  const [calendarDate, setCalendarDate] = useState<Date>(new Date(2026, 10, 23));
  const [calendarViewMode, setCalendarViewMode] = useState<'month' | 'week'>('month');
  const [calendarTypeFilter, setCalendarTypeFilter] = useState<string>('all');
  const [calendarBranchFilter, setCalendarBranchFilter] = useState<string>('all');
  const [calendarVetFilter, setCalendarVetFilter] = useState<string>('all');
  const [selectedCalendarAppt, setSelectedCalendarAppt] = useState<any | null>(null);

  // Estados de Modales
  const [modalState, setModalState] = useState<{
    branch: boolean;
    warehouse: boolean;
    user: boolean;
    product: boolean;
    service: boolean;
    category: boolean;
    supplier: boolean;
    purchase: boolean;
    transfer: boolean;
    client: boolean;
    pet: boolean;
    appointment: boolean;
    consultation: boolean;
    cash: boolean;
    closeCash: boolean;
    cashMovement: boolean;
    viewReceipt: boolean;
    qr: boolean;
    customerQr: boolean;
    role: boolean;
    editBranch: boolean;
    editWarehouse: boolean;
    editUser: boolean;
    editProduct: boolean;
  }>({
    branch: false,
    warehouse: false,
    user: false,
    product: false,
    service: false,
    category: false,
    supplier: false,
    purchase: false,
    transfer: false,
    client: false,
    pet: false,
    appointment: false,
    consultation: false,
    cash: false,
    closeCash: false,
    cashMovement: false,
    viewReceipt: false,
    qr: false,
    customerQr: false,
    role: false,
    editBranch: false,
    editWarehouse: false,
    editUser: false,
    editProduct: false,
  });

  const [editingBranch, setEditingBranch] = useState<any>(null);
  const [editingWarehouse, setEditingWarehouse] = useState<any>(null);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [editingRole, setEditingRole] = useState<any>(null);
  const [closingRegister, setClosingRegister] = useState<any>(null);
  const [dynamicQrCode, setDynamicQrCode] = useState<string>('');
  const [qrDisplayMode, setQrDisplayMode] = useState<'custom' | 'dynamic'>('dynamic');

  const openModal = (key: keyof typeof modalState) => {
    setModalState((prev) => ({ ...prev, [key]: true }));
  };

  const closeModal = (key: keyof typeof modalState) => {
    setModalState((prev) => ({ ...prev, [key]: false }));
  };

  const notify = (text: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Carga inicial y sincronización completa de datos maestros y transaccionales
  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [
        dashRes,
        brRes,
        whRes,
        usrRes,
        catRes,
        prodRes,
        supRes,
        purRes,
        stkRes,
        kardRes,
        trRes,
        cliRes,
        petsRes,
        appRes,
        consRes,
        salesRes,
        cashRes,
        cashMovRes,
        rolesRes,
        qrRes,
      ] = await Promise.all([
        apiRequest('/dashboard'),
        apiRequest('/branches'),
        apiRequest('/warehouses'),
        apiRequest('/users'),
        apiRequest('/categories'),
        apiRequest('/products'),
        apiRequest('/suppliers'),
        apiRequest('/purchase-entries'),
        apiRequest('/warehouse-stocks'),
        apiRequest('/kardex'),
        apiRequest('/stock-transfers'),
        apiRequest('/clients'),
        apiRequest('/pets'),
        apiRequest('/appointments'),
        apiRequest('/consultations'),
        apiRequest('/sales'),
        apiRequest('/cash-registers'),
        apiRequest('/cash-movements'),
        apiRequest('/roles'),
        apiRequest('/settings/qr'),
      ]);

      setDashboardData(dashRes);
      setBranches(brRes);
      setWarehouses(whRes);
      setUsersList(usrRes);
      setCategories(catRes);
      setProducts(prodRes);
      setSuppliers(supRes);
      setPurchaseEntries(purRes);
      setWarehouseStocks(stkRes);
      setKardex(kardRes);
      setTransfers(trRes);
      setClients(cliRes);
      setPets(petsRes);
      setAppointments(appRes);
      setConsultations(consRes);
      setSales(salesRes);
      setCashRegisters(cashRes);
      setCashMovements(cashMovRes || []);
      setRolesList(rolesRes || []);
      if (qrRes) setQrSettings(qrRes);

      if (usrRes.length > 0 && !currentUser) {
        setCurrentUser(usrRes[0]);
      }
    } catch (err: any) {
      console.error(err);
      notify('Error al conectar con la API de Laravel: ' + err.message, 'err');
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  // Carga inicial solo al montar el componente
  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Sincronización instantánea en segundo plano de métricas del dashboard al cambiar de sucursal
  useEffect(() => {
    if (!dashboardData) return;
    const qBranch = selectedBranchId !== 'all' ? `?branch_id=${selectedBranchId}` : '';
    apiRequest(`/dashboard${qBranch}`)
      .then((res) => setDashboardData(res))
      .catch(() => {});
  }, [selectedBranchId]);

  // =========================================================================
  // FILTRADO REACTIVO INSTANTÁNEO POR SUCURSAL (0 MS DE LATENCIA EN MEMORIA)
  // =========================================================================
  const filteredWarehouseStocks = useMemo(() => {
    return warehouseStocks.filter((s) => {
      if (selectedBranchId !== 'all') {
        const bId = s.warehouse?.branch_id || s.warehouse?.branch?.id;
        if (bId && String(bId) !== String(selectedBranchId)) return false;
      }
      if (tableSearch) {
        const q = tableSearch.toLowerCase();
        return (
          s.product?.name?.toLowerCase().includes(q) ||
          s.warehouse?.name?.toLowerCase().includes(q) ||
          s.lot?.lot_number?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [warehouseStocks, selectedBranchId, tableSearch]);

  const filteredAppointments = useMemo(() => {
    return appointments.filter((a) => {
      if (selectedBranchId !== 'all' && String(a.branch_id) !== String(selectedBranchId)) return false;
      if (tableSearch) {
        const q = tableSearch.toLowerCase();
        return (
          a.patient_name?.toLowerCase().includes(q) ||
          a.tutor_name?.toLowerCase().includes(q) ||
          a.reason?.toLowerCase().includes(q) ||
          a.pet?.name?.toLowerCase().includes(q) ||
          a.client?.name?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [appointments, selectedBranchId, tableSearch]);

  const filteredConsultations = useMemo(() => {
    return consultations.filter((c) => {
      if (selectedBranchId !== 'all' && String(c.branch_id) !== String(selectedBranchId)) return false;
      if (tableSearch) {
        const q = tableSearch.toLowerCase();
        return (
          c.pet?.name?.toLowerCase().includes(q) ||
          c.client?.name?.toLowerCase().includes(q) ||
          c.diagnosis?.toLowerCase().includes(q) ||
          c.anamnesis?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [consultations, selectedBranchId, tableSearch]);

  const filteredSales = useMemo(() => {
    return sales.filter((s) => {
      if (selectedBranchId !== 'all' && String(s.branch_id) !== String(selectedBranchId)) return false;
      if (tableSearch) {
        const q = tableSearch.toLowerCase();
        return (
          s.invoice_number?.toLowerCase().includes(q) ||
          s.client_name?.toLowerCase().includes(q) ||
          s.client_nit?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [sales, selectedBranchId, tableSearch]);

  const filteredPurchaseEntries = useMemo(() => {
    return purchaseEntries.filter((p) => {
      if (selectedBranchId !== 'all' && String(p.branch_id) !== String(selectedBranchId)) return false;
      if (tableSearch) {
        const q = tableSearch.toLowerCase();
        return (
          p.invoice_number?.toLowerCase().includes(q) ||
          p.supplier?.name?.toLowerCase().includes(q) ||
          p.warehouse?.name?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [purchaseEntries, selectedBranchId, tableSearch]);

  const filteredKardex = useMemo(() => {
    return kardex.filter((k) => {
      if (selectedBranchId !== 'all') {
        const bId = k.branch_id || k.warehouse?.branch_id;
        if (bId && String(bId) !== String(selectedBranchId)) return false;
      }
      if (tableSearch) {
        const q = tableSearch.toLowerCase();
        return (
          k.product?.name?.toLowerCase().includes(q) ||
          k.movement_type?.toLowerCase().includes(q) ||
          k.reference?.toLowerCase().includes(q) ||
          k.warehouse?.name?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [kardex, selectedBranchId, tableSearch]);

  const filteredCashRegisters = useMemo(() => {
    return cashRegisters.filter((cr) => {
      if (selectedBranchId !== 'all' && String(cr.branch_id) !== String(selectedBranchId)) return false;
      return true;
    });
  }, [cashRegisters, selectedBranchId]);

  const filteredCashMovements = useMemo(() => {
    return cashMovements.filter((cm) => {
      if (selectedBranchId !== 'all' && String(cm.branch_id) !== String(selectedBranchId)) return false;
      if (movementTypeFilter !== 'all' && cm.type !== movementTypeFilter) return false;
      if (tableSearch) {
        const q = tableSearch.toLowerCase();
        return (
          cm.concept?.toLowerCase().includes(q) ||
          cm.category?.toLowerCase().includes(q) ||
          cm.receipt_number?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [cashMovements, selectedBranchId, movementTypeFilter, tableSearch]);

  const filteredWarehouses = useMemo(() => {
    return warehouses.filter((w) => {
      if (selectedBranchId !== 'all' && String(w.branch_id) !== String(selectedBranchId)) return false;
      return true;
    });
  }, [warehouses, selectedBranchId]);

  // =========================================================================
  // CONTROL DE ACCESO BASADO EN ROLES Y PERMISOS GRANULARES (RBAC)
  // =========================================================================
  const userPermissions = useMemo<string[]>(() => {
    if (!currentUser) return ['*'];
    const roleCode = (currentUser.role || '').toLowerCase();
    if (roleCode === 'admin' || roleCode === 'super_admin') {
      return ['*']; // Administrador tiene acceso irrestricto
    }
    const matchingRole = rolesList.find(
      (r) => (r.code || '').toLowerCase() === roleCode || (r.name || '').toLowerCase() === roleCode
    );
    if (matchingRole && Array.isArray(matchingRole.permissions)) {
      return matchingRole.permissions;
    }
    // Permisos por defecto en caso de fallback
    if (roleCode.includes('vet') || roleCode.includes('carla')) {
      return ['clinic_view', 'clinic_edit', 'inventory_view', 'pos_view', 'appointments_view', 'appointments_edit', 'catalog_view'];
    }
    if (roleCode.includes('caj') || roleCode.includes('caja')) {
      return ['pos_view', 'pos_sell', 'inventory_view', 'catalog_view'];
    }
    if (roleCode.includes('almacen')) {
      return ['inventory_view', 'inventory_edit', 'purchases_view', 'purchases_edit', 'catalog_view', 'catalog_edit'];
    }
    return ['clinic_view', 'inventory_view', 'pos_view'];
  }, [currentUser, rolesList]);

  const hasPermission = (perm: string): boolean => {
    if (!currentUser) return true;
    if (userPermissions.includes('*')) return true;
    return userPermissions.includes(perm);
  };

  const isModuleGroupAllowed = (groupId: string): boolean => {
    if (groupId === 'mod_dashboard') return true;
    if (groupId === 'mod_appointments') return hasPermission('appointments_view') || hasPermission('clinic_view') || hasPermission('clinic_create');
    if (groupId === 'mod_clinical') return hasPermission('clinic_view') || hasPermission('clinic_create') || hasPermission('clinic_edit');
    if (groupId === 'mod_inventory') return hasPermission('inventory_view') || hasPermission('inventory_create') || hasPermission('inventory_edit');
    if (groupId === 'mod_purchases') return hasPermission('purchases_view') || hasPermission('purchases_create') || hasPermission('purchases_edit');
    if (groupId === 'mod_pos') return hasPermission('pos_view') || hasPermission('pos_sell') || hasPermission('pos_edit');
    if (groupId === 'mod_catalog') return hasPermission('catalog_view') || hasPermission('catalog_create') || hasPermission('catalog_edit') || hasPermission('inventory_view') || hasPermission('pos_view');
    if (groupId === 'mod_reports') return hasPermission('reports_view') || hasPermission('reports_export');
    if (groupId === 'mod_organization') return hasPermission('settings_manage') || hasPermission('settings_view') || hasPermission('settings_create');
    return true;
  };

  const isSubmoduleAllowed = (subId: SubmoduleId): boolean => {
    if (subId.startsWith('dash_')) return true;
    if (subId === 'cli_calendar_view' || subId === 'cli_appointments') {
      return (
        hasPermission('appointments_view') ||
        hasPermission('appointments_create') ||
        hasPermission('appointments_edit') ||
        hasPermission('clinic_view') ||
        hasPermission('clinic_create') ||
        hasPermission('clinic_edit')
      );
    }
    if (subId.startsWith('app_')) return hasPermission('appointments_view') || hasPermission('clinic_view') || hasPermission('clinic_create');
    if (subId.startsWith('cli_')) return hasPermission('clinic_view') || hasPermission('clinic_create') || hasPermission('clinic_edit');
    if (subId.startsWith('inv_')) return hasPermission('inventory_view') || hasPermission('inventory_create') || hasPermission('inventory_edit');
    if (subId.startsWith('pur_')) return hasPermission('purchases_view') || hasPermission('purchases_create') || hasPermission('purchases_edit');
    if (subId.startsWith('pos_')) return hasPermission('pos_view') || hasPermission('pos_sell') || hasPermission('pos_edit');
    if (subId.startsWith('cat_')) return hasPermission('catalog_view') || hasPermission('catalog_create') || hasPermission('catalog_edit') || hasPermission('inventory_view') || hasPermission('pos_view');
    if (subId.startsWith('rep_')) return hasPermission('reports_view') || hasPermission('reports_export');
    if (subId.startsWith('org_')) return hasPermission('settings_manage') || hasPermission('settings_view') || hasPermission('settings_create');
    return true;
  };

  // Form State Handlers
  const [branchForm, setBranchForm] = useState({
    name: '',
    code: '',
    city: 'Santa Cruz',
    address: '',
    phone: '',
    nit: '',
    manager_name: '',
    create_default_warehouse: true,
  });

  const [warehouseForm, setWarehouseForm] = useState({
    branch_id: '',
    code: '',
    name: '',
    type: 'farmacia',
    description: '',
  });

  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: 'password123',
    role: 'veterinario',
    default_branch_id: '',
    branch_ids: [] as number[],
  });

  const [categoryForm, setCategoryForm] = useState({
    name: '',
    code: '',
    type: 'product',
  });

  const [productForm, setProductForm] = useState({
    category_id: '',
    sku: '',
    barcode: '',
    name: '',
    image: '',
    type: 'product',
    purchase_price: '0.00',
    sale_price: '0.00',
    unit: 'unidad',
    requires_prescription: false,
    min_stock: '10',
  });

  const [serviceForm, setServiceForm] = useState({
    category_id: '',
    sku: '',
    name: '',
    image: '',
    type: 'service',
    sale_price: '50.00',
    unit: 'servicio',
  });

  const [roleForm, setRoleForm] = useState({
    name: '',
    code: '',
    description: '',
    permissions: ['clinic_view', 'inventory_view', 'pos_view'] as string[],
  });

  const [qrEditForm, setQrEditForm] = useState({
    qr_image: '',
    bank_name: 'Banco Unión / BCP',
    account_holder: 'Veterinaria Bolivia S.R.L.',
    account_nit: '1028495023',
  });

  const [supplierForm, setSupplierForm] = useState({
    name: '',
    nit: '',
    contact_name: '',
    phone: '',
    email: '',
    city: 'Santa Cruz',
    address: '',
  });

  const [purchaseForm, setPurchaseForm] = useState({
    supplier_id: '',
    warehouse_id: '',
    invoice_number: '',
    entry_date: new Date().toISOString().slice(0, 10),
    product_id: '',
    lot_number: '',
    expires_at: '',
    quantity: '10',
    unit_cost: '20.00',
  });

  const [transferForm, setTransferForm] = useState({
    source_warehouse_id: '',
    target_warehouse_id: '',
    product_id: '',
    quantity: '1',
    notes: '',
  });

  const [clientForm, setClientForm] = useState({
    name: '',
    ci_nit: '',
    business_name: '',
    phone: '',
    email: '',
    city: 'Santa Cruz',
    address: '',
  });

  const [petForm, setPetForm] = useState({
    client_id: '',
    name: '',
    species: 'Canino',
    breed: '',
    sex: 'Macho',
    birth_date: '',
    weight_kg: '',
    color: '',
    microchip: '',
    is_sterilized: false,
    allergies: '',
  });

  const [appointmentForm, setAppointmentForm] = useState({
    branch_id: '',
    client_id: '',
    pet_id: '',
    veterinarian_id: '',
    scheduled_at: new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 16),
    duration_minutes: 30,
    type: 'consulta',
    reason: '',
    notes: '',
  });

  const [consultationForm, setConsultationForm] = useState({
    branch_id: '',
    warehouse_id: '',
    pet_id: '',
    visit_type: 'consulta',
    weight_kg: '',
    temperature_c: '38.5',
    reason: '',
    anamnesis: '',
    physical_exam: '',
    diagnosis: '',
    treatment: '',
    prescription: '',
    next_visit_date: '',
    next_visit_reason: '',
    insumo_product_id: '',
    insumo_qty: '1',
    insumo_dosage: '',
  });

  const [posForm, setPosForm] = useState({
    branch_id: '',
    warehouse_id: '',
    client_id: '',
    client_name: '',
    client_nit: '',
    document_type: 'Nota de Venta',
    payment_method: 'Efectivo',
    payment_proof: '',
    discount: '0',
    cart: [] as Array<{ product_id: number; name: string; unit_price: number; quantity: number; type: string }>,
  });

  const [cashForm, setCashForm] = useState({
    branch_id: '',
    opening_amount: '500',
    notes: '',
  });

  const [closeCashForm, setCloseCashForm] = useState({
    closing_amount: '0',
    notes: '',
  });

  const [movementForm, setMovementForm] = useState({
    branch_id: '',
    type: 'egreso' as 'ingreso' | 'egreso',
    category: 'Gasto Operativo Menor',
    amount: '',
    concept: '',
    receipt_number: '',
    voucher_image: '',
  });

  // Valores predeterminados cuando cargan las sucursales
  useEffect(() => {
    if (branches.length > 0 && !warehouseForm.branch_id) {
      const firstId = String(branches[0].id);
      setWarehouseForm((prev) => ({ ...prev, branch_id: firstId }));
      setUserForm((prev) => ({
        ...prev,
        default_branch_id: firstId,
        branch_ids: [branches[0].id],
      }));
      setAppointmentForm((prev) => ({ ...prev, branch_id: firstId }));
      setConsultationForm((prev) => ({ ...prev, branch_id: firstId }));
      setPosForm((prev) => ({ ...prev, branch_id: firstId }));
      setCashForm((prev) => ({ ...prev, branch_id: firstId }));
      setMovementForm((prev) => ({ ...prev, branch_id: firstId }));
    }
  }, [branches]);

  useEffect(() => {
    if (warehouses.length > 0 && !purchaseForm.warehouse_id) {
      const central = warehouses.find((w) => w.is_central) || warehouses[0];
      const second = warehouses.find((w) => w.id !== central.id) || warehouses[0];
      setPurchaseForm((prev) => ({ ...prev, warehouse_id: String(central.id) }));
      setTransferForm((prev) => ({
        ...prev,
        source_warehouse_id: String(central.id),
        target_warehouse_id: String(second.id),
      }));
      setConsultationForm((prev) => ({ ...prev, warehouse_id: String(central.id) }));
      setPosForm((prev) => ({ ...prev, warehouse_id: String(central.id) }));
    }
  }, [warehouses]);

  useEffect(() => {
    if (products.length > 0 && !purchaseForm.product_id) {
      const p = products[0];
      setPurchaseForm((prev) => ({
        ...prev,
        product_id: String(p.id),
        unit_cost: p.purchase_price || '20.00',
      }));
      setTransferForm((prev) => ({ ...prev, product_id: String(p.id) }));
    }
  }, [products]);

  useEffect(() => {
    if (suppliers.length > 0 && !purchaseForm.supplier_id) {
      setPurchaseForm((prev) => ({ ...prev, supplier_id: String(suppliers[0].id) }));
    }
  }, [suppliers]);

  // Manejadores de envíos
  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/branches', {
        method: 'POST',
        body: JSON.stringify(branchForm),
      });
      notify('Sucursal registrada exitosamente');
      setBranchForm({
        name: '',
        code: '',
        city: 'Santa Cruz',
        address: '',
        phone: '',
        nit: '',
        manager_name: '',
        create_default_warehouse: true,
      });
      closeModal('branch');
      loadAllData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleCreateWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/warehouses', {
        method: 'POST',
        body: JSON.stringify({ ...warehouseForm, branch_id: Number(warehouseForm.branch_id) }),
      });
      notify('Almacén creado y vinculado a la sucursal');
      setWarehouseForm((prev) => ({ ...prev, code: '', name: '', description: '' }));
      closeModal('warehouse');
      loadAllData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/users', {
        method: 'POST',
        body: JSON.stringify({
          ...userForm,
          default_branch_id: Number(userForm.default_branch_id),
        }),
      });
      notify('Usuario y permisos asignados con éxito');
      setUserForm((prev) => ({ ...prev, name: '', email: '', password: 'password123' }));
      closeModal('user');
      loadAllData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/categories', {
        method: 'POST',
        body: JSON.stringify(categoryForm),
      });
      notify('Categoría registrada');
      setCategoryForm({ name: '', code: '', type: 'product' });
      closeModal('category');
      loadAllData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/products', {
        method: 'POST',
        body: JSON.stringify({
          ...productForm,
          image: productForm.image || null,
          category_id: productForm.category_id ? Number(productForm.category_id) : null,
          purchase_price: Number(productForm.purchase_price),
          sale_price: Number(productForm.sale_price),
          min_stock: Number(productForm.min_stock),
        }),
      });
      notify('Fármaco/Insumo registrado con imagen');
      setProductForm((prev) => ({
        ...prev,
        sku: '',
        barcode: '',
        name: '',
        image: '',
        purchase_price: '0.00',
        sale_price: '0.00',
      }));
      closeModal('product');
      loadAllData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleSaveQrSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/settings/qr', {
        method: 'POST',
        body: JSON.stringify(qrEditForm),
      });
      setQrSettings(res);
      notify('Configuración de QR Simple actualizada correctamente');
      closeModal('qr');
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRole) {
        const res = await apiRequest(`/roles/${editingRole.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: roleForm.name,
            description: roleForm.description,
            permissions: roleForm.permissions,
          }),
        });
        notify(`Permisos actualizados para el rol: ${res.name}`);
        setRolesList((prev) => prev.map((r) => (r.id === res.id ? res : r)));
        setEditingRole(null);
      } else {
        const res = await apiRequest('/roles', {
          method: 'POST',
          body: JSON.stringify(roleForm),
        });
        notify('Nuevo rol de usuario creado con sus permisos');
        setRolesList((prev) => [...prev, res]);
      }
      setRoleForm({
        name: '',
        code: '',
        description: '',
        permissions: ['clinic_view', 'inventory_view', 'pos_view'],
      });
      closeModal('role');
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleDeleteRole = async (roleId: number, roleName: string) => {
    if (!window.confirm(`¿Estás seguro de eliminar el rol "${roleName}"? Esta acción deshabilitará los permisos asignados.`)) return;
    try {
      await apiRequest(`/roles/${roleId}`, { method: 'DELETE' });
      notify(`Rol "${roleName}" eliminado correctamente`);
      setRolesList((prev) => prev.filter((r) => r.id !== roleId));
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleEditBranchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBranch) return;
    try {
      const res = await apiRequest(`/branches/${editingBranch.id}`, {
        method: 'PUT',
        body: JSON.stringify(editingBranch),
      });
      notify('Sucursal actualizada exitosamente');
      setBranches((prev) => prev.map((b) => (b.id === res.id ? res : b)));
      closeModal('editBranch');
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleEditWarehouseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWarehouse) return;
    try {
      const res = await apiRequest(`/warehouses/${editingWarehouse.id}`, {
        method: 'PUT',
        body: JSON.stringify(editingWarehouse),
      });
      notify('Almacén actualizado correctamente');
      setWarehouses((prev) => prev.map((w) => (w.id === res.id ? res : w)));
      closeModal('editWarehouse');
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleEditUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      const res = await apiRequest(`/users/${editingUser.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...editingUser,
          default_branch_id: Number(editingUser.default_branch_id),
          branch_ids: editingUser.branch_ids ? editingUser.branch_ids.map(Number) : [Number(editingUser.default_branch_id)],
        }),
      });
      notify('Usuario y asignación de sucursales actualizados');
      setUsersList((prev) => prev.map((u) => (u.id === res.id ? res : u)));
      if (currentUser?.id === res.id) {
        setCurrentUser(res);
      }
      closeModal('editUser');
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleEditProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      const res = await apiRequest(`/products/${editingProduct.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...editingProduct,
          category_id: editingProduct.category_id ? Number(editingProduct.category_id) : null,
          purchase_price: Number(editingProduct.purchase_price || 0),
          sale_price: Number(editingProduct.sale_price || 0),
          image: editingProduct.image || null,
        }),
      });
      notify('Fármaco/Insumo actualizado');
      setProducts((prev) => prev.map((p) => (p.id === res.id ? res : p)));
      closeModal('editProduct');
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/products', {
        method: 'POST',
        body: JSON.stringify({
          category_id: serviceForm.category_id ? Number(serviceForm.category_id) : null,
          sku: serviceForm.sku || `SRV-${Date.now().toString().slice(-4)}`,
          name: serviceForm.name,
          type: 'service',
          purchase_price: 0,
          sale_price: Number(serviceForm.sale_price),
          unit: 'servicio',
          min_stock: 0,
        }),
      });
      notify('Servicio clínico registrado');
      setServiceForm((prev) => ({ ...prev, sku: '', name: '', sale_price: '50.00' }));
      closeModal('service');
      loadAllData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/suppliers', {
        method: 'POST',
        body: JSON.stringify(supplierForm),
      });
      notify('Proveedor homologado registrado');
      setSupplierForm({
        name: '',
        nit: '',
        contact_name: '',
        phone: '',
        email: '',
        city: 'Santa Cruz',
        address: '',
      });
      closeModal('supplier');
      loadAllData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleCreatePurchaseEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/purchase-entries', {
        method: 'POST',
        body: JSON.stringify({
          supplier_id: Number(purchaseForm.supplier_id),
          warehouse_id: Number(purchaseForm.warehouse_id),
          invoice_number: purchaseForm.invoice_number || `FAC-${Date.now().toString().slice(-5)}`,
          entry_date: purchaseForm.entry_date,
          items: [
            {
              product_id: Number(purchaseForm.product_id),
              lot_number: purchaseForm.lot_number || `LOT-${new Date().getFullYear()}-001`,
              expiration_date: purchaseForm.expires_at || new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
              expires_at: purchaseForm.expires_at || new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
              quantity: Number(purchaseForm.quantity),
              unit_cost: Number(purchaseForm.unit_cost),
            },
          ],
        }),
      });
      notify('Compra ingresada. Stock incrementado y Costo Promedio CPP recalculado');
      closeModal('purchase');
      loadAllData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleCreateTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (transferForm.source_warehouse_id === transferForm.target_warehouse_id) {
      notify('El almacén de origen y destino deben ser diferentes', 'err');
      return;
    }
    try {
      await apiRequest('/stock-transfers', {
        method: 'POST',
        body: JSON.stringify({
          source_warehouse_id: Number(transferForm.source_warehouse_id),
          target_warehouse_id: Number(transferForm.target_warehouse_id),
          notes: transferForm.notes,
          items: [
            {
              product_id: Number(transferForm.product_id),
              quantity: Number(transferForm.quantity),
            },
          ],
        }),
      });
      notify('Traspaso completado por criterio FEFO y recibido en destino');
      closeModal('transfer');
      loadAllData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/clients', {
        method: 'POST',
        body: JSON.stringify(clientForm),
      });
      notify('Propietario registrado exitosamente');
      setClientForm({
        name: '',
        ci_nit: '',
        business_name: '',
        phone: '',
        email: '',
        city: 'Santa Cruz',
        address: '',
      });
      closeModal('client');
      loadAllData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleCreatePet = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/pets', {
        method: 'POST',
        body: JSON.stringify({
          ...petForm,
          client_id: Number(petForm.client_id),
          weight_kg: petForm.weight_kg ? Number(petForm.weight_kg) : null,
        }),
      });
      notify('Mascota registrada con su ficha clínica');
      setPetForm((prev) => ({
        ...prev,
        name: '',
        breed: '',
        color: '',
        microchip: '',
        allergies: '',
      }));
      closeModal('pet');
      loadAllData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleCreateAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/appointments', {
        method: 'POST',
        body: JSON.stringify({
          ...appointmentForm,
          branch_id: Number(appointmentForm.branch_id),
          client_id: Number(appointmentForm.client_id),
          pet_id: Number(appointmentForm.pet_id),
          veterinarian_id: appointmentForm.veterinarian_id ? Number(appointmentForm.veterinarian_id) : null,
          duration_minutes: Number(appointmentForm.duration_minutes),
        }),
      });
      notify('Cita agendada en la sucursal');
      setAppointmentForm((prev) => ({ ...prev, reason: '', notes: '' }));
      closeModal('appointment');
      loadAllData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleUpdateAppointmentStatus = async (appointmentId: number, newStatus: string) => {
    try {
      await apiRequest(`/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      notify(`Estado actualizado a: ${newStatus.replace('_', ' ').toUpperCase()}`);
      loadAllData();
      if (selectedCalendarAppt && selectedCalendarAppt.id === appointmentId) {
        setSelectedCalendarAppt((prev: any) => ({ ...prev, status: newStatus }));
      }
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleCreateConsultation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const items =
        consultationForm.insumo_product_id && Number(consultationForm.insumo_qty) > 0
          ? [
              {
                product_id: Number(consultationForm.insumo_product_id),
                quantity: Number(consultationForm.insumo_qty),
                dosage_instructions: consultationForm.insumo_dosage,
              },
            ]
          : [];

      await apiRequest('/consultations', {
        method: 'POST',
        body: JSON.stringify({
          branch_id: Number(consultationForm.branch_id),
          warehouse_id: Number(consultationForm.warehouse_id),
          pet_id: Number(consultationForm.pet_id),
          veterinarian_id: currentUser ? currentUser.id : null,
          visit_type: consultationForm.visit_type,
          weight_kg: consultationForm.weight_kg ? Number(consultationForm.weight_kg) : null,
          temperature_c: consultationForm.temperature_c ? Number(consultationForm.temperature_c) : null,
          reason: consultationForm.reason,
          anamnesis: consultationForm.anamnesis,
          physical_exam: consultationForm.physical_exam,
          diagnosis: consultationForm.diagnosis,
          treatment: consultationForm.treatment,
          prescription: consultationForm.prescription,
          next_visit_date: consultationForm.next_visit_date || null,
          next_visit_reason: consultationForm.next_visit_reason || null,
          items,
        }),
      });
      notify('Atención SOAP registrada y medicación deducida por FEFO');
      setConsultationForm((prev) => ({
        ...prev,
        reason: '',
        anamnesis: '',
        physical_exam: '',
        diagnosis: '',
        treatment: '',
        prescription: '',
        insumo_product_id: '',
      }));
      closeModal('consultation');
      loadAllData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleOpenCash = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetBranchId =
      cashForm.branch_id ||
      (selectedBranchId !== 'all' ? selectedBranchId : '') ||
      (branches[0] ? String(branches[0].id) : '');
    if (!targetBranchId) {
      notify('Selecciona una sucursal válida para abrir la caja.', 'err');
      return;
    }
    try {
      await apiRequest('/cash-registers/open', {
        method: 'POST',
        body: JSON.stringify({
          branch_id: Number(targetBranchId),
          opening_amount: cashForm.opening_amount === '' ? 0 : Number(cashForm.opening_amount),
          notes: cashForm.notes,
        }),
      });
      notify('Turno de caja abierto en la sucursal');
      closeModal('cash');
      loadAllData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const openCloseCashModal = (cash: any) => {
    const expectedCash = Math.max(
      0,
      Number(cash.opening_amount || 0) + Number(cash.cash_sales || 0) - Number(cash.expenses_amount || 0)
    );
    setClosingRegister(cash);
    setCloseCashForm({
      closing_amount: expectedCash.toFixed(2),
      notes: 'Cierre y arqueo de turno completado',
    });
    openModal('closeCash');
  };

  const handleCloseCashSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!closingRegister) return;
    try {
      await apiRequest(`/cash-registers/${closingRegister.id}/close`, {
        method: 'POST',
        body: JSON.stringify({
          closing_amount: closeCashForm.closing_amount === '' ? 0 : Number(closeCashForm.closing_amount),
          notes: closeCashForm.notes || 'Cierre de turno completado',
        }),
      });
      notify('Caja cerrada y arqueada con éxito');
      closeModal('closeCash');
      setClosingRegister(null);
      loadAllData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  // Helper de verificación de stock físico por almacén
  const getWarehouseProductStock = (productId: number, warehouseId: number | string): number => {
    if (!warehouseId) return 0;
    return warehouseStocks
      .filter((ws) => Number(ws.product_id) === Number(productId) && Number(ws.warehouse_id) === Number(warehouseId))
      .reduce((sum, ws) => sum + Number(ws.quantity || 0), 0);
  };

  // Carrito POS con control estricto de Stock
  const addToCart = (product: any) => {
    if (product.type === 'product') {
      const available = getWarehouseProductStock(product.id, posForm.warehouse_id);
      if (available <= 0) {
        notify(`✕ Sin stock: '${product.name}' no tiene existencias en este almacén`, 'err');
        return;
      }
      const existing = posForm.cart.find((c) => c.product_id === product.id);
      const currentQty = existing ? existing.quantity : 0;
      if (currentQty + 1 > available) {
        notify(`Stock insuficiente: Solo hay ${available} unidades de '${product.name}' en este almacén`, 'err');
        return;
      }
    }
    setPosForm((prev) => {
      const existing = prev.cart.find((c) => c.product_id === product.id);
      if (existing) {
        return {
          ...prev,
          cart: prev.cart.map((c) =>
            c.product_id === product.id ? { ...c, quantity: c.quantity + 1 } : c
          ),
        };
      }
      return {
        ...prev,
        cart: [
          ...prev.cart,
          {
            product_id: product.id,
            name: product.name,
            unit_price: Number(product.sale_price),
            quantity: 1,
            type: product.type,
          },
        ],
      };
    });
  };

  const updateCartQty = (productId: number, delta: number) => {
    if (delta > 0) {
      const item = posForm.cart.find((c) => c.product_id === productId);
      if (item && item.type === 'product') {
        const available = getWarehouseProductStock(productId, posForm.warehouse_id);
        if (item.quantity + delta > available) {
          notify(`No puedes agregar más: Stock máximo disponible es ${available} unidades`, 'err');
          return;
        }
      }
    }
    setPosForm((prev) => ({
      ...prev,
      cart: prev.cart
        .map((c) => (c.product_id === productId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0),
    }));
  };

  const removeFromCart = (productId: number) => {
    setPosForm((prev) => ({
      ...prev,
      cart: prev.cart.filter((c) => c.product_id !== productId),
    }));
  };

  const handleCompleteSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (posForm.cart.length === 0) {
      notify('El carrito de venta está vacío', 'err');
      return;
    }
    // Verificación estricta de stock por producto físico
    for (const item of posForm.cart) {
      if (item.type === 'product') {
        const available = getWarehouseProductStock(item.product_id, posForm.warehouse_id);
        if (available < item.quantity) {
          notify(`Venta bloqueada: '${item.name}' no tiene suficiente stock en el almacén seleccionado (Disponible: ${available}, Solicitado: ${item.quantity})`, 'err');
          return;
        }
      }
    }
    try {
      await apiRequest('/sales', {
        method: 'POST',
        body: JSON.stringify({
          branch_id: Number(posForm.branch_id),
          warehouse_id: Number(posForm.warehouse_id),
          client_id: posForm.client_id ? Number(posForm.client_id) : null,
          client_name: posForm.client_name || 'Sin Nombre',
          client_nit: posForm.client_nit || '0',
          document_type: posForm.document_type,
          payment_method: posForm.payment_method,
          payment_proof: posForm.payment_proof || null,
          discount: Number(posForm.discount || 0),
          items: posForm.cart.map((c) => ({ product_id: c.product_id, quantity: c.quantity })),
        }),
      });
      notify('Venta completada, comprobante generado y stock deducido');
      setPosForm((prev) => ({ ...prev, client_id: '', client_name: '', client_nit: '', discount: '0', payment_proof: '', cart: [] }));
      loadAllData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleCreateCashMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movementForm.amount || Number(movementForm.amount) <= 0) {
      notify('El monto del movimiento debe ser mayor a 0 Bs.', 'err');
      return;
    }
    if (!movementForm.concept) {
      notify('El concepto o detalle del movimiento es obligatorio', 'err');
      return;
    }
    try {
      await apiRequest('/cash-movements', {
        method: 'POST',
        body: JSON.stringify({
          branch_id: Number(movementForm.branch_id || (branches[0]?.id || 1)),
          type: movementForm.type,
          category: movementForm.category,
          amount: Number(movementForm.amount),
          concept: movementForm.concept,
          receipt_number: movementForm.receipt_number || null,
          voucher_image: movementForm.voucher_image || null,
        }),
      });
      notify(`Movimiento de ${movementForm.type === 'ingreso' ? 'Ingreso' : 'Egreso'} registrado correctamente`);
      closeModal('cashMovement');
      setMovementForm({
        branch_id: branches[0] ? String(branches[0].id) : '',
        type: 'egreso',
        category: 'Gasto Operativo Menor',
        amount: '',
        concept: '',
        receipt_number: '',
        voucher_image: '',
      });
      loadAllData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  // Demo Login y Switching de Usuarios
  const handleLoginDemo = (email: string, pass: string) => {
    setLoginEmail(email);
    setLoginPassword(pass);
    
    // Buscar coincidencia exacta o por alias/rol en la lista de usuarios
    let found = usersList.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!found) {
      if (email.includes('caja') || email.includes('cajero')) {
        found = usersList.find((u) => u.email.includes('caja') || u.role === 'cajero');
      } else if (email.includes('vet') || email.includes('carla')) {
        found = usersList.find((u) => u.email.includes('carla') || u.email.includes('vet') || u.role === 'veterinario');
      } else if (email.includes('almacen')) {
        found = usersList.find((u) => u.email.includes('almacen') || u.role === 'almacenero');
      } else if (email.includes('admin')) {
        found = usersList.find((u) => u.email.includes('admin') || u.role === 'super_admin');
      }
    }

    if (found) {
      setCurrentUser(found);
      notify(`Sesión iniciada como: ${found.name} (${found.role.toUpperCase()})`);
    } else {
      const role = email.includes('caj') ? 'cajero' : email.includes('almacen') ? 'almacenero' : email.includes('vet') ? 'veterinario' : 'super_admin';
      const fallbackUser = {
        id: 99,
        name: email.includes('caj') ? 'Ana María Suárez (Caja)' : email.includes('almacen') ? 'Lic. Fernando Gutiérrez (Almacén)' : email.includes('vet') ? 'Dra. Carla Méndez (Veterinaria)' : 'Dr. Miguel Rojas (Admin)',
        email,
        role,
      };
      setCurrentUser(fallbackUser);
      notify(`Sesión activa: ${fallbackUser.name}`);
    }

    setIsAuthenticated(true);
    setShowLoginModal(false);
    // Al entrar al panel, los submódulos inician completamente ocultos/colapsados
    setExpandedModules({
      mod_dashboard: false,
      mod_appointments: false,
      mod_clinical: false,
      mod_inventory: false,
      mod_purchases: false,
      mod_pos: false,
      mod_catalog: false,
      mod_organization: false,
    });
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setShowLoginModal(true);
    setExpandedModules({
      mod_dashboard: false,
      mod_appointments: false,
      mod_clinical: false,
      mod_inventory: false,
      mod_purchases: false,
      mod_pos: false,
      mod_catalog: false,
      mod_organization: false,
    });
    notify('Has cerrado sesión');
  };

  const toggleModuleExpand = (groupId: string) => {
    setExpandedModules((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  let activeSubmoduleMeta: SubmoduleItem = MODULE_GROUPS[0].submodules[0];
  let activeModuleGroup: ModuleGroup = MODULE_GROUPS[0];
  for (const grp of MODULE_GROUPS) {
    const found = grp.submodules.find((s) => s.id === activeSubmodule);
    if (found) {
      activeSubmoduleMeta = found;
      activeModuleGroup = grp;
      break;
    }
  }

  const activeBranchObj = branches.find((b) => String(b.id) === String(selectedBranchId));
  const posSubtotal = posForm.cart.reduce((acc, i) => acc + i.unit_price * i.quantity, 0);
  const posTotal = Math.max(0, posSubtotal - Number(posForm.discount || 0));

  useEffect(() => {
    if (posForm.payment_method === 'QR Simple' || modalState.customerQr) {
      const payload = `https://qr.simple.bo/pay?monto=${posTotal.toFixed(2)}&moneda=BOB&banco=${encodeURIComponent(qrSettings.bank_name || 'BANCO_UNION')}&titular=${encodeURIComponent(qrSettings.account_holder || 'VETERINARIA')}&nit=${qrSettings.account_nit || '0'}&glosa=VENTA_POS`;
      QRCode.toDataURL(payload, {
        width: 600,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#042f2e', light: '#ffffff' },
      })
        .then((url) => setDynamicQrCode(url))
        .catch(() => {});
    }
  }, [posForm.payment_method, posTotal, qrSettings, modalState.customerQr]);

  const activeQrImage = (qrSettings.qr_image && qrDisplayMode === 'custom')
    ? qrSettings.qr_image
    : (dynamicQrCode || qrSettings.qr_image || '');

  // ==========================================
  // PANTALLA DE LOGIN CON IMAGEN VETERINARIA Y ADDONS
  // ==========================================
  if (!isAuthenticated || showLoginModal) {
    return (
      <div className={`min-h-screen w-full flex flex-col lg:flex-row ${isDarkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-white text-slate-800'} font-sans`}>
        {/* Lado izquierdo - Visual Fotográfico Veterinario con gradiente Addons Teal */}
        <div 
          className="lg:w-1/2 relative p-5 sm:p-8 lg:p-14 flex flex-col justify-between text-white overflow-hidden lg:min-h-[500px] bg-cover bg-center"
          style={{
            backgroundImage: `linear-gradient(135deg, rgba(15, 23, 42, 0.94) 0%, rgba(10, 70, 76, 0.90) 50%, rgba(13, 130, 138, 0.88) 100%), url('https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?auto=format&fit=crop&w=1600&q=80')`
          }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_25%,rgba(20,184,166,0.35),transparent_70%)] pointer-events-none" />
          
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-teal-200 shadow-sm">
                <PawPrint className="w-5 h-5 text-teal-300" />
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-teal-300 font-bold block">Addons · Software</span>
                <h1 className="font-extrabold text-base tracking-tight text-white">VETERINARIA</h1>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-teal-200 transition"
              title="Cambiar tema claro/oscuro"
            >
              {isDarkMode ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-teal-200" />}
            </button>
          </div>

          <div className="relative z-10 my-4 lg:my-8 space-y-3 lg:space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold bg-white/10 backdrop-blur-md border border-white/20 text-teal-200">
              <Sparkles className="w-3.5 h-3.5 text-teal-300" /> Addons Vet · Red Clínica Multisucursal y Almacenes
            </span>
            <h2 className="hidden md:block text-3xl lg:text-5xl font-black leading-tight tracking-tight text-white drop-shadow-xs">
              Gestiona tus pacientes, inventario clínico y caja desde un solo lugar.
            </h2>
            <div className="hidden sm:flex flex-wrap gap-2 text-xs text-teal-100/90 pt-1">
              <span className="px-3 py-1 rounded-md bg-white/10 backdrop-blur-sm border border-white/15 font-medium">🐶 Ficha SOAP & Vacunas</span>
              <span className="px-3 py-1 rounded-md bg-white/10 backdrop-blur-sm border border-white/15 font-medium">💊 Control FEFO & Lotes</span>
              <span className="px-3 py-1 rounded-md bg-white/10 backdrop-blur-sm border border-white/15 font-medium">💵 POS & QR Simple Bs.</span>
            </div>

            {/* Widget interactivo de Ocupación Clínica estilo la referencia */}
            <div className="hidden lg:block p-4 rounded-xl bg-black/35 backdrop-blur-md border border-white/15 max-w-md mt-4 shadow-lg">
              <div className="flex items-center justify-between text-[11px] font-semibold text-teal-200 mb-2.5">
                <span className="flex items-center gap-1.5"><Stethoscope className="w-3.5 h-3.5 text-teal-300" /> Hospitalización & Boxes</span>
                <span className="bg-emerald-500/30 text-emerald-300 border border-emerald-400/30 px-2 py-0.5 rounded-full text-[10px] font-bold">80% Ocupación</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] font-bold">
                <div className="p-1.5 rounded bg-emerald-500/40 text-emerald-100 border border-emerald-400/30">Box 101 Can</div>
                <div className="p-1.5 rounded bg-cyan-500/40 text-cyan-100 border border-cyan-400/30">Box 102 Fel</div>
                <div className="p-1.5 rounded bg-emerald-500/40 text-emerald-100 border border-emerald-400/30">Box 103 Can</div>
                <div className="p-1.5 rounded bg-amber-500/40 text-amber-100 border border-amber-400/30">Quirófano A</div>
                <div className="p-1.5 rounded bg-cyan-500/40 text-cyan-100 border border-cyan-400/30">Box 201 Fel</div>
                <div className="p-1.5 rounded bg-emerald-500/40 text-emerald-100 border border-emerald-400/30">Triage Cirugía</div>
                <div className="p-1.5 rounded bg-rose-500/40 text-rose-100 border border-rose-400/30">Aislamiento</div>
                <div className="p-1.5 rounded bg-teal-500/40 text-teal-100 border border-teal-400/30">Farmacia Central</div>
              </div>
            </div>
          </div>

          <div className="relative z-10 hidden lg:grid grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15">
              <div className="font-bold flex items-center gap-1.5 mb-1 text-white">
                <WarehouseIcon className="w-4 h-4 text-teal-300" /> Almacén Central & Farmacias
              </div>
              <p className="text-teal-100/80 text-[11px]">Distribución directa a sedes con vencimientos y CPP.</p>
            </div>
            <div className="p-3.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15">
              <div className="font-bold flex items-center gap-1.5 mb-1 text-white">
                <ShoppingCart className="w-4 h-4 text-teal-300" /> POS & QR Simple
              </div>
              <p className="text-teal-100/80 text-[11px]">Cobro integrado por caja, arqueos y facturación en Bs.</p>
            </div>
          </div>

          <div className="relative z-10 hidden lg:flex text-[11px] text-teal-200/70 pt-4 items-center justify-between">
            <span>© 2026 Addons · Soluciones Veterinarias</span>
            <span>Bolivia</span>
          </div>
        </div>

        {/* Lado derecho - Formulario Limpio con Soporte Dark Mode */}
        <div className={`lg:w-1/2 flex items-center justify-center p-5 sm:p-8 lg:p-14 ${isDarkMode ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-800'}`}>
          <div className="w-full max-w-md">
            <div className="flex items-center gap-2.5 mb-6">
              <div className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-950/80 border border-teal-200 dark:border-teal-800 flex items-center justify-center text-[#0d828a] dark:text-teal-400">
                <PawPrint className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">Addons</span>
                <span className="font-bold text-slate-800 dark:text-white text-sm">SISTEMA VETERINARIO</span>
              </div>
            </div>

            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">Bienvenido 👋</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">Ingresa tus credenciales para continuar al panel administrativo.</p>

          <form onSubmit={(e) => { e.preventDefault(); handleLoginDemo(loginEmail, loginPassword); }} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1 block">Correo Electrónico</label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@vetbolivia.bo"
                  className="w-full pl-3.5 pr-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:border-[#0d828a] focus:ring-1 focus:ring-[#0d828a] text-xs outline-none transition"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1 block">Contraseña</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:border-[#0d828a] focus:ring-1 focus:ring-[#0d828a] text-xs outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs tracking-wide transition shadow-sm"
            >
              Iniciar sesión
            </button>
          </form>

          {/* Demos por rol Addons */}
          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider text-center mb-4 flex items-center justify-center gap-1.5">
              <span>✦</span> CUENTAS DE DEMOSTRACIÓN · ADDONS
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleLoginDemo('admin@vetbolivia.bo', 'admin123')}
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#0d828a] hover:bg-teal-50/40 dark:hover:bg-slate-800 text-left transition flex items-center gap-2"
              >
                <div className="p-1.5 rounded-md bg-teal-100 dark:bg-teal-900/60 text-[#0d828a] dark:text-teal-300"><ShieldCheck className="w-4 h-4" /></div>
                <div>
                  <div className="font-semibold text-slate-800 dark:text-white text-xs">Administrador</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Todo el módulo</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleLoginDemo('carla@vetbolivia.bo', 'vet123')}
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#0d828a] hover:bg-teal-50/40 dark:hover:bg-slate-800 text-left transition flex items-center gap-2"
              >
                <div className="p-1.5 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300"><Stethoscope className="w-4 h-4" /></div>
                <div>
                  <div className="font-semibold text-slate-800 dark:text-white text-xs">Veterinaria</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Dra. Carla (Clínica)</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleLoginDemo('caja@vetbolivia.bo', 'caja123')}
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#0d828a] hover:bg-teal-50/40 dark:hover:bg-slate-800 text-left transition flex items-center gap-2"
              >
                <div className="p-1.5 rounded-md bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-300"><Wallet className="w-4 h-4" /></div>
                <div>
                  <div className="font-semibold text-slate-800 dark:text-white text-xs">Caja / POS</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Ana María (Cobros)</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleLoginDemo('almacen@vetbolivia.bo', 'almacen123')}
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#0d828a] hover:bg-teal-50/40 dark:hover:bg-slate-800 text-left transition flex items-center gap-2"
              >
                <div className="p-1.5 rounded-md bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300"><WarehouseIcon className="w-4 h-4" /></div>
                <div>
                  <div className="font-semibold text-slate-800 dark:text-white text-xs">Almacenes</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Stock y kardex</div>
                </div>
              </button>
            </div>
            <p className="text-[11px] text-slate-400 text-center mt-3">
              Elige un rol para cargar sus datos y presiona "Iniciar sesión".
            </p>
          </div>
        </div>
      </div>
    </div>
  );
  }

  // ==========================================
  // PANEL PRINCIPAL IDÉNTICO A LA IMAGEN 3 (CON MODO OSCURO Y MENÚ COLAPSABLE A ÍCONOS)
  // ==========================================
  const isExpandedSidebar = sidebarOpen || mobileMenuOpen;

  return (
    <div className={`min-h-screen flex ${isDarkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-[#f8fafc] text-slate-800'} font-sans text-sm transition-colors duration-150 overflow-x-hidden`}>
      {/* Backdrop móvil para cerrar drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* SIDEBAR RESPONSIVE: DRAWER EN MÓVIL + FLOTANTE/NORMAL EN ESCRITORIO */}
      <aside 
        style={{
          backgroundColor: sidebarIncludeColor ? primaryColor : (isDarkMode ? '#0d1527' : '#0f172a'),
        }}
        className={`fixed inset-y-0 left-0 z-50 w-72 transform transition-all duration-200 text-white flex flex-col shrink-0 select-none shadow-2xl md:shadow-xl ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } md:sticky md:self-start md:z-30 ${sidebarOpen ? 'md:w-72' : 'md:w-20'} ${
          menuStyle === 'floating'
            ? 'md:top-3 md:my-3 md:ml-3 md:rounded-2xl md:h-[calc(100vh-24px)] md:border md:border-white/10'
            : 'md:top-0 md:h-screen'
        } ${isExpandedSidebar ? 'overflow-hidden' : 'overflow-visible'}`}
      >
        {/* Header del Sidebar Addons con logotipo ampliado */}
        <div className={`p-4 border-b border-white/10 flex items-center ${isExpandedSidebar ? 'justify-between' : 'justify-center'}`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white p-2 flex items-center justify-center shrink-0 shadow-sm" style={{ color: primaryColor }}>
              <PawPrint className="w-7 h-7" style={{ color: primaryColor }} />
            </div>
            {isExpandedSidebar && (
              <div className="leading-tight truncate">
                <div className="text-xs uppercase font-bold text-teal-100 tracking-wider">Addons</div>
                <div className="font-extrabold text-base tracking-tight text-white truncate">VETERINARIA</div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition"
            aria-label="Cerrar menú"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navegación con Módulos y Submódulos (Filtrado estricto según permisos del Rol) */}
        <nav className={`p-2.5 space-y-1.5 flex-1 ${isExpandedSidebar ? 'overflow-y-auto overflow-x-hidden' : 'overflow-visible'}`}>
          {MODULE_GROUPS.filter((g) => isModuleGroupAllowed(g.id)).map((group) => {
            const GroupIcon = group.icon;
            const isExpanded = !!expandedModules[group.id];
            const visibleSubs = group.submodules.filter((s) => isSubmoduleAllowed(s.id));
            if (visibleSubs.length === 0) return null;
            const hasActiveChild = visibleSubs.some((s) => s.id === activeSubmodule);
            const isSingleSub = visibleSubs.length === 1;

            if (!isExpandedSidebar) {
              // Modo colapsado con Popover Flotante (solo escritorio)
              const firstSub = visibleSubs[0];
              const isGroupActive = hasActiveChild || activeSubmodule === firstSub.id;
              const isHovered = hoveredGroupId === group.id;

              return (
                <div
                  key={group.id}
                  className="relative group/slim"
                  onMouseEnter={() => setHoveredGroupId(group.id)}
                  onMouseLeave={() => setHoveredGroupId(null)}
                >
                  {isGroupActive && (
                    <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-1.5 h-7 bg-white rounded-r-full shadow-sm z-10" />
                  )}

                  <button
                    type="button"
                    onClick={() => navigateToSubmodule(firstSub.id)}
                    style={{
                      backgroundColor: isGroupActive ? primaryColor : undefined,
                    }}
                    className={`w-14 h-14 mx-auto flex items-center justify-center rounded-2xl transition relative ${
                      isGroupActive
                        ? 'text-white shadow-xs font-bold'
                        : 'text-teal-100/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <GroupIcon className="w-7 h-7" />
                  </button>

                  {isHovered && (
                    <div 
                      className="absolute left-full top-0 ml-3 z-50 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-800 p-4 animate-in fade-in zoom-in-95 duration-100 select-text"
                      onMouseEnter={() => setHoveredGroupId(group.id)}
                      onMouseLeave={() => setHoveredGroupId(null)}
                    >
                      <div className="flex items-center gap-3 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
                        <GroupIcon className="w-5 h-5 shrink-0" style={{ color: primaryColor }} />
                        <span className="font-bold text-slate-800 dark:text-white text-sm tracking-tight">
                          {group.label}
                        </span>
                      </div>

                      <div className="border-l-2 pl-2.5 space-y-1" style={{ borderColor: primaryColor }}>
                        {visibleSubs.map((sub) => {
                          const isSubActive = activeSubmodule === sub.id;
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => navigateToSubmodule(sub.id)}
                              style={{
                                color: isSubActive ? primaryColor : undefined,
                              }}
                              className={`w-full text-left text-xs py-2 px-2.5 rounded-lg transition flex items-center gap-2 ${
                                isSubActive
                                  ? 'font-bold bg-slate-100/70 dark:bg-slate-800/80'
                                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60 font-medium'
                              }`}
                            >
                              <span className="text-sm opacity-70 leading-none">•</span>
                              <span className="truncate">{sub.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            if (isSingleSub) {
              const sub = visibleSubs[0];
              const isSubActive = activeSubmodule === sub.id;
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => navigateToSubmodule(sub.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition ${
                    isSubActive
                      ? 'bg-white/15 text-white font-semibold shadow-2xs'
                      : 'text-white/90 hover:bg-white/10 hover:text-white font-medium'
                  }`}
                >
                  <span className="flex items-center gap-3.5">
                    <GroupIcon className="w-5 h-5 shrink-0 text-white" />
                    <span className="text-[13.5px]">{group.label}</span>
                  </span>
                </button>
              );
            }

            return (
              <div key={group.id} className="rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleModuleExpand(group.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition text-white hover:bg-white/10 ${
                    hasActiveChild ? 'font-semibold text-white' : 'font-medium text-white/95'
                  }`}
                >
                  <span className="flex items-center gap-3.5">
                    <GroupIcon className="w-5 h-5 shrink-0 text-white" />
                    <span className="text-[13.5px]">{group.label}</span>
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-white shrink-0 stroke-[2.5]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-white/80 shrink-0 stroke-[2.5]" />
                  )}
                </button>

                {isExpanded && (
                  <div className="mt-1 ml-5 pl-3.5 border-l border-white/30 space-y-1 my-1">
                    {visibleSubs.map((sub) => {
                      const isSubActive = activeSubmodule === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => navigateToSubmodule(sub.id)}
                          className={`w-full flex items-center justify-between py-1.5 px-2 rounded-lg text-[13px] transition text-left ${
                            isSubActive
                              ? 'font-bold text-white'
                              : 'font-medium text-white/85 hover:text-white hover:bg-white/10'
                          }`}
                        >
                          <span className="flex items-center gap-3 truncate">
                            {isSubActive ? (
                              <span className="w-3.5 h-3.5 rounded-full bg-white flex items-center justify-center shrink-0 shadow-2xs">
                                <span
                                  className="w-1.5 h-1.5 rounded-full"
                                  style={{ backgroundColor: primaryColor }}
                                />
                              </span>
                            ) : (
                              <span className="w-1.5 h-1.5 rounded-full bg-white/75 shrink-0 ml-1 mr-1" />
                            )}
                            <span className="truncate">{sub.label}</span>
                          </span>
                          {sub.badge && (
                            <span className="text-[10px] px-2 py-0.5 bg-white/20 text-white rounded-full font-mono font-bold">
                              {sub.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer del Sidebar */}
        <div className={`p-4 border-t border-white/10 flex items-center ${isExpandedSidebar ? 'justify-between' : 'justify-center'} text-xs text-teal-100/80`}>
          {isExpandedSidebar ? (
            <>
              <span className="font-semibold">© 2026 Addons</span>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowLoginModal(true);
                }}
                title="Cambiar usuario o cerrar sesión"
                className="p-1.5 hover:bg-white/10 rounded-lg transition text-white"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <span className="text-xs font-bold">© 2026</span>
          )}
        </div>
      </aside>

      {/* ÁREA DE CONTENIDO */}
      <div className="flex-1 flex flex-col min-w-0 w-full">
        {/* HEADER SUPERIOR RESPONSIVE CON BOTÓN APP PWA */}
        <header className="h-14 sm:h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-20 shadow-xs transition-colors duration-150">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {/* Botón Hamburguesa: Drawer en móvil / Colapso en escritorio */}
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth < 768) {
                  setMobileMenuOpen((prev) => !prev);
                } else {
                  setSidebarOpen((prev) => !prev);
                }
              }}
              title="Menú de navegación"
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center justify-center shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <span className="text-slate-500 dark:text-slate-400 font-medium text-xs sm:text-sm flex items-center gap-1.5 sm:gap-2 min-w-0 truncate">
              <span className="hidden sm:inline">{activeModuleGroup.label}</span>
              {activeSubmoduleMeta.label !== activeModuleGroup.label ? (
                <>
                  <span className="hidden sm:inline">/</span>
                  <span className="text-slate-800 dark:text-white font-bold truncate max-w-[115px] sm:max-w-none">
                    {activeSubmoduleMeta.label}
                  </span>
                </>
              ) : (
                <span className="sm:hidden text-slate-800 dark:text-white font-bold truncate">
                  {activeModuleGroup.label}
                </span>
              )}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Selector de Sucursal compacto en móvil */}
            <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 sm:px-3 py-1.5 text-xs max-w-[122px] sm:max-w-[230px]">
              <Building2 className="w-3.5 h-3.5 text-[#0d828a] dark:text-teal-400 shrink-0" />
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className="w-full truncate bg-transparent font-medium text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer text-[11px] sm:text-xs"
              >
                <option value="all" className="dark:bg-slate-800">Todas las sucursales</option>
                {branches.map((b) => (
                  <option key={b.id} value={String(b.id)} className="dark:bg-slate-800">
                    {b.name} ({b.city})
                  </option>
                ))}
              </select>
            </div>

            {/* Botón Instalar App (PWA) con Popover estilo Referencia */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowInstallPopover((prev) => !prev);
                  setShowThemePopover(false);
                }}
                title={isStandaloneApp ? 'App instalada' : 'Instalar versión App en tu teléfono o PC'}
                className="relative p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center justify-center"
                style={{ color: showInstallPopover || !isStandaloneApp ? primaryColor : undefined }}
              >
                <Smartphone className="w-4 h-4" />
                {!isStandaloneApp && (
                  <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900" />
                )}
              </button>

              {showInstallPopover && (
                <div className="fixed sm:absolute right-3 sm:right-0 top-15 sm:top-full sm:mt-2 z-50 w-72 sm:w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-800 p-4 animate-in fade-in zoom-in-95 duration-100 text-slate-800 dark:text-white">
                  <div className="flex items-start gap-3">
                    <img
                      src="/icon-192.png"
                      alt="Addons Veterinaria"
                      className="w-11 h-11 rounded-xl shrink-0 shadow-xs border border-slate-200 dark:border-slate-700"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-sm text-slate-900 dark:text-white leading-tight">
                        Addons Veterinaria
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Instálala como una app más
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowInstallPopover(false)}
                      className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
                    Ábrela desde el escritorio o la pantalla de inicio de tu teléfono, en su propia ventana y más rápido.
                  </p>

                  {isStandaloneApp ? (
                    <div className="mt-3 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      Ya estás usando la App instalada
                    </div>
                  ) : deferredInstallPrompt ? (
                    <button
                      type="button"
                      onClick={handleTriggerPwaInstall}
                      className="mt-3 w-full py-2.5 px-4 rounded-xl bg-[#0d828a] hover:bg-[#0b6e75] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition"
                    >
                      <Download className="w-4 h-4" />
                      Instalar App
                    </button>
                  ) : isIosDevice ? (
                    <div className="mt-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
                      <div className="font-bold text-slate-800 dark:text-white">Cómo instalar en iPhone / iPad:</div>
                      <div>1. Toca el botón <strong>Compartir</strong> en la barra de Safari.</div>
                      <div>2. Selecciona <strong>&ldquo;Agregar a pantalla de inicio&rdquo;</strong>.</div>
                    </div>
                  ) : (
                    <div className="mt-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
                      <div className="font-bold text-slate-800 dark:text-white">Instalar desde el navegador:</div>
                      <div>Abre el menú del navegador (<strong>⋮</strong>) y toca <strong>&ldquo;Instalar aplicación&rdquo;</strong> o <strong>&ldquo;Agregar a pantalla principal&rdquo;</strong>.</div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Popover de Personalización de Tema e Interfaz */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowThemePopover(!showThemePopover);
                  setShowInstallPopover(false);
                }}
                title="Personalizar Tema y Menú"
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition flex items-center justify-center"
                style={{ color: showThemePopover ? primaryColor : undefined }}
              >
                <Palette className="w-4 h-4" />
              </button>

              {showThemePopover && (
                <div className="absolute right-0 top-full mt-2 z-50 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200/90 dark:border-slate-800 p-4 animate-in fade-in zoom-in-95 duration-100 text-slate-800 dark:text-white select-none">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2.5">
                    Color primario
                  </div>

                  {/* Grid de círculos de colores primarios (6 columnas exactas a la referencia) */}
                  <div className="grid grid-cols-6 gap-2 w-fit mb-3">
                    {[
                      { color: '#0d828a', name: 'Teal' },
                      { color: '#06b6d4', name: 'Cyan' },
                      { color: '#2563eb', name: 'Azul' },
                      { color: '#4f46e5', name: 'Índigo' },
                      { color: '#7c3aed', name: 'Púrpura' },
                      { color: '#059669', name: 'Esmeralda' },
                      { color: '#ea580c', name: 'Naranja' },
                      { color: '#dc2626', name: 'Rojo' },
                      { color: '#1e293b', name: 'Pizarra' },
                    ].map((c) => (
                      <button
                        key={c.color}
                        type="button"
                        onClick={() => {
                          setPrimaryColor(c.color);
                          localStorage.setItem('vet_primary_color', c.color);
                          document.documentElement.style.setProperty('--primary-color', c.color);
                        }}
                        style={{ backgroundColor: c.color }}
                        className="w-6 h-6 rounded-full transition-transform hover:scale-105 flex items-center justify-center shadow-2xs"
                        title={c.name}
                      >
                        {primaryColor === c.color && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                      </button>
                    ))}
                  </div>

                  {/* Checkbox Incluir Sidebar */}
                  <label className="flex items-center gap-2 text-xs font-normal text-slate-700 dark:text-slate-300 cursor-pointer my-3 select-none">
                    <input
                      type="checkbox"
                      checked={sidebarIncludeColor}
                      onChange={(e) => {
                        setSidebarIncludeColor(e.target.checked);
                        localStorage.setItem('vet_sidebar_include_color', String(e.target.checked));
                      }}
                      style={{ accentColor: primaryColor }}
                      className="w-4 h-4 rounded cursor-pointer"
                    />
                    <span>Incluir Sidebar</span>
                  </label>

                  {/* Separador sutil */}
                  <div className="border-t border-slate-100 dark:border-slate-800 my-2.5" />

                  {/* Estilo del menú */}
                  <div>
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2.5">
                      Estilo del menú
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-center text-xs">
                      {/* Opción Flotante */}
                      <button
                        type="button"
                        onClick={() => {
                          setMenuStyle('floating');
                          localStorage.setItem('vet_menu_style', 'floating');
                        }}
                        style={{
                          borderColor: menuStyle === 'floating' ? primaryColor : undefined,
                        }}
                        className={`p-2 rounded-xl transition flex flex-col items-center gap-1.5 cursor-pointer ${
                          menuStyle === 'floating'
                            ? 'border-2 bg-slate-50/70 dark:bg-slate-800/60 font-semibold'
                            : 'border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-500'
                        }`}
                      >
                        <div className="w-full h-11 rounded-md bg-slate-100/90 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 p-1 flex gap-1 items-center relative overflow-hidden">
                          {/* Mini barra lateral flotante */}
                          <div
                            className="w-2.5 h-7 rounded-[2px] shrink-0 shadow-2xs"
                            style={{ backgroundColor: primaryColor }}
                          />
                          {/* Mini vista previa de contenido */}
                          <div className="flex-1 flex flex-col gap-1 py-0.5">
                            <div className="w-full h-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                            <div className="w-3/4 h-1 rounded-full bg-slate-200 dark:bg-slate-700" />
                          </div>
                        </div>
                        <span
                          className="text-[11px]"
                          style={{ color: menuStyle === 'floating' ? primaryColor : undefined }}
                        >
                          Flotante
                        </span>
                      </button>

                      {/* Opción Normal */}
                      <button
                        type="button"
                        onClick={() => {
                          setMenuStyle('normal');
                          localStorage.setItem('vet_menu_style', 'normal');
                        }}
                        style={{
                          borderColor: menuStyle === 'normal' ? primaryColor : undefined,
                        }}
                        className={`p-2 rounded-xl transition flex flex-col items-center gap-1.5 cursor-pointer ${
                          menuStyle === 'normal'
                            ? 'border-2 bg-slate-50/70 dark:bg-slate-800/60 font-semibold'
                            : 'border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-500'
                        }`}
                      >
                        <div className="w-full h-11 rounded-md bg-slate-100/90 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 p-1 flex gap-1 items-center relative overflow-hidden">
                          {/* Mini barra lateral normal continua */}
                          <div
                            className="w-3.5 h-[calc(100%+8px)] -my-1 -ml-1 shrink-0"
                            style={{ backgroundColor: primaryColor }}
                          />
                          {/* Mini vista previa de contenido */}
                          <div className="flex-1 flex flex-col gap-1 py-0.5 pl-0.5">
                            <div className="w-full h-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                            <div className="w-3/4 h-1 rounded-full bg-slate-200 dark:bg-slate-700" />
                          </div>
                        </div>
                        <span
                          className="text-[11px]"
                          style={{ color: menuStyle === 'normal' ? primaryColor : undefined }}
                        >
                          Normal
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Toggle Modo Oscuro / Modo Claro */}
            <button
              type="button"
              onClick={() => setIsDarkMode(!isDarkMode)}
              title={isDarkMode ? "Cambiar a Modo Claro" : "Cambiar a Modo Oscuro"}
              className="p-1.5 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition rounded-lg"
            >
              {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-500" />}
            </button>

            {/* Perfil del Usuario Interactivo */}
            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200 dark:border-slate-800">
              <div className="text-right hidden sm:block">
                <div className="font-semibold text-slate-800 dark:text-white text-xs">
                  {currentUser?.name || 'Administrador (DEMO)'}
                </div>
                <div className="text-[10px] text-slate-400">
                  {currentUser?.email || 'admin@vetbolivia.bo'}
                </div>
              </div>
              <div
                title={`Usuario activo: ${currentUser?.name || 'Admin'} (${currentUser?.role || 'admin'})`}
                className="w-8 h-8 rounded-full text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0"
                style={{ backgroundColor: primaryColor }}
              >
                {currentUser?.name ? currentUser.name.charAt(0) : 'A'}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Cambiar de rol / Cerrar sesión"
                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 rounded-lg transition"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Botón Sincronizar */}
            <button
              onClick={loadAllData}
              title="Sincronizar datos"
              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#0d828a]' : ''}`} />
            </button>
          </div>
        </header>

        {/* Notificación Toast */}
        {toast && (
          <div
            className={`mx-6 mt-3 px-4 py-2.5 rounded-lg border flex items-center justify-between text-xs font-medium shadow-sm transition-all ${
              toast.type === 'ok'
                ? 'bg-teal-50 border-teal-300 text-teal-900'
                : 'bg-rose-50 border-rose-300 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 text-teal-600" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600" />
              )}
              <span>{toast.text}</span>
            </div>
            <button onClick={() => setToast(null)}>
              <X className="w-3.5 h-3.5 opacity-60 hover:opacity-100" />
            </button>
          </div>
        )}

        {/* CUERPO PRINCIPAL */}
        <main className="p-3 sm:p-6 space-y-5 sm:space-y-6 flex-1 overflow-y-auto overflow-x-hidden">
          {/* VERIFICACIÓN DE RESTRICCIÓN DE ACCESO POR ROL */}
          {!isSubmoduleAllowed(activeSubmodule) ? (
            <div className="max-w-md mx-auto my-16 p-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-center shadow-lg animate-in fade-in zoom-in-95">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-4 border border-amber-200 dark:border-amber-900/50">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-800 dark:text-white mb-1.5">
                Acceso Restringido al Módulo
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                Tu perfil de usuario (<strong>{currentUser?.name || 'Usuario'}</strong> con rol <strong>{currentUser?.role?.toUpperCase()}</strong>) no tiene los privilegios habilitados para ver o gestionar esta sección.
              </p>
              <button
                type="button"
                onClick={() => setActiveSubmodule('dash_kpis')}
                className="px-5 py-2.5 rounded-xl bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs transition shadow-sm"
              >
                Volver a la Pantalla de Inicio
              </button>
            </div>
          ) : (
            <>
          {/* =========================================================
              1. INICIO: FICHAS DE ACCESO POR ROL + RESUMEN OPERATIVO
             ========================================================= */}
          {activeSubmodule === 'dash_kpis' && (() => {
            const currentRoleLabel =
              rolesList.find((r) => (r.code || '').toLowerCase() === (currentUser?.role || '').toLowerCase())?.name ||
              currentUser?.role ||
              'Administrador';
            const expiringCount = dashboardData?.expiring_lots?.length ?? 0;
            const lowStockCount = dashboardData?.low_stock_products?.length ?? 0;
            const openCashCount = filteredCashRegisters.filter((c) => c.status === 'open').length;
            const activeProductsCount = products.filter((p) => p.type === 'product').length;
            const activeServicesCount = products.filter((p) => p.type === 'service').length;

            const homeTileSections: {
              id: string;
              title: string;
              tiles: {
                key: string;
                subId: SubmoduleId;
                title: string;
                subtitle: string;
                icon: any;
                colorClass: string;
                badge?: string;
              }[];
            }[] = [
              {
                id: 'sec_pos',
                title: 'Vender y Caja',
                tiles: [
                  {
                    key: 'tile_pos_terminal',
                    subId: 'pos_terminal',
                    title: 'Punto de venta',
                    subtitle: 'Cobra a tus clientes en Efectivo, QR o Tarjeta',
                    icon: ShoppingCart,
                    colorClass: 'bg-purple-600 hover:bg-purple-700 shadow-purple-600/20',
                  },
                  {
                    key: 'tile_pos_sales',
                    subId: 'pos_sales',
                    title: 'Ver lista de ventas',
                    subtitle: `${filteredSales.length} comprobante(s) y recibos emitidos`,
                    icon: Receipt,
                    colorClass: 'bg-orange-500 hover:bg-orange-600 shadow-orange-500/20',
                  },
                  {
                    key: 'tile_pos_cash',
                    subId: 'pos_cash',
                    title: 'Mi caja / Arqueos',
                    subtitle: openCashCount > 0 ? `${openCashCount} caja(s) abierta(s) ahora` : 'Abre o cierra tu turno de caja',
                    icon: Wallet,
                    colorClass: 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20',
                  },
                  {
                    key: 'tile_pos_movements',
                    subId: 'pos_cash_movements',
                    title: 'Ingresos y Egresos',
                    subtitle: `${filteredCashMovements.length} movimiento(s) y gastos de caja`,
                    icon: ArrowLeftRight,
                    colorClass: 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/20',
                  },
                ],
              },
              {
                id: 'sec_clinic',
                title: 'Agenda y Atención Clínica',
                tiles: [
                  {
                    key: 'tile_cli_calendar',
                    subId: 'cli_calendar_view',
                    title: 'Calendario Visual',
                    subtitle: 'Programación de cirugías, vacunas y turnos',
                    icon: Calendar,
                    colorClass: 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20',
                  },
                  {
                    key: 'tile_cli_appointments',
                    subId: 'cli_appointments',
                    title: 'Agenda y Turnos',
                    subtitle: `${filteredAppointments.length} cita(s) registrada(s)`,
                    icon: ClipboardCheck,
                    colorClass: 'bg-teal-600 hover:bg-teal-700 shadow-teal-600/20',
                  },
                  {
                    key: 'tile_cli_consultations',
                    subId: 'cli_consultations',
                    title: 'Consultas & SOAP',
                    subtitle: `${filteredConsultations.length} historia(s) y recetas médicas`,
                    icon: Stethoscope,
                    colorClass: 'bg-violet-600 hover:bg-violet-700 shadow-violet-600/20',
                  },
                  {
                    key: 'tile_cli_pets',
                    subId: 'cli_pets',
                    title: 'Pacientes (Mascotas)',
                    subtitle: `${pets.length} mascota(s) con ficha clínica`,
                    icon: PawPrint,
                    colorClass: 'bg-pink-600 hover:bg-pink-700 shadow-pink-600/20',
                  },
                  {
                    key: 'tile_cli_clients',
                    subId: 'cli_clients',
                    title: 'Propietarios (Clientes)',
                    subtitle: `${clients.length} tutor(es) para facturación y citas`,
                    icon: Users,
                    colorClass: 'bg-cyan-600 hover:bg-cyan-700 shadow-cyan-600/20',
                  },
                ],
              },
              {
                id: 'sec_inventory',
                title: 'Productos e Inventario',
                tiles: [
                  {
                    key: 'tile_inv_stocks',
                    subId: 'inv_stocks',
                    title: 'Existencias por Almacén',
                    subtitle: `${filteredWarehouseStocks.length} lote(s) disponibles y costo CPP`,
                    icon: WarehouseIcon,
                    colorClass: 'bg-sky-500 hover:bg-sky-600 shadow-sky-500/20',
                  },
                  {
                    key: 'tile_inv_expiring',
                    subId: 'inv_stocks',
                    title: 'Por vencer / Alertas',
                    subtitle: `${expiringCount} por vencer · ${lowStockCount} stock bajo`,
                    icon: AlertTriangle,
                    colorClass: 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20',
                    badge: expiringCount > 0 ? `${expiringCount} alerta(s)` : undefined,
                  },
                  {
                    key: 'tile_inv_transfers',
                    subId: 'inv_transfers',
                    title: 'Traspasos entre Sedes',
                    subtitle: `${transfers.length} envío(s) FEFO entre almacenes`,
                    icon: ArrowLeftRight,
                    colorClass: 'bg-teal-600 hover:bg-teal-700 shadow-teal-600/20',
                  },
                  {
                    key: 'tile_inv_kardex',
                    subId: 'inv_kardex',
                    title: 'Kardex Valorizado',
                    subtitle: `${filteredKardex.length} entrada(s) y salida(s) en Bs.`,
                    icon: History,
                    colorClass: 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20',
                  },
                  {
                    key: 'tile_cat_products',
                    subId: 'cat_products',
                    title: 'Lista de Productos',
                    subtitle: `${activeProductsCount} fármacos, fotos y precios`,
                    icon: Package,
                    colorClass: 'bg-fuchsia-600 hover:bg-fuchsia-700 shadow-fuchsia-600/20',
                  },
                  {
                    key: 'tile_cat_services',
                    subId: 'cat_services',
                    title: 'Servicios Clínicos',
                    subtitle: `${activeServicesCount} consultas, cirugías y estética`,
                    icon: Activity,
                    colorClass: 'bg-indigo-500 hover:bg-indigo-600 shadow-indigo-500/20',
                  },
                  {
                    key: 'tile_cat_categories',
                    subId: 'cat_categories',
                    title: 'Categorías',
                    subtitle: `${categories.length} clasificación(es) activas`,
                    icon: Tags,
                    colorClass: 'bg-violet-500 hover:bg-violet-600 shadow-violet-500/20',
                  },
                ],
              },
              {
                id: 'sec_purchases',
                title: 'Compras y Proveedores',
                tiles: [
                  {
                    key: 'tile_pur_entries',
                    subId: 'pur_entries',
                    title: 'Recepción de Compras',
                    subtitle: `${filteredPurchaseEntries.length} ingreso(s) de lote y costo CPP`,
                    icon: Truck,
                    colorClass: 'bg-orange-600 hover:bg-orange-700 shadow-orange-600/20',
                  },
                  {
                    key: 'tile_pur_suppliers',
                    subId: 'pur_suppliers',
                    title: 'Proveedores',
                    subtitle: `${suppliers.length} laboratorio(s) e importadoras`,
                    icon: UserCheck,
                    colorClass: 'bg-emerald-700 hover:bg-emerald-800 shadow-emerald-700/20',
                  },
                ],
              },
              {
                id: 'sec_reports',
                title: 'Reportes y Analítica Gráfica',
                tiles: [
                  {
                    key: 'tile_rep_sales',
                    subId: 'rep_sales',
                    title: 'Reporte de Ventas',
                    subtitle: 'Gráficos de ventas netas vs utilidad bruta',
                    icon: TrendingUp,
                    colorClass: 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20',
                  },
                  {
                    key: 'tile_rep_profitability',
                    subId: 'rep_profitability',
                    title: 'Rentabilidad',
                    subtitle: 'Margen real por fármaco, servicio y egresos',
                    icon: DollarSign,
                    colorClass: 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20',
                  },
                  {
                    key: 'tile_rep_purchases',
                    subId: 'rep_purchases',
                    title: 'Reporte de Compras',
                    subtitle: 'Inversión por período y proveedor',
                    icon: Truck,
                    colorClass: 'bg-orange-500 hover:bg-orange-600 shadow-orange-500/20',
                  },
                  {
                    key: 'tile_rep_inventory',
                    subId: 'rep_inventory',
                    title: 'Reporte de Inventario',
                    subtitle: 'Valorización CPP y alertas FEFO',
                    icon: BarChart3,
                    colorClass: 'bg-sky-600 hover:bg-sky-700 shadow-sky-600/20',
                  },
                  {
                    key: 'tile_rep_cash',
                    subId: 'rep_cash',
                    title: 'Reporte de Caja',
                    subtitle: 'Flujo comparativo de ingresos y egresos',
                    icon: Wallet,
                    colorClass: 'bg-teal-600 hover:bg-teal-700 shadow-teal-600/20',
                  },
                ],
              },
              {
                id: 'sec_admin',
                title: 'Administración y Sucursales',
                tiles: [
                  {
                    key: 'tile_org_branches',
                    subId: 'org_branches',
                    title: 'Sucursales',
                    subtitle: `${branches.length} sede(s) activas en la red`,
                    icon: Building2,
                    colorClass: 'bg-slate-700 hover:bg-slate-800 shadow-slate-700/20',
                  },
                  {
                    key: 'tile_org_warehouses',
                    subId: 'org_warehouses',
                    title: 'Almacenes',
                    subtitle: `${filteredWarehouses.length} depósito(s) y farmacias`,
                    icon: Layers,
                    colorClass: 'bg-cyan-700 hover:bg-cyan-800 shadow-cyan-700/20',
                  },
                  {
                    key: 'tile_org_users',
                    subId: 'org_users',
                    title: 'Usuarios y Sedes',
                    subtitle: `${usersList.length} colaborador(es) registrados`,
                    icon: Users,
                    colorClass: 'bg-blue-700 hover:bg-blue-800 shadow-blue-700/20',
                  },
                  {
                    key: 'tile_org_roles',
                    subId: 'org_roles',
                    title: 'Roles y Permisos',
                    subtitle: `${rolesList.length} perfil(es) de autorización`,
                    icon: ShieldCheck,
                    colorClass: 'bg-indigo-700 hover:bg-indigo-800 shadow-indigo-700/20',
                  },
                ],
              },
            ];

            const visibleSections = homeTileSections
              .map((sec) => ({
                ...sec,
                tiles: sec.tiles.filter((t) => isSubmoduleAllowed(t.subId)),
              }))
              .filter((sec) => sec.tiles.length > 0);

            return (
            <div className="space-y-6">
              {/* Encabezado limpio estilo Launcher */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/70 text-[#0d828a] flex items-center justify-center font-bold border border-teal-100 dark:border-teal-900/60">
                      <LayoutDashboard className="w-5 h-5" />
                    </div>
                    <span>Hola, {currentUser?.name || 'Administrador'}</span>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                      {currentRoleLabel}
                    </span>
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
                    ¿Qué quieres hacer? Elige una opción según tus permisos.{' '}
                    <span className="text-slate-400">
                      ({activeBranchObj ? `Sucursal activa: ${activeBranchObj.name}` : 'Todas tus sucursales'})
                    </span>
                  </p>
                </div>

                {/* Selector entre Fichas de Acceso Rápido y Resumen Operativo */}
                <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setHomeViewMode('tiles')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                      homeViewMode === 'tiles'
                        ? 'bg-white text-[#0d828a] dark:bg-[#0d828a] dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    Fichas de Acceso
                  </button>
                  <button
                    type="button"
                    onClick={() => setHomeViewMode('summary')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                      homeViewMode === 'summary'
                        ? 'bg-white text-[#0d828a] dark:bg-[#0d828a] dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Activity className="w-3.5 h-3.5" />
                    Resumen Operativo
                  </button>
                </div>
              </div>

              {homeViewMode === 'tiles' ? (
                <div className="space-y-7">
                  {visibleSections.length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center">
                      <Lock className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                      <div className="font-bold text-slate-700 dark:text-slate-200">Sin módulos asignados</div>
                      <p className="text-xs text-slate-400 mt-1">
                        Tu rol actual aún no tiene módulos habilitados. Solicita acceso al Administrador.
                      </p>
                    </div>
                  ) : (
                    visibleSections.map((section) => (
                      <div key={section.id} className="space-y-3">
                        <h3 className="text-sm font-bold text-slate-600 dark:text-slate-300 tracking-wide">
                          {section.title}
                        </h3>
                        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                          {section.tiles.map((tile) => {
                            const TileIcon = tile.icon;
                            return (
                              <button
                                key={tile.key}
                                type="button"
                                onClick={() => {
                                  setActiveSubmodule(tile.subId);
                                  setTableSearch('');
                                }}
                                className={`group relative ${tile.colorClass} text-white rounded-2xl p-4 sm:p-6 min-h-[126px] sm:min-h-[152px] flex flex-col items-center justify-center text-center shadow-sm hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 cursor-pointer overflow-hidden`}
                              >
                                {tile.badge && (
                                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-[10px] font-bold tracking-wide">
                                    {tile.badge}
                                  </span>
                                )}
                                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-white/15 group-hover:bg-white/25 flex items-center justify-center mb-2 sm:mb-3 transition">
                                  <TileIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                                </div>
                                <div className="font-bold text-sm sm:text-base leading-snug">
                                  {tile.title}
                                </div>
                                <div className="text-[11px] sm:text-xs text-white/85 mt-1 leading-relaxed max-w-[230px]">
                                  {tile.subtitle}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                dashboardData && (
                  <div className="space-y-6">
                    {/* Botones de acción rápida filtrados por rol */}
                    {(isSubmoduleAllowed('cli_appointments') || isSubmoduleAllowed('pos_terminal')) && (
                      <div className="flex flex-wrap items-center justify-end gap-3">
                        {isSubmoduleAllowed('cli_appointments') && (
                          <button
                            type="button"
                            onClick={() => openModal('appointment')}
                            className="px-4 py-2.5 rounded-xl bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-sm flex items-center gap-2 shadow-sm transition"
                          >
                            <Plus className="w-4 h-4" /> Nueva cita
                          </button>
                        )}
                        {isSubmoduleAllowed('pos_terminal') && (
                          <button
                            type="button"
                            onClick={() => setActiveSubmodule('pos_terminal')}
                            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center gap-2 shadow-sm transition"
                          >
                            <ShoppingCart className="w-4 h-4" /> Cobrar POS
                          </button>
                        )}
                      </div>
                    )}

              {/* 4 Tarjetas de Métricas idénticas a la imagen 3 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {/* 1. Ocupados ahora */}
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold shrink-0">
                    <PawPrint className="w-7 h-7" />
                  </div>
                  <div>
                    <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight">
                      {dashboardData.kpis.pets_count} / {dashboardData.kpis.pets_count + 5}
                    </div>
                    <div className="text-sm text-slate-700 dark:text-slate-200 font-semibold mt-1">
                      Pacientes en atención
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      0% hospitalizados · {dashboardData.kpis.clients_count} tutores
                    </div>
                  </div>
                </div>

                {/* 2. Ingresos de hoy */}
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-cyan-50 dark:bg-cyan-950/70 text-cyan-600 dark:text-cyan-400 flex items-center justify-center font-bold shrink-0">
                    <ArrowDownRight className="w-7 h-7" />
                  </div>
                  <div>
                    <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight">
                      {dashboardData.upcoming_appointments.length}
                    </div>
                    <div className="text-sm text-slate-700 dark:text-slate-200 font-semibold mt-1">
                      Ingresos de hoy
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Citas programadas
                    </div>
                  </div>
                </div>

                {/* 3. Salidas de hoy */}
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold shrink-0">
                    <ArrowUpRight className="w-7 h-7" />
                  </div>
                  <div>
                    <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight">
                      {consultations.length}
                    </div>
                    <div className="text-sm text-slate-700 dark:text-slate-200 font-semibold mt-1">
                      Salidas de hoy
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Altas médicas y recetas
                    </div>
                  </div>
                </div>

                {/* 4. Cajas abiertas */}
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-sky-50 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold shrink-0">
                    <Wallet className="w-7 h-7" />
                  </div>
                  <div>
                    <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight">
                      {cashRegisters.filter((c) => c.status === 'open').length || 1}
                    </div>
                    <div className="text-sm text-slate-700 dark:text-slate-200 font-semibold mt-1">
                      Cajas abiertas
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Bs. {dashboardData.kpis.total_sales_bs.toFixed(2)} en ventas
                    </div>
                  </div>
                </div>
              </div>

              {/* Fila intermedia: Próximos ingresos y salidas (2/3) + Cobrado hoy (1/3) */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Próximos ingresos y salidas */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs">
                  <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800 mb-4">
                    <div className="font-bold text-slate-800 dark:text-white text-sm flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-[#0d828a]" />
                      Próximos ingresos y turnos
                    </div>
                    <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <span>7 días</span>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-4 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
                      <span>Ingresos ({dashboardData.upcoming_appointments.length})</span>
                      <span className="text-slate-400">Salidas (0) Ninguno.</span>
                    </div>

                    {dashboardData.upcoming_appointments.length === 0 ? (
                      <p className="text-sm text-slate-400 py-6 text-center">No hay atenciones pendientes para hoy.</p>
                    ) : (
                      dashboardData.upcoming_appointments.map((ap: any) => (
                        <div
                          key={ap.id}
                          className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-sm"
                        >
                          <div>
                            <div className="font-bold text-slate-800 dark:text-white">
                              CITA-{String(ap.id).padStart(5, '0')} · {ap.client?.name || 'Cliente'} ({ap.pet?.name || 'Mascota'})
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                              {new Date(ap.scheduled_at).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })} · Sede: {ap.branch?.name} · Motivo: {ap.reason}
                            </div>
                          </div>
                          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" /> Confirmada
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Cobrado hoy */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="font-bold text-slate-800 dark:text-white text-sm flex items-center gap-2 pb-3.5 border-b border-slate-100 dark:border-slate-800 mb-4">
                      <Receipt className="w-5 h-5 text-[#0d828a]" />
                      Cobrado hoy
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Total cobrado en caja por Efectivo, QR Simple y Tarjeta.
                    </div>
                    <div className="text-3xl font-black text-slate-900 dark:text-white mt-4">
                      Bs. {dashboardData.kpis.total_sales_bs.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                    </div>
                    <div className="text-xs text-emerald-600 dark:text-emerald-400 font-bold mt-1.5">
                      Ganancia bruta: Bs. {dashboardData.kpis.gross_profit_bs.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Moneda nacional (BOB)</span>
                    <button
                      type="button"
                      onClick={() => setActiveSubmodule('pos_sales')}
                      className="text-sm font-semibold text-[#0d828a] dark:text-teal-400 hover:underline"
                    >
                      Ver reportes →
                    </button>
                  </div>
                </div>
              </div>

              {/* Fila inferior: Estado de las Sucursales y Almacenes */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="font-bold text-slate-800 dark:text-white text-sm flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-[#0d828a]" />
                      Estado de las sucursales y almacenes
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {branches.length} sucursal(es) activa(s) en Bolivia.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        placeholder="Buscar sucursal..."
                        value={tableSearch}
                        onChange={(e) => setTableSearch(e.target.value)}
                        className="pl-9 pr-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-xl text-xs outline-none focus:border-[#0d828a] w-52"
                      />
                    </div>
                    <div className="px-3.5 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                      Todos
                    </div>
                  </div>
                </div>

                {/* Grid de sucursales */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {branches
                    .filter((b) => !tableSearch || b.name.toLowerCase().includes(tableSearch.toLowerCase()) || b.city.toLowerCase().includes(tableSearch.toLowerCase()))
                    .map((branch) => {
                      const branchWhs = warehouses.filter((w) => w.branch_id === branch.id);
                      return (
                        <div
                          key={branch.id}
                          className="rounded-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden hover:shadow-md transition bg-white dark:bg-slate-900 flex flex-col justify-between"
                        >
                          <div className="h-28 bg-slate-100 dark:bg-slate-800/80 relative flex items-center justify-center text-slate-300 dark:text-slate-600 border-b border-slate-200/70 dark:border-slate-800">
                            <Building2 className="w-12 h-12 stroke-[1.2]" />
                            <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                              <span className="px-2.5 py-1 rounded-md bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs font-bold text-xs text-[#0d828a] dark:text-teal-400 shadow-2xs">
                                {branch.code}
                              </span>
                              {branch.is_main && (
                                <span className="px-2.5 py-1 rounded-md bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 font-bold text-xs">
                                  Matriz
                                </span>
                              )}
                            </div>
                            <span className="absolute bottom-2 right-2 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                              ● Operativa
                            </span>
                          </div>

                          <div className="p-4 space-y-2.5">
                            <div>
                              <div className="font-bold text-slate-900 dark:text-white text-sm truncate">
                                {branch.code} · {branch.name}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {branch.city} · {branch.address || 'Sin dirección registrada'}
                              </div>
                            </div>

                            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="text-slate-400">Almacenes:</span>
                                <span className="font-semibold text-slate-800 dark:text-slate-200">{branchWhs.length} activos</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-slate-400">Responsable:</span>
                                <span className="text-slate-700 dark:text-slate-300 truncate max-w-[140px]">{branch.manager_name || 'Dr. Asignado'}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
                )
              )}
            </div>
            );
          })()}

          {/* =========================================================
              2.1. CALENDARIO VISUAL DE ATENCIONES Y CIRUGÍAS (MODERNO E INTERACTIVO)
             ========================================================= */}
          {activeSubmodule === 'cli_calendar_view' && (
            <div className="space-y-5">
              {/* Encabezado Principal y Botones de Acción */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/70 text-[#0d828a] flex items-center justify-center font-bold">
                      <Calendar className="w-5 h-5" />
                    </div>
                    Calendario Visual de Atenciones y Cirugías
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Programación interactiva por quirófanos, consultorios médicos y especialistas veterinarios.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Selector de Vista: Mes / Semana */}
                  <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setCalendarViewMode('month')}
                      className={`px-3 py-1.5 rounded-lg transition ${
                        calendarViewMode === 'month'
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-bold'
                          : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      Mes
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalendarViewMode('week')}
                      className={`px-3 py-1.5 rounded-lg transition ${
                        calendarViewMode === 'week'
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-bold'
                          : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      Semana
                    </button>
                  </div>

                  {/* Botón para alternar a vista lista */}
                  <button
                    type="button"
                    onClick={() => setActiveSubmodule('cli_appointments')}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 font-semibold text-xs flex items-center gap-1.5 shadow-xs transition"
                  >
                    <ClipboardCheck className="w-4 h-4 text-[#0d828a]" /> Modo Lista
                  </button>

                  <button
                    type="button"
                    onClick={() => openModal('appointment')}
                    className="px-4 py-2 rounded-xl bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
                  >
                    <Plus className="w-4 h-4" /> Agendar Cita / Cirugía
                  </button>
                </div>
              </div>

              {/* Barra de Métricas y Contadores Rápidos de la Agenda */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-rose-50 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                    <Scissors className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xl font-black text-slate-900 dark:text-white">
                      {appointments.filter((a) => a.type === 'cirugia').length}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Cirugías & Quirófano</div>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/70 text-[#0d828a] dark:text-teal-400 flex items-center justify-center shrink-0">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xl font-black text-slate-900 dark:text-white">
                      {appointments.filter((a) => a.type === 'consulta').length}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Consultas Clínicas</div>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xl font-black text-slate-900 dark:text-white">
                      {appointments.filter((a) => a.type === 'vacuna' || a.type === 'vacunacion').length}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Vacunas & Profilaxis</div>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-purple-50 dark:bg-purple-950/70 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xl font-black text-slate-900 dark:text-white">
                      {appointments.filter((a) => a.type === 'estetica').length}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Estética & Peluquería</div>
                  </div>
                </div>
              </div>

              {/* Barra de Navegación de Fecha y Filtros Dinámicos */}
              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => {
                        const newD = new Date(calendarDate);
                        if (calendarViewMode === 'month') {
                          newD.setMonth(newD.getMonth() - 1);
                        } else {
                          newD.setDate(newD.getDate() - 7);
                        }
                        setCalendarDate(newD);
                      }}
                      className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition"
                      title="Anterior"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setCalendarDate(new Date(2026, 10, 23))}
                      className="px-3 py-1 rounded-lg text-xs font-bold text-[#0d828a] hover:bg-white dark:hover:bg-slate-700 transition"
                    >
                      Hoy
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const newD = new Date(calendarDate);
                        if (calendarViewMode === 'month') {
                          newD.setMonth(newD.getMonth() + 1);
                        } else {
                          newD.setDate(newD.getDate() + 7);
                        }
                        setCalendarDate(newD);
                      }}
                      className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition"
                      title="Siguiente"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="text-base font-extrabold text-slate-800 dark:text-white capitalize">
                    {calendarDate.toLocaleDateString('es-BO', {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </div>
                </div>

                {/* Filtros por Tipo de Atención y Sucursal */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Selector de Tipo */}
                  <select
                    value={calendarTypeFilter}
                    onChange={(e) => setCalendarTypeFilter(e.target.value)}
                    className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs outline-none focus:border-[#0d828a]"
                  >
                    <option value="all">Todas las prestaciones</option>
                    <option value="cirugia">🔴 Cirugías y Quirófano</option>
                    <option value="consulta">🟢 Consultas Médicas</option>
                    <option value="vacuna">🔵 Vacunación & Profilaxis</option>
                    <option value="estetica">🟣 Estética & Peluquería</option>
                  </select>

                  {/* Selector de Sucursal */}
                  <select
                    value={calendarBranchFilter}
                    onChange={(e) => setCalendarBranchFilter(e.target.value)}
                    className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs outline-none focus:border-[#0d828a]"
                  >
                    <option value="all">Todas las sedes</option>
                    {branches.map((b) => (
                      <option key={b.id} value={String(b.id)}>
                        {b.name}
                      </option>
                    ))}
                  </select>

                  {/* Selector de Veterinario */}
                  <select
                    value={calendarVetFilter}
                    onChange={(e) => setCalendarVetFilter(e.target.value)}
                    className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs outline-none focus:border-[#0d828a]"
                  >
                    <option value="all">Todos los médicos</option>
                    {usersList
                      .filter((u) => u.role === 'veterinario' || u.role === 'super_admin' || u.role === 'admin')
                      .map((u) => (
                        <option key={u.id} value={String(u.id)}>
                          {u.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {/* VISTA 1: CALENDARIO MENSUAL (GRID INTERACTIVO) */}
              {calendarViewMode === 'month' && (() => {
                const year = calendarDate.getFullYear();
                const month = calendarDate.getMonth();
                const firstDayOfMonth = new Date(year, month, 1);
                const lastDayOfMonth = new Date(year, month + 1, 0);

                let startDayOfWeek = firstDayOfMonth.getDay() - 1;
                if (startDayOfWeek === -1) startDayOfWeek = 6;

                const totalDays = lastDayOfMonth.getDate();
                const prevMonthLastDay = new Date(year, month, 0).getDate();

                const gridCells: Array<{
                  dayNumber: number;
                  month: number;
                  year: number;
                  isCurrentMonth: boolean;
                  dateStr: string;
                }> = [];

                for (let i = startDayOfWeek - 1; i >= 0; i--) {
                  const d = prevMonthLastDay - i;
                  const prevM = month === 0 ? 11 : month - 1;
                  const prevY = month === 0 ? year - 1 : year;
                  gridCells.push({
                    dayNumber: d,
                    month: prevM,
                    year: prevY,
                    isCurrentMonth: false,
                    dateStr: `${prevY}-${String(prevM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
                  });
                }

                for (let d = 1; d <= totalDays; d++) {
                  gridCells.push({
                    dayNumber: d,
                    month,
                    year,
                    isCurrentMonth: true,
                    dateStr: `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
                  });
                }

                const remaining = (7 - (gridCells.length % 7)) % 7;
                for (let d = 1; d <= remaining; d++) {
                  const nextM = month === 11 ? 0 : month + 1;
                  const nextY = month === 11 ? year + 1 : year;
                  gridCells.push({
                    dayNumber: d,
                    month: nextM,
                    year: nextY,
                    isCurrentMonth: false,
                    dateStr: `${nextY}-${String(nextM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
                  });
                }

                const dayNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
                const todayStr = '2026-11-23';

                return (
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                    {/* Fila de días de la semana */}
                    <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/80 text-center text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300 py-3">
                      {dayNames.map((name) => (
                        <div key={name} className="truncate px-1">{name}</div>
                      ))}
                    </div>

                    {/* Matriz de Celdas del Mes */}
                    <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800/80">
                      {gridCells.map((cell, idx) => {
                        const isToday = cell.dateStr === todayStr;
                        const dayAppts = appointments.filter((a) => {
                          if (calendarTypeFilter !== 'all') {
                            if (calendarTypeFilter === 'vacuna' && a.type !== 'vacuna' && a.type !== 'vacunacion') return false;
                            if (calendarTypeFilter !== 'vacuna' && a.type !== calendarTypeFilter) return false;
                          }
                          if (calendarBranchFilter !== 'all' && String(a.branch_id) !== calendarBranchFilter) return false;
                          if (calendarVetFilter !== 'all' && String(a.veterinarian_id) !== calendarVetFilter) return false;

                          const aDate = new Date(a.scheduled_at);
                          const aDateStr = `${aDate.getFullYear()}-${String(aDate.getMonth() + 1).padStart(2, '0')}-${String(aDate.getDate()).padStart(2, '0')}`;
                          return aDateStr === cell.dateStr;
                        });

                        return (
                          <div
                            key={idx}
                            className={`min-h-[125px] p-2 flex flex-col justify-between transition group relative ${
                              cell.isCurrentMonth
                                ? 'bg-white dark:bg-slate-900'
                                : 'bg-slate-50/50 dark:bg-slate-950/40 text-slate-400 dark:text-slate-600'
                            }`}
                          >
                            {/* Cabecera del día */}
                            <div className="flex items-center justify-between mb-1">
                              <span
                                className={`text-xs font-extrabold w-6 h-6 flex items-center justify-center rounded-full ${
                                  isToday
                                    ? 'bg-[#0d828a] text-white shadow-xs'
                                    : cell.isCurrentMonth
                                    ? 'text-slate-700 dark:text-slate-200'
                                    : 'text-slate-400 dark:text-slate-600'
                                }`}
                              >
                                {cell.dayNumber}
                              </span>

                              {/* Botón flotante para agendar en ese día */}
                              <button
                                type="button"
                                onClick={() => {
                                  setAppointmentForm((prev) => ({
                                    ...prev,
                                    scheduled_at: `${cell.dateStr}T09:00`,
                                  }));
                                  openModal('appointment');
                                }}
                                className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-[#0d828a] hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                title={`Agendar cita para el ${cell.dateStr}`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Fichas de citas dentro del día */}
                            <div className="space-y-1.5 flex-1 overflow-y-auto max-h-[105px]">
                              {dayAppts.map((appt) => {
                                const apptTime = new Date(appt.scheduled_at).toLocaleTimeString('es-BO', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  hour12: false,
                                });

                                const isSurgery = appt.type === 'cirugia';
                                const isVacuna = appt.type === 'vacuna' || appt.type === 'vacunacion';
                                const isEstetica = appt.type === 'estetica';

                                const badgeColor = isSurgery
                                  ? 'bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60 hover:border-rose-400'
                                  : isVacuna
                                  ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/60 hover:border-emerald-400'
                                  : isEstetica
                                  ? 'bg-purple-50 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-900/60 hover:border-purple-400'
                                  : 'bg-teal-50 dark:bg-teal-950/70 text-[#0d828a] dark:text-teal-300 border-teal-200 dark:border-teal-900/60 hover:border-teal-400';

                                return (
                                  <div
                                    key={appt.id}
                                    onClick={() => setSelectedCalendarAppt(appt)}
                                    className={`p-1.5 rounded-lg border text-[11px] leading-tight cursor-pointer shadow-2xs transition-all hover:scale-[1.02] ${badgeColor}`}
                                    title={`${apptTime} - ${appt.pet?.name || 'Mascota'}: ${appt.reason}`}
                                  >
                                    <div className="flex items-center justify-between font-bold">
                                      <span className="flex items-center gap-1 truncate">
                                        {isSurgery && <Scissors className="w-3 h-3 text-rose-500 shrink-0" />}
                                        {isVacuna && <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" />}
                                        {isEstetica && <Sparkles className="w-3 h-3 text-purple-500 shrink-0" />}
                                        {!isSurgery && !isVacuna && !isEstetica && (
                                          <Stethoscope className="w-3 h-3 text-teal-600 shrink-0" />
                                        )}
                                        <span className="truncate">{appt.pet?.name || 'Mascota'}</span>
                                      </span>
                                      <span className="font-mono text-[10px] shrink-0">{apptTime}</span>
                                    </div>
                                    <div className="truncate text-[10px] opacity-80 mt-0.5">
                                      {appt.reason}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* VISTA 2: CALENDARIO SEMANAL (HORARIOS Y QUIRÓFANOS) */}
              {calendarViewMode === 'week' && (() => {
                const current = new Date(calendarDate);
                const day = current.getDay();
                const diff = current.getDate() - day + (day === 0 ? -6 : 1);
                const monday = new Date(current.setDate(diff));

                const weekDays: Array<{ date: Date; dayNumber: number; dayName: string; dateStr: string }> = [];
                for (let i = 0; i < 7; i++) {
                  const d = new Date(monday);
                  d.setDate(monday.getDate() + i);
                  weekDays.push({
                    date: d,
                    dayNumber: d.getDate(),
                    dayName: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'][i],
                    dateStr: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
                  });
                }

                const hours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];

                return (
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                      <div className="min-w-[800px]">
                        {/* Cabecera de Días de la Semana */}
                        <div className="grid grid-cols-8 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/80 text-xs font-bold">
                          <div className="p-3 text-center text-slate-400 border-r border-slate-200 dark:border-slate-800">
                            Hora
                          </div>
                          {weekDays.map((wd) => (
                            <div key={wd.dateStr} className="p-3 text-center border-r last:border-r-0 border-slate-200 dark:border-slate-800">
                              <div className="text-slate-500 uppercase text-[10px] tracking-wide">{wd.dayName}</div>
                              <div className="text-sm font-extrabold text-slate-800 dark:text-white mt-0.5">{wd.dayNumber}</div>
                            </div>
                          ))}
                        </div>

                        {/* Filas de Horas */}
                        <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
                          {hours.map((hour) => (
                            <div key={hour} className="grid grid-cols-8 min-h-[64px]">
                              <div className="p-2.5 text-center text-xs font-mono text-slate-400 border-r border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900">
                                {String(hour).padStart(2, '0')}:00
                              </div>

                              {weekDays.map((wd) => {
                                const slotAppts = appointments.filter((a) => {
                                  const aDate = new Date(a.scheduled_at);
                                  const aDateStr = `${aDate.getFullYear()}-${String(aDate.getMonth() + 1).padStart(2, '0')}-${String(aDate.getDate()).padStart(2, '0')}`;
                                  return aDateStr === wd.dateStr && aDate.getHours() === hour;
                                });

                                return (
                                  <div
                                    key={wd.dateStr + hour}
                                    className="p-1 border-r last:border-r-0 border-slate-100 dark:border-slate-800/60 hover:bg-slate-50/40 dark:hover:bg-slate-800/30 transition flex flex-col gap-1"
                                  >
                                    {slotAppts.map((appt) => {
                                      const isSurgery = appt.type === 'cirugia';
                                      return (
                                        <div
                                          key={appt.id}
                                          onClick={() => setSelectedCalendarAppt(appt)}
                                          className={`p-1.5 rounded-lg border text-xs cursor-pointer shadow-2xs transition hover:scale-[1.02] ${
                                            isSurgery
                                              ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800'
                                              : 'bg-teal-50 text-[#0d828a] border-teal-200 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-800'
                                          }`}
                                        >
                                          <div className="font-bold truncate">{appt.pet?.name}</div>
                                          <div className="text-[10px] truncate opacity-80">{appt.reason}</div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                );
                              })}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* MODAL / FICHA DETALLADA DE LA CITA SELECCIONADA */}
              {selectedCalendarAppt && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                    {/* Header del modal */}
                    <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                            selectedCalendarAppt.type === 'cirugia'
                              ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400'
                              : 'bg-teal-50 text-[#0d828a] dark:bg-teal-950/70 dark:text-teal-400'
                          }`}
                        >
                          {selectedCalendarAppt.type === 'cirugia' ? (
                            <Scissors className="w-5 h-5" />
                          ) : (
                            <Calendar className="w-5 h-5" />
                          )}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-white text-base">
                            {selectedCalendarAppt.type === 'cirugia'
                              ? 'Cirugía / Procedimiento Quirúrgico'
                              : 'Atención Clínica Programada'}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            CITA-{String(selectedCalendarAppt.id).padStart(5, '0')} · {selectedCalendarAppt.branch?.name}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedCalendarAppt(null)}
                        className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Cuerpo del Detalle */}
                    <div className="p-5 space-y-4 text-xs">
                      {/* Paciente y Propietario */}
                      <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
                        <div>
                          <span className="text-slate-400 block font-medium">Paciente:</span>
                          <span className="font-bold text-sm text-slate-900 dark:text-white block mt-0.5">
                            {selectedCalendarAppt.pet?.name || 'Mascota'}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {selectedCalendarAppt.pet?.species} · {selectedCalendarAppt.pet?.breed || 'Mestizo'}
                          </span>
                        </div>

                        <div>
                          <span className="text-slate-400 block font-medium">Tutor / Cliente:</span>
                          <span className="font-bold text-sm text-slate-900 dark:text-white block mt-0.5">
                            {selectedCalendarAppt.client?.name || 'Cliente'}
                          </span>
                          {selectedCalendarAppt.client?.phone && (
                            <a
                              href={`https://wa.me/591${selectedCalendarAppt.client.phone}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold hover:underline mt-0.5"
                            >
                              <Phone className="w-3 h-3" /> WhatsApp: {selectedCalendarAppt.client.phone}
                            </a>
                          )}
                        </div>
                      </div>

                      {/* Horario, Quirófano y Médico */}
                      <div className="space-y-2 text-slate-700 dark:text-slate-300">
                        <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                          <span className="text-slate-400">Fecha y Hora:</span>
                          <span className="font-bold text-slate-900 dark:text-white">
                            {new Date(selectedCalendarAppt.scheduled_at).toLocaleString('es-BO', {
                              dateStyle: 'full',
                              timeStyle: 'short',
                            })}
                          </span>
                        </div>

                        <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                          <span className="text-slate-400">Duración estimada:</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {selectedCalendarAppt.duration_minutes || 45} minutos
                          </span>
                        </div>

                        <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                          <span className="text-slate-400">Médico Responsable:</span>
                          <span className="font-bold text-[#0d828a] dark:text-teal-400">
                            {selectedCalendarAppt.veterinarian?.name || 'Dr. Asignado a Turno'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                          <span className="text-slate-400">Estado del Turno:</span>
                          <select
                            value={selectedCalendarAppt.status}
                            onChange={(e) => handleUpdateAppointmentStatus(selectedCalendarAppt.id, e.target.value)}
                            className={`px-3 py-1 rounded-lg text-xs font-bold uppercase border outline-none cursor-pointer transition shadow-2xs ${
                              selectedCalendarAppt.status === 'en_espera'
                                ? 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-700'
                                : selectedCalendarAppt.status === 'en_atencion'
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-300 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-700'
                                : selectedCalendarAppt.status === 'atendida'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-700'
                                : selectedCalendarAppt.status === 'cancelada'
                                ? 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-700'
                                : 'bg-teal-50 text-[#0d828a] border-teal-300 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-700'
                            }`}
                          >
                            <option value="programada">PROGRAMADA</option>
                            <option value="en_espera">EN ESPERA (RECEPCIÓN)</option>
                            <option value="en_atencion">EN ATENCIÓN (CONSULTORIO)</option>
                            <option value="atendida">ATENDIDA (COMPLETADA)</option>
                            <option value="cancelada">CANCELADA</option>
                          </select>
                        </div>
                      </div>

                      {/* Motivo y Notas Clínicas */}
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
                        <span className="text-slate-400 block font-medium mb-1">Motivo Principal / Quirúrgico:</span>
                        <p className="font-semibold text-slate-800 dark:text-slate-100 text-xs">
                          {selectedCalendarAppt.reason}
                        </p>
                        {selectedCalendarAppt.notes && (
                          <p className="text-slate-500 dark:text-slate-400 mt-1 italic">
                            Nota: {selectedCalendarAppt.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Botones de acción */}
                    <div className="p-4 bg-slate-50/70 dark:bg-slate-800/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setSelectedCalendarAppt(null)}
                        className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 text-xs font-semibold transition"
                      >
                        Cerrar
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setConsultationForm((prev) => ({
                            ...prev,
                            pet_id: String(selectedCalendarAppt.pet_id || ''),
                            branch_id: String(selectedCalendarAppt.branch_id || ''),
                          }));
                          setSelectedCalendarAppt(null);
                          setActiveSubmodule('cli_consultations');
                          openModal('consultation');
                        }}
                        className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5"
                      >
                        <Stethoscope className="w-4 h-4" /> Iniciar Consulta SOAP
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =========================================================
              2.2. CALENDARIO Y CITAS (AGENDA Y TURNOS EN LISTA)
             ========================================================= */}
          {activeSubmodule === 'cli_appointments' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#0d828a]" />
                    Agenda de Atenciones Clínicas y Cirugías
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Programación por sucursal, médico veterinario y especie.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveSubmodule('cli_calendar_view')}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 font-semibold text-xs flex items-center gap-1.5 shadow-xs transition"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#0d828a]" /> Modo Calendario Visual
                  </button>
                  <button
                    type="button"
                    onClick={() => openModal('appointment')}
                    className="px-3.5 py-2 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
                  >
                    <Plus className="w-3.5 h-3.5" /> Agendar Nueva Cita
                  </button>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800">
                    Turnos Programados ({filteredAppointments.length})
                  </div>
                  <input
                    type="text"
                    placeholder="Filtrar por paciente o tutor..."
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-[#0d828a] w-56"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 uppercase text-xs font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Fecha y Hora</th>
                        <th className="px-4 py-3">Sucursal</th>
                        <th className="px-4 py-3">Paciente</th>
                        <th className="px-4 py-3">Tutor / Teléfono</th>
                        <th className="px-4 py-3">Tipo / Motivo</th>
                        <th className="px-4 py-3 text-center">Estado (Modificar)</th>
                        <th className="px-4 py-3 text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredAppointments
                        .map((ap) => (
                          <tr key={ap.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                            <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">
                              {new Date(ap.scheduled_at).toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'short' })}
                            </td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{ap.branch?.name}</td>
                            <td className="px-4 py-3 font-bold text-[#0d828a] dark:text-teal-400">
                              {ap.pet?.name} <span className="text-slate-400 font-normal">({ap.pet?.species})</span>
                            </td>
                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                              {ap.client?.name} · <span className="text-slate-500 dark:text-slate-400">{ap.client?.phone || 'S/T'}</span>
                            </td>
                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                              <span className="capitalize font-semibold">{ap.type}</span> — {ap.reason}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <select
                                value={ap.status}
                                onChange={(e) => handleUpdateAppointmentStatus(ap.id, e.target.value)}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border outline-none cursor-pointer transition shadow-2xs ${
                                  ap.status === 'en_espera'
                                    ? 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-700'
                                    : ap.status === 'en_atencion'
                                    ? 'bg-indigo-50 text-indigo-700 border-indigo-300 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-700'
                                    : ap.status === 'atendida'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-700'
                                    : ap.status === 'cancelada'
                                    ? 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-700'
                                    : 'bg-teal-50 text-[#0d828a] border-teal-300 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-700'
                                }`}
                              >
                                <option value="programada">PROGRAMADA</option>
                                <option value="en_espera">EN ESPERA</option>
                                <option value="en_atencion">EN ATENCIÓN</option>
                                <option value="atendida">ATENDIDA</option>
                                <option value="cancelada">CANCELADA</option>
                              </select>
                            </td>
                            <td className="px-4 py-3 text-center">
                              {ap.status !== 'atendida' && ap.status !== 'cancelada' ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleUpdateAppointmentStatus(ap.id, 'en_atencion');
                                    setConsultationForm((prev) => ({
                                      ...prev,
                                      pet_id: String(ap.pet_id || ''),
                                      branch_id: String(ap.branch_id || ''),
                                    }));
                                    setActiveSubmodule('cli_consultations');
                                    openModal('consultation');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white text-xs font-semibold inline-flex items-center gap-1 shadow-2xs transition"
                                  title="Iniciar atención SOAP para este paciente"
                                >
                                  <Stethoscope className="w-3.5 h-3.5" /> Atender
                                </button>
                              ) : (
                                <span className="text-[11px] text-slate-400 font-medium">Completada</span>
                              )}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination total={filteredAppointments.length} />
              </div>
            </div>
          )}

          {/* =========================================================
              3. ATENCIÓN CLÍNICA: CONSULTAS & SOAP
             ========================================================= */}
          {activeSubmodule === 'cli_consultations' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Stethoscope className="w-4 h-4 text-[#0d828a]" />
                    Registro de Consultas Clínicas y Metodología SOAP
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Anamnesis, diagnóstico presuntivo, recetas y descuento automático de insumos farmacéuticos.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openModal('consultation')}
                  className="px-3.5 py-2 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Registrar Atención Médica
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800">
                    Historial de Consultas Atendidas ({filteredConsultations.length})
                  </div>
                  <input
                    type="text"
                    placeholder="Buscar por diagnóstico o paciente..."
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-[#0d828a] w-56"
                  />
                </div>
                <div className="divide-y divide-slate-100">
                  {filteredConsultations
                    .map((con) => (
                      <div key={con.id} className="p-5 hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 text-xs">
                              {con.pet?.name} ({con.pet?.species}) — Tutor: {con.pet?.client?.name}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-teal-50 text-[#0d828a] font-semibold text-[10px]">
                              Sede: {con.branch?.name}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {new Date(con.created_at).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200/60">
                          <div>
                            <span className="font-bold text-slate-700 block">Diagnóstico:</span>
                            <p className="text-slate-600 mt-0.5">{con.diagnosis || 'Control de rutina'}</p>
                          </div>
                          <div>
                            <span className="font-bold text-slate-700 block">Tratamiento & Prescripción:</span>
                            <p className="text-slate-600 mt-0.5">{con.treatment || 'Sin tratamiento invasivo'}</p>
                          </div>
                        </div>
                        {con.items && con.items.length > 0 && (
                          <div className="text-[11px] text-teal-800 flex items-center gap-2">
                            <span className="font-semibold">Insumos aplicados (FEFO):</span>
                            {con.items.map((i: any) => (
                              <span key={i.id} className="px-2 py-0.5 bg-teal-100 rounded text-teal-900">
                                {i.product?.name} (x{i.quantity})
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              4. ATENCIÓN CLÍNICA: PACIENTES (MASCOTAS)
             ========================================================= */}
          {activeSubmodule === 'cli_pets' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <PawPrint className="w-4 h-4 text-[#0d828a]" />
                    Padrón de Pacientes Veterinarios
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Fichas clínicas de caninos, felinos y especies exóticas con su respectivo tutor.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openModal('pet')}
                  className="px-3.5 py-2 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Registrar Nuevo Paciente
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800">
                    Pacientes Registrados ({pets.length})
                  </div>
                  <input
                    type="text"
                    placeholder="Buscar por nombre, raza o microchip..."
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-[#0d828a] w-56"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 uppercase text-xs font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Nombre</th>
                        <th className="px-4 py-3">Especie / Raza</th>
                        <th className="px-4 py-3">Sexo / Esterilizado</th>
                        <th className="px-4 py-3">Peso</th>
                        <th className="px-4 py-3">Tutor / Teléfono</th>
                        <th className="px-4 py-3">Microchip</th>
                        <th className="px-4 py-3 text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {pets
                        .filter((p) => !tableSearch || p.name.toLowerCase().includes(tableSearch.toLowerCase()) || p.breed?.toLowerCase().includes(tableSearch.toLowerCase()))
                        .map((pet) => (
                          <tr key={pet.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                            <td className="px-4 py-3 font-bold text-[#0d828a]">{pet.name}</td>
                            <td className="px-4 py-3 text-slate-700">
                              {pet.species} — {pet.breed || 'Mestizo'}
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              {pet.sex} {pet.is_sterilized ? '· Esterilizado' : ''}
                            </td>
                            <td className="px-4 py-3 font-medium text-slate-700">
                              {pet.weight_kg ? `${pet.weight_kg} kg` : 'Sin pesar'}
                            </td>
                            <td className="px-4 py-3 text-slate-700">
                              {pet.client?.name} · <span className="text-slate-400">{pet.client?.phone || 'S/T'}</span>
                            </td>
                            <td className="px-4 py-3 font-mono text-slate-500">{pet.microchip || 'N/A'}</td>
                            <td className="px-4 py-3 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConsultationForm((prev) => ({
                                      ...prev,
                                      pet_id: String(pet.id),
                                      branch_id: String(branches[0]?.id || '1'),
                                    }));
                                    setActiveSubmodule('cli_consultations');
                                    openModal('consultation');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white text-xs font-semibold inline-flex items-center gap-1 shadow-2xs transition"
                                  title="Iniciar atención SOAP para esta mascota"
                                >
                                  <Stethoscope className="w-3.5 h-3.5" /> Atender
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAppointmentForm((prev) => ({
                                      ...prev,
                                      client_id: String(pet.client_id || ''),
                                      pet_id: String(pet.id),
                                    }));
                                    openModal('appointment');
                                  }}
                                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold inline-flex items-center gap-1 transition"
                                  title="Agendar cita para esta mascota"
                                >
                                  <Calendar className="w-3.5 h-3.5 text-[#0d828a]" /> Agendar
                                </button>
                                {pet.client?.phone && (
                                  <a
                                    href={`https://wa.me/591${pet.client.phone}?text=Hola%20${encodeURIComponent(pet.client.name)},%20le%20escribimos%20de%20la%20cl%C3%ADnica%20veterinaria%20respecto%20a%20su%20mascota%20${encodeURIComponent(pet.name)}.`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 inline-flex items-center transition"
                                    title="Contactar tutor por WhatsApp"
                                  >
                                    <Phone className="w-3.5 h-3.5" />
                                  </a>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination total={pets.length} />
              </div>
            </div>
          )}

          {/* =========================================================
              5. ATENCIÓN CLÍNICA: PROPIETARIOS (CLIENTES)
             ========================================================= */}
          {activeSubmodule === 'cli_clients' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#0d828a]" />
                    Directorio de Clientes y Tutores (Bolivia)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Registro de tutores con CI o NIT para emisión de notas de venta y WhatsApp de contacto.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openModal('client')}
                  className="px-3.5 py-2 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Registrar Nuevo Tutor
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800">
                    Tutores Registrados ({clients.length})
                  </div>
                  <input
                    type="text"
                    placeholder="Buscar por nombre o CI/NIT..."
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-[#0d828a] w-56"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 uppercase text-xs font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Nombre Completo</th>
                        <th className="px-4 py-3">CI / NIT</th>
                        <th className="px-4 py-3">Razón Social</th>
                        <th className="px-4 py-3">Teléfono / WhatsApp</th>
                        <th className="px-4 py-3">Ciudad / Dirección</th>
                        <th className="px-4 py-3 text-center">Mascotas</th>
                        <th className="px-4 py-3 text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {clients
                        .filter((c) => !tableSearch || c.name.toLowerCase().includes(tableSearch.toLowerCase()) || c.ci_nit?.includes(tableSearch))
                        .map((cli) => {
                          const cliPets = pets.filter((p) => p.client_id === cli.id);
                          return (
                            <tr key={cli.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                              <td className="px-4 py-3 font-bold text-slate-800 dark:text-slate-200">{cli.name}</td>
                              <td className="px-4 py-3 font-mono font-semibold text-[#0d828a] dark:text-teal-400">{cli.ci_nit || 'S/N'}</td>
                              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{cli.business_name || cli.name}</td>
                              <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{cli.phone || 'S/T'}</td>
                              <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                {cli.city} · {cli.address || 'S/D'}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span className="px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 text-[#0d828a] dark:text-teal-300 font-bold">
                                  {cliPets.length}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  {cli.phone && (
                                    <a
                                      href={`https://wa.me/591${cli.phone}?text=Hola%20${encodeURIComponent(cli.name)},%20le%20escribimos%20de%20la%20cl%C3%ADnica%20veterinaria.`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-semibold text-xs inline-flex items-center gap-1 transition"
                                      title="Enviar WhatsApp"
                                    >
                                      <Phone className="w-3 h-3" /> WhatsApp
                                    </a>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPetForm((prev) => ({ ...prev, client_id: String(cli.id) }));
                                      openModal('pet');
                                    }}
                                    className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs inline-flex items-center gap-1 transition"
                                    title="Registrar nueva mascota para este tutor"
                                  >
                                    <PawPrint className="w-3 h-3 text-[#0d828a]" /> + Mascota
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPosForm((prev) => ({
                                        ...prev,
                                        client_id: String(cli.id),
                                        client_name: cli.name,
                                        client_nit: cli.ci_nit || '0',
                                      }));
                                      setActiveSubmodule('pos_terminal');
                                    }}
                                    className="px-2 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 text-[#0d828a] dark:text-teal-300 font-semibold text-xs inline-flex items-center gap-1 transition"
                                    title="Abrir terminal POS para este cliente"
                                  >
                                    <ShoppingCart className="w-3 h-3" /> POS
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
                <TablePagination total={clients.length} />
              </div>
            </div>
          )}

          {/* =========================================================
              6. INVENTARIO & ALMACENES: STOCK POR ALMACÉN Y LOTE
             ========================================================= */}
          {activeSubmodule === 'inv_stocks' && (
            <div className="space-y-4">
              {/* Indicador de Permisos según Rol */}
              <div className={`p-3 rounded-xl border text-xs flex items-center justify-between shadow-2xs ${
                currentUser?.role === 'cajero'
                  ? 'bg-amber-50/80 border-amber-200 text-amber-900'
                  : 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
              }`}>
                <div className="flex items-center gap-2.5">
                  <span className={`w-2.5 h-2.5 rounded-full animate-pulse ${currentUser?.role === 'cajero' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                  <div>
                    <span className="font-bold">
                      {currentUser?.role === 'cajero'
                        ? 'Acceso: Modo Solo Lectura de Stock'
                        : `Acceso: Permiso Total de Gestión & Traspasos (${currentUser?.role?.toUpperCase() || 'ADMIN'})`}
                    </span>
                    <span className="ml-2 opacity-80 text-[11px]">
                      {currentUser?.role === 'cajero'
                        ? 'Su perfil tiene restringido el despacho de traspasos y ajustes de inventario.'
                        : 'Puede despachar traspasos FEFO entre almacenes y regularizar existencias.'}
                    </span>
                  </div>
                </div>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/90 border border-slate-200 font-semibold text-slate-700">
                  {currentUser?.role?.toUpperCase() || 'USUARIO'}
                </span>
              </div>

              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#0d828a]" />
                    Control de Existencias Físicas y Trazabilidad por Lote (FEFO)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Visualización de stock por almacén con alertas de fecha de expiración y costo promedio ponderado (CPP).
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {currentUser?.role !== 'cajero' ? (
                    <button
                      type="button"
                      onClick={() => openModal('transfer')}
                      className="px-3.5 py-2 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" /> Traspasar Mercadería
                    </button>
                  ) : (
                    <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-400 font-semibold text-xs flex items-center gap-1.5 cursor-not-allowed">
                      <Lock className="w-3.5 h-3.5" /> Traspasos Restringidos (Solo Lectura)
                    </span>
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800">
                    Lotes y Existencias ({filteredWarehouseStocks.length})
                  </div>
                  <input
                    type="text"
                    placeholder="Filtrar por fármaco o almacén..."
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-[#0d828a] w-56"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 uppercase text-xs font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Almacén / Sucursal</th>
                        <th className="px-4 py-3">Fármaco / Insumo</th>
                        <th className="px-4 py-3">Lote</th>
                        <th className="px-4 py-3">Vencimiento (FEFO)</th>
                        <th className="px-4 py-3 text-right">Existencia Física</th>
                        <th className="px-4 py-3 text-right">Costo CPP (Bs.)</th>
                        <th className="px-4 py-3 text-right">Valor Total (Bs.)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredWarehouseStocks
                        .map((stk) => {
                          const unitCost = Number(stk.product?.average_cost ?? stk.lot?.unit_purchase_price ?? stk.product?.purchase_price ?? 0);
                          const totalVal = Number(stk.quantity) * unitCost;
                          const expDate = stk.lot?.expiration_date || (stk.lot as any)?.expires_at;
                          return (
                            <tr key={stk.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                              <td className="px-4 py-3 font-semibold text-slate-800">
                                {stk.warehouse?.name} <span className="text-slate-400 font-normal">({stk.warehouse?.branch?.name})</span>
                              </td>
                              <td className="px-4 py-3 font-bold text-[#0d828a]">
                                <div className="flex items-center gap-2.5">
                                  {stk.product?.image ? (
                                    <img
                                      src={stk.product.image}
                                      alt={stk.product.name}
                                      className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0 shadow-2xs"
                                    />
                                  ) : (
                                    <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0d828a] shrink-0 font-bold text-[10px]">
                                      Rx
                                    </div>
                                  )}
                                  <div>
                                    <div className="text-slate-800 font-bold leading-tight">{stk.product?.name}</div>
                                    <div className="text-[10px] font-mono text-slate-400 font-normal">SKU: {stk.product?.sku}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3 font-mono text-slate-600">{stk.lot?.lot_number || 'LOTE-STD'}</td>
                              <td className="px-4 py-3">
                                <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-semibold ${expDate ? 'bg-amber-50 text-amber-800' : 'bg-slate-100 text-slate-500'}`}>
                                  {expDate || 'Indefinido'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right font-bold text-slate-900">
                                {stk.quantity} {stk.product?.unit || 'U'}
                              </td>
                              <td className="px-4 py-3 text-right text-slate-600">
                                Bs. {unitCost.toFixed(2)}
                              </td>
                              <td className="px-4 py-3 text-right font-bold text-slate-900">
                                Bs. {totalVal.toFixed(2)}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
                <TablePagination total={filteredWarehouseStocks.length} />
              </div>
            </div>
          )}

          {/* =========================================================
              7. INVENTARIO & ALMACENES: TRASPASOS ENTRE SUCURSALES
             ========================================================= */}
          {activeSubmodule === 'inv_transfers' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <ArrowLeftRight className="w-4 h-4 text-[#0d828a]" />
                    Traspasos de Mercadería entre Almacenes
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Movimiento de insumos entre depósito central y farmacias satélites con deducción FEFO automática.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openModal('transfer')}
                  className="px-3.5 py-2 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Nuevo Traspaso
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800">
                    Historial de Traspasos ({transfers.length})
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 uppercase text-xs font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Código</th>
                        <th className="px-4 py-3">Fecha</th>
                        <th className="px-4 py-3">Origen</th>
                        <th className="px-4 py-3">Destino</th>
                        <th className="px-4 py-3">Artículos</th>
                        <th className="px-4 py-3 text-center">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {transfers.map((tr) => (
                        <tr key={tr.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                          <td className="px-4 py-3 font-mono font-bold text-[#0d828a]">{tr.transfer_number}</td>
                          <td className="px-4 py-3 text-slate-600">
                            {new Date(tr.created_at).toLocaleDateString('es-BO')}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-700">
                            {tr.source_warehouse?.name} ({tr.source_warehouse?.branch?.city})
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-700">
                            {tr.target_warehouse?.name} ({tr.target_warehouse?.branch?.city})
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {tr.items?.length || 0} producto(s)
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                              {tr.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination total={transfers.length} />
              </div>
            </div>
          )}

          {/* =========================================================
              8. INVENTARIO: KARDEX VALORIZADO
             ========================================================= */}
          {activeSubmodule === 'inv_kardex' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <History className="w-4 h-4 text-[#0d828a]" />
                    Kardex Físico - Valorizado de Inventario (Bolivia)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Auditoría de compras, ventas, traspasos y bajas con valuación por Costo Promedio Ponderado (CPP).
                  </p>
                </div>
                <div className="text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1.5 rounded-lg">
                  Valuación oficial en Bs.
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800">
                    Movimientos del Kardex ({kardex.length})
                  </div>
                  <input
                    type="text"
                    placeholder="Filtrar por producto o motivo..."
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-[#0d828a] w-56"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 uppercase text-xs font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Fecha y Hora</th>
                        <th className="px-4 py-3">Almacén</th>
                        <th className="px-4 py-3">Producto</th>
                        <th className="px-4 py-3">Tipo / Motivo</th>
                        <th className="px-4 py-3 text-right">Cantidad</th>
                        <th className="px-4 py-3 text-right">Costo Unit. (Bs.)</th>
                        <th className="px-4 py-3 text-right">Costo Total (Bs.)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredKardex
                        .map((mov) => {
                          const isEntry = mov.movement_type === 'in';
                          return (
                            <tr key={mov.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                              <td className="px-4 py-3 text-slate-600 font-mono text-[11px]">
                                {new Date(mov.created_at).toLocaleString('es-BO')}
                              </td>
                              <td className="px-4 py-3 text-slate-700">{mov.warehouse?.name}</td>
                              <td className="px-4 py-3 font-bold text-slate-900">{mov.product?.name}</td>
                              <td className="px-4 py-3">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    isEntry
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                                  }`}
                                >
                                  {isEntry ? '+ ENTRADA' : '- SALIDA'}: {mov.reason}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right font-bold text-slate-900">
                                {isEntry ? '+' : '-'}{mov.quantity}
                              </td>
                              <td className="px-4 py-3 text-right text-slate-600">
                                Bs. {Number(mov.unit_cost || 0).toFixed(2)}
                              </td>
                              <td className="px-4 py-3 text-right font-bold text-slate-900">
                                Bs. {Number(mov.total_cost || 0).toFixed(2)}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
                <TablePagination total={filteredKardex.length} />
              </div>
            </div>
          )}

          {/* =========================================================
              9. COMPRAS & PROVEEDORES: RECEPCIÓN DE PROVEEDORES
             ========================================================= */}
          {activeSubmodule === 'pur_entries' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#0d828a]" />
                    Recepción de Mercadería y Facturas de Compra
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Ingreso a almacén con registro de precio de compra por lote, fecha de caducidad y cálculo de Costo Promedio Ponderado.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openModal('purchase')}
                  className="px-3.5 py-2 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Ingresar Compra con Lote
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800">
                    Comprobantes de Ingreso ({filteredPurchaseEntries.length})
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 uppercase text-xs font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Nº Factura / Compra</th>
                        <th className="px-4 py-3">Fecha</th>
                        <th className="px-4 py-3">Proveedor</th>
                        <th className="px-4 py-3">Almacén Receptor</th>
                        <th className="px-4 py-3 text-right">Total Facturado (Bs.)</th>
                        <th className="px-4 py-3 text-center">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredPurchaseEntries.map((pe) => (
                        <tr key={pe.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                          <td className="px-4 py-3 font-mono font-bold text-[#0d828a]">{pe.invoice_number}</td>
                          <td className="px-4 py-3 text-slate-600">{pe.entry_date}</td>
                          <td className="px-4 py-3 font-bold text-slate-800">{pe.supplier?.name}</td>
                          <td className="px-4 py-3 text-slate-700">{pe.warehouse?.name}</td>
                          <td className="px-4 py-3 text-right font-black text-slate-900">
                            Bs. {Number(pe.total_amount || 0).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                              {pe.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination total={purchaseEntries.length} />
              </div>
            </div>
          )}

          {/* =========================================================
              10. COMPRAS & PROVEEDORES: DIRECTORIO DE PROVEEDORES
             ========================================================= */}
          {activeSubmodule === 'pur_suppliers' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-[#0d828a]" />
                    Directorio de Proveedores y Laboratorios
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Empresas homologadas, laboratorios veterinarios e importadores en Bolivia.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openModal('supplier')}
                  className="px-3.5 py-2 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Registrar Proveedor
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800">
                    Proveedores Registrados ({suppliers.length})
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 uppercase text-xs font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Razón Social / Proveedor</th>
                        <th className="px-4 py-3">NIT</th>
                        <th className="px-4 py-3">Contacto</th>
                        <th className="px-4 py-3">Teléfono</th>
                        <th className="px-4 py-3">Ciudad / Dirección</th>
                        <th className="px-4 py-3 text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {suppliers.map((sup) => (
                        <tr key={sup.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                          <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100">{sup.name}</td>
                          <td className="px-4 py-3 font-mono text-[#0d828a] dark:text-teal-400 font-semibold">{sup.nit || 'S/N'}</td>
                          <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{sup.contact_name || 'N/A'}</td>
                          <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{sup.phone || 'S/T'}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                            {sup.city} · {sup.address || 'S/D'}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setPurchaseForm((prev) => ({ ...prev, supplier_id: String(sup.id) }));
                                  openModal('purchase');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white text-xs font-semibold inline-flex items-center gap-1 shadow-2xs transition"
                                title="Ingresar nueva compra con lote de este proveedor"
                              >
                                <Plus className="w-3.5 h-3.5" /> Compra
                              </button>
                              {sup.phone && (
                                <a
                                  href={`https://wa.me/591${sup.phone}?text=Estimados%20${encodeURIComponent(sup.name)},%20solicitamos%20cotizaci%C3%B3n%20de%20insumos%20veterinarios.`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-semibold text-xs inline-flex items-center gap-1 transition"
                                  title="Contactar proveedor por WhatsApp"
                                >
                                  <Phone className="w-3 h-3" /> WhatsApp
                                </a>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination total={suppliers.length} />
              </div>
            </div>
          )}

          {/* =========================================================
              11. CAJA & FACTURACIÓN: TERMINAL POS (CON QR Y CATÁLOGO VISUAL)
             ========================================================= */}
          {activeSubmodule === 'pos_terminal' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Catálogo Visual y Ordenado */}
              <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h3 className="font-bold text-slate-800 dark:text-white text-sm flex items-center gap-2">
                      <ShoppingCart className="w-4 h-4 text-[#0d828a]" />
                      Terminal de Venta Rápida (POS)
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Catálogo con imágenes para venta rápida de fármacos y servicios clínicos.
                    </p>
                  </div>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      placeholder="Buscar por nombre o SKU..."
                      value={tableSearch}
                      onChange={(e) => setTableSearch(e.target.value)}
                      className="pl-8 pr-3 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg text-xs outline-none focus:border-[#0d828a] w-52"
                    />
                  </div>
                </div>

                {/* Filtros de Categorías en Pestañas Ordenadas */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setPosCategoryFilter('all')}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition shrink-0 ${
                      posCategoryFilter === 'all'
                        ? 'bg-[#0d828a] text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    Todos ({products.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPosCategoryFilter('product')}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition shrink-0 ${
                      posCategoryFilter === 'product'
                        ? 'bg-[#0d828a] text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    Fármacos ({products.filter((p) => p.type === 'product').length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPosCategoryFilter('service')}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition shrink-0 ${
                      posCategoryFilter === 'service'
                        ? 'bg-[#0d828a] text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    Servicios Clínicos ({products.filter((p) => p.type === 'service').length})
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setPosCategoryFilter(String(cat.id))}
                      className={`px-3 py-1.5 rounded-lg font-semibold transition shrink-0 ${
                        posCategoryFilter === String(cat.id)
                          ? 'bg-[#0d828a] text-white shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>

                {/* Grid de Productos con Imágenes Comprimidas */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[580px] overflow-y-auto pr-1">
                  {products
                    .filter((p) => {
                      if (posCategoryFilter === 'product') return p.type === 'product';
                      if (posCategoryFilter === 'service') return p.type === 'service';
                      if (posCategoryFilter !== 'all') return String(p.category_id) === posCategoryFilter;
                      return true;
                    })
                    .filter((p) => !tableSearch || p.name.toLowerCase().includes(tableSearch.toLowerCase()) || p.sku.toLowerCase().includes(tableSearch.toLowerCase()))
                    .map((prod) => {
                      const availableStock = prod.type === 'product' ? getWarehouseProductStock(prod.id, posForm.warehouse_id) : 9999;
                      const isOutOfStock = prod.type === 'product' && availableStock <= 0;
                      return (
                        <div
                          key={prod.id}
                          onClick={() => {
                            if (isOutOfStock) {
                              notify(`✕ Sin stock: '${prod.name}' no tiene existencias en este almacén`, 'err');
                              return;
                            }
                            addToCart(prod);
                          }}
                          className={`p-3 rounded-xl border transition flex flex-col justify-between group shadow-2xs select-none ${
                            isOutOfStock
                              ? 'opacity-60 bg-slate-50/70 dark:bg-slate-900/40 border-dashed border-rose-300 dark:border-rose-900 cursor-not-allowed'
                              : 'border-slate-200 dark:border-slate-800 hover:border-[#0d828a] dark:hover:border-[#0d828a] hover:bg-teal-50/20 dark:hover:bg-slate-800/80 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            {/* Miniatura de Imagen Comprimida */}
                            {prod.image ? (
                              <img
                                src={prod.image}
                                alt={prod.name}
                                className={`w-12 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0 ${isOutOfStock ? 'grayscale opacity-70' : ''}`}
                              />
                            ) : (
                              <div className={`w-12 h-12 rounded-lg ${isOutOfStock ? 'bg-rose-50 text-rose-400' : 'bg-teal-50 dark:bg-slate-800 text-[#0d828a] dark:text-teal-400'} border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0`}>
                                {prod.type === 'service' ? <Stethoscope className="w-5 h-5" /> : <Package className="w-5 h-5" />}
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between text-[10px] text-slate-400 mb-0.5">
                                <span className="font-mono text-slate-500 dark:text-slate-400 font-semibold">{prod.sku}</span>
                                <span className="capitalize">{prod.type === 'service' ? 'Servicio' : 'Fármaco'}</span>
                              </div>
                              <div className="font-bold text-slate-800 dark:text-slate-100 text-xs line-clamp-2 leading-snug group-hover:text-[#0d828a] transition">
                                {prod.name}
                              </div>
                            </div>
                          </div>

                          <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                            <div>
                              <span className="text-sm font-black text-[#0d828a] dark:text-teal-400">
                                Bs. {Number(prod.sale_price).toFixed(2)}
                              </span>
                              {prod.type === 'product' && (
                                <div className="mt-0.5">
                                  {isOutOfStock ? (
                                    <span className="inline-block text-[9px] px-1.5 py-0.5 rounded font-bold bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                                      ✕ Sin Stock (0 {prod.unit})
                                    </span>
                                  ) : (
                                    <div className="text-[10px] text-teal-700 dark:text-teal-400 font-medium">
                                      Stock: {availableStock} {prod.unit}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                            {isOutOfStock ? (
                              <span className="w-6 h-6 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-400 flex items-center justify-center font-bold text-xs" title="Sin existencias">
                                ✕
                              </span>
                            ) : (
                              <span className="w-6 h-6 rounded-lg bg-teal-50 dark:bg-slate-800 text-[#0d828a] group-hover:bg-[#0d828a] group-hover:text-white flex items-center justify-center font-bold text-xs transition shadow-2xs">
                                +
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Ticket de Cobro con QR Editable */}
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
                <form onSubmit={handleCompleteSale} className="space-y-3.5">
                  <div className="pb-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-white text-xs">Comprobante de Venta</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-semibold text-slate-600 dark:text-slate-300">
                      {posForm.cart.length} ítems
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="text-[10px] font-semibold text-slate-500 block mb-1">Sucursal</label>
                      <select
                        value={posForm.branch_id}
                        onChange={(e) => setPosForm({ ...posForm, branch_id: e.target.value })}
                        className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg outline-none text-xs"
                      >
                        {branches.map((b) => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-slate-500 block mb-1">Almacén</label>
                      <select
                        value={posForm.warehouse_id}
                        onChange={(e) => setPosForm({ ...posForm, warehouse_id: e.target.value })}
                        className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg outline-none text-xs"
                      >
                        {warehouses.map((w) => (
                          <option key={w.id} value={w.id}>{w.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="text-[10px] font-semibold text-slate-500 block mb-1">Cliente / Tutor</label>
                      <input
                        placeholder="Nombre o Razón Social"
                        value={posForm.client_name}
                        onChange={(e) => setPosForm({ ...posForm, client_name: e.target.value })}
                        className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg outline-none text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-slate-500 block mb-1">NIT / CI</label>
                      <input
                        placeholder="0 si no requiere NIT"
                        value={posForm.client_nit}
                        onChange={(e) => setPosForm({ ...posForm, client_nit: e.target.value })}
                        className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg outline-none text-xs font-mono"
                      />
                    </div>
                  </div>

                  {/* Lista de ítems en carrito */}
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1 border-t border-b border-slate-100 dark:border-slate-800 py-2.5">
                    {posForm.cart.length === 0 ? (
                      <p className="text-center text-xs text-slate-400 py-4">El carrito de venta está vacío.</p>
                    ) : (
                      posForm.cart.map((item) => (
                        <div key={item.product_id} className="flex items-center justify-between text-xs">
                          <div className="truncate max-w-[130px]">
                            <div className="font-semibold text-slate-800 dark:text-slate-100 truncate">{item.name}</div>
                            <div className="text-[10px] text-slate-400">Bs. {item.unit_price.toFixed(2)} c/u</div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.product_id, -1)}
                              className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 flex items-center justify-center font-bold"
                            >
                              -
                            </button>
                            <span className="font-bold text-slate-800 dark:text-slate-200 w-5 text-center">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.product_id, 1)}
                              className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 flex items-center justify-center font-bold"
                            >
                              +
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.product_id)}
                              className="text-rose-500 hover:text-rose-700 ml-1"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Selector de Método de Pago */}
                  <div className="space-y-2 text-xs">
                    <label className="text-[10px] font-semibold text-slate-500 block">Forma de Pago</label>
                    <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
                      {['Efectivo', 'QR Simple', 'Tarjeta'].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPosForm({ ...posForm, payment_method: m })}
                          className={`py-1.5 rounded-lg border font-semibold transition ${
                            posForm.payment_method === m
                              ? 'bg-teal-50 dark:bg-teal-950/60 border-[#0d828a] text-[#0d828a] dark:text-teal-300 font-bold'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* VISUALIZACIÓN DE QR SIMPLE EDITABLE */}
                  {posForm.payment_method === 'QR Simple' && (
                    <div className="p-3 rounded-xl bg-teal-50/70 dark:bg-slate-800/80 border border-teal-200 dark:border-teal-800 space-y-2 text-xs animate-in fade-in">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 dark:text-white text-[11px] flex items-center gap-1.5">
                          <QrCode className="w-4 h-4 text-[#0d828a]" /> QR Simple Bolivia
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setQrEditForm(qrSettings);
                            openModal('qr');
                          }}
                          className="text-[10px] text-[#0d828a] dark:text-teal-400 hover:underline font-semibold flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" /> Configurar / Editar QR
                        </button>
                      </div>

                      {/* Tarjeta del QR mucho más grande, nítida y legible */}
                      <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200/90 dark:border-slate-700 flex flex-col items-center text-center shadow-xs">
                        <div className="text-[11px] font-semibold text-slate-500 mb-0.5">
                          Escanear para pagar con app bancaria
                        </div>
                        <div className="text-xl font-extrabold text-[#0d828a] dark:text-teal-400 mb-2">
                          Bs. {posTotal.toFixed(2)}
                        </div>

                        {/* Opciones de tipo de QR si la clínica subió su propio QR */}
                        {qrSettings.qr_image && (
                          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-[10px] font-semibold mb-2">
                            <button
                              type="button"
                              onClick={() => setQrDisplayMode('custom')}
                              className={`px-2 py-0.5 rounded-md transition ${qrDisplayMode === 'custom' ? 'bg-white dark:bg-slate-700 text-[#0d828a] dark:text-teal-300 shadow-2xs font-bold' : 'text-slate-500'}`}
                            >
                              QR de la Cuenta
                            </button>
                            <button
                              type="button"
                              onClick={() => setQrDisplayMode('dynamic')}
                              className={`px-2 py-0.5 rounded-md transition ${qrDisplayMode === 'dynamic' ? 'bg-white dark:bg-slate-700 text-[#0d828a] dark:text-teal-300 shadow-2xs font-bold' : 'text-slate-500'}`}
                            >
                              QR Dinámico ({posTotal.toFixed(2)} Bs.)
                            </button>
                          </div>
                        )}

                        {/* Imagen del QR GRANDE: w-48 h-48 con botón/hover para pantalla completa */}
                        <div
                          onClick={() => openModal('customerQr')}
                          className="relative group cursor-pointer p-3 bg-white rounded-2xl border-2 border-teal-300 dark:border-teal-700 hover:border-[#0d828a] transition shadow-md mb-2.5"
                          title="Clic para ampliar y mostrar al cliente en pantalla completa"
                        >
                          {activeQrImage ? (
                            <img
                              src={activeQrImage}
                              alt="QR Simple Bolivia"
                              className="w-48 h-48 object-contain rounded-lg transition duration-200 group-hover:scale-102"
                            />
                          ) : (
                            <div className="w-48 h-48 flex flex-col items-center justify-center text-slate-400">
                              <QrCode className="w-16 h-16 text-[#0d828a] animate-pulse mb-2" />
                              <span className="text-xs font-semibold">Generando QR...</span>
                            </div>
                          )}

                          <div className="absolute inset-0 bg-teal-950/70 rounded-2xl opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white text-xs font-bold transition duration-150 p-2">
                            <Eye className="w-7 h-7 mb-1.5 text-teal-300" />
                            <span>Clic para Pantalla Completa</span>
                            <span className="text-[10px] text-teal-200 font-normal">Mostrar QR grande al cliente</span>
                          </div>
                        </div>

                        {/* Botón directo para abrir el QR en Grande */}
                        <button
                          type="button"
                          onClick={() => openModal('customerQr')}
                          className="w-full py-2 px-3 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition"
                        >
                          <QrCode className="w-4 h-4" /> Ver QR en Grande para el Cliente
                        </button>

                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 w-full text-[11px] space-y-0.5 text-slate-600 dark:text-slate-300">
                          <div className="font-bold text-slate-800 dark:text-white">{qrSettings.bank_name}</div>
                          <div className="truncate">{qrSettings.account_holder}</div>
                          <div className="text-slate-400 text-[10px]">NIT / CI: {qrSettings.account_nit}</div>
                        </div>
                      </div>

                      {/* Subir comprobante o abrir cámara */}
                      <div className="pt-2 border-t border-teal-200/60 dark:border-teal-800/80 space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                            <Camera className="w-3.5 h-3.5 text-[#0d828a]" /> Comprobante de Pago QR:
                          </label>
                          {posForm.payment_proof && (
                            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                              ✓ Adjunto
                            </span>
                          )}
                        </div>

                        {posForm.payment_proof ? (
                          <div className="relative group p-1.5 bg-white dark:bg-slate-900 rounded-lg border border-teal-300 dark:border-teal-700 flex items-center gap-2">
                            <img
                              src={posForm.payment_proof}
                              alt="Comprobante QR"
                              className="w-14 h-14 object-cover rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                              onClick={() => {
                                setViewReceiptData({
                                  title: 'Comprobante de Pago QR (Vista Previa)',
                                  image: posForm.payment_proof,
                                  info: `Monto: Bs. ${posTotal.toFixed(2)} - Cliente: ${posForm.client_name || 'Sin Nombre'}`
                                });
                                openModal('viewReceipt');
                              }}
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-[11px] font-bold text-slate-800 dark:text-white truncate">Comprobante capturado</p>
                              <p className="text-[10px] text-slate-400">Clic en la foto para ampliar</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setPosForm((prev) => ({ ...prev, payment_proof: '' }))}
                              className="p-1 rounded text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              title="Quitar comprobante"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            <label className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-white dark:bg-slate-900 border border-teal-300 dark:border-teal-700 hover:border-[#0d828a] hover:bg-teal-50/50 dark:hover:bg-slate-800 rounded-lg cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200 transition shadow-2xs">
                              <Camera className="w-3.5 h-3.5 text-[#0d828a]" />
                              <span>Abrir Cámara</span>
                              <input
                                type="file"
                                accept="image/*"
                                capture="environment"
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    try {
                                      const base64 = await compressImage(file, 1200, 0.85);
                                      setPosForm((prev) => ({ ...prev, payment_proof: base64 }));
                                      notify('Comprobante capturado por cámara');
                                    } catch (err: any) {
                                      notify('Error al procesar foto: ' + err.message, 'err');
                                    }
                                  }
                                }}
                              />
                            </label>

                            <label className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-white dark:bg-slate-900 border border-teal-300 dark:border-teal-700 hover:border-[#0d828a] hover:bg-teal-50/50 dark:hover:bg-slate-800 rounded-lg cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200 transition shadow-2xs">
                              <Upload className="w-3.5 h-3.5 text-[#0d828a]" />
                              <span>Subir Archivo</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    try {
                                      const base64 = await compressImage(file, 1200, 0.85);
                                      setPosForm((prev) => ({ ...prev, payment_proof: base64 }));
                                      notify('Comprobante subido correctamente');
                                    } catch (err: any) {
                                      notify('Error al cargar archivo: ' + err.message, 'err');
                                    }
                                  }
                                }}
                              />
                            </label>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Totales */}
                  <div className="pt-1 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-slate-500">
                      <span>Subtotal:</span>
                      <span>Bs. {posSubtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-500">
                      <span>Descuento (Bs.):</span>
                      <input
                        type="number"
                        min="0"
                        value={posForm.discount}
                        onChange={(e) => setPosForm({ ...posForm, discount: e.target.value })}
                        className="w-16 px-1.5 py-0.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded text-right text-xs"
                      />
                    </div>
                    <div className="flex items-center justify-between text-sm font-black text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-800">
                      <span>Total a Cobrar:</span>
                      <span className="text-base text-[#0d828a] dark:text-teal-400">Bs. {posTotal.toFixed(2)}</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={posForm.cart.length === 0}
                    className="w-full py-2.5 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] disabled:opacity-50 text-white font-bold text-xs tracking-wide transition shadow-sm"
                  >
                    Emitir Comprobante (Bs. {posTotal.toFixed(2)})
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* =========================================================
              12. CAJA & FACTURACIÓN: COMPROBANTES DE VENTA
             ========================================================= */}
          {activeSubmodule === 'pos_sales' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white text-base flex items-center gap-2">
                    <Receipt className="w-5 h-5 text-[#0d828a]" />
                    Registro de Comprobantes y Facturación (Bolivia)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Historial de ventas con cálculo de costo de mercadería vendida (CMV) y margen de utilidad neta en Bs.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSubmodule('pos_terminal')}
                  className="px-4 py-2.5 rounded-xl bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-sm flex items-center gap-2 shadow-sm transition"
                >
                  <Plus className="w-4 h-4" /> Nueva Venta POS
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="text-sm font-bold text-slate-800 dark:text-white">
                    Ventas Emitidas ({filteredSales.length})
                  </div>
                  <input
                    type="text"
                    placeholder="Filtrar por comprobante o cliente..."
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    className="px-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-xl text-xs outline-none focus:border-[#0d828a] w-64"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 uppercase text-xs font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-5 py-3.5">Nº Comprobante</th>
                        <th className="px-5 py-3.5">Fecha y Hora</th>
                        <th className="px-5 py-3.5">Sucursal</th>
                        <th className="px-5 py-3.5">Cliente / CI-NIT</th>
                        <th className="px-5 py-3.5">Método</th>
                        <th className="px-5 py-3.5 text-center">Comprobante</th>
                        <th className="px-5 py-3.5 text-right">Total Cobrado (Bs.)</th>
                        <th className="px-5 py-3.5 text-right">Ganancia Bruta (Bs.)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredSales
                        .map((sale) => {
                          const totalVal = Number(sale.total ?? sale.total_amount ?? 0);
                          const profitVal = Number(sale.gross_profit ?? (totalVal - Number(sale.total_cost || 0)));
                          return (
                            <tr key={sale.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                              <td className="px-5 py-3.5 font-mono font-bold text-[#0d828a]">{sale.invoice_number}</td>
                              <td className="px-5 py-3.5 text-slate-600 dark:text-slate-400 font-mono text-xs">
                                {new Date(sale.created_at).toLocaleString('es-BO')}
                              </td>
                              <td className="px-5 py-3.5 text-slate-700 dark:text-slate-300 font-medium">{sale.branch?.name}</td>
                              <td className="px-5 py-3.5 font-semibold text-slate-800 dark:text-white">
                                {sale.client_name} <span className="text-slate-400 font-normal">({sale.client_nit || '0'})</span>
                              </td>
                              <td className="px-5 py-3.5">
                                <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 font-semibold text-slate-700 dark:text-slate-300 text-xs">
                                  {sale.payment_method}
                                </span>
                              </td>
                              <td className="px-5 py-3.5 text-center">
                                {sale.payment_proof ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setViewReceiptData({
                                        title: `Comprobante de Venta - ${sale.invoice_number}`,
                                        image: sale.payment_proof,
                                        info: `Cliente: ${sale.client_name} (${sale.client_nit || '0'}) • Total: Bs. ${totalVal.toFixed(2)} • Método: ${sale.payment_method}`
                                      });
                                      openModal('viewReceipt');
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-[#0d828a] dark:text-teal-300 hover:bg-teal-100 font-semibold text-xs inline-flex items-center gap-1.5 transition shadow-2xs"
                                  >
                                    <ImageIcon className="w-3.5 h-3.5" /> Ver Adjunto
                                  </button>
                                ) : (
                                  <span className="text-slate-400 text-xs italic">
                                    {sale.payment_method === 'QR Simple' ? 'Sin foto adjunta' : '—'}
                                  </span>
                                )}
                              </td>
                              <td className="px-5 py-3.5 text-right font-extrabold text-slate-900 dark:text-white text-base">
                                Bs. {totalVal.toFixed(2)}
                              </td>
                              <td className="px-5 py-3.5 text-right font-bold text-emerald-600 dark:text-emerald-400">
                                Bs. {profitVal.toFixed(2)}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
                <TablePagination total={filteredSales.length} />
              </div>
            </div>
          )}

          {/* =========================================================
              13. CAJA & FACTURACIÓN: INGRESOS Y EGRESOS DE CAJA
             ========================================================= */}
          {activeSubmodule === 'pos_cash_movements' && (
            <div className="space-y-5">
              {/* Encabezado y Acciones */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white text-base flex items-center gap-2">
                    <ArrowLeftRight className="w-5 h-5 text-[#0d828a]" />
                    Control de Ingresos y Egresos de Caja
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Gestión de salidas de efectivo, gastos operativos, compras menores y cobros extraordinarios por sucursal.
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMovementForm({
                        branch_id: selectedBranchId !== 'all' ? selectedBranchId : (branches[0] ? String(branches[0].id) : ''),
                        type: 'ingreso',
                        category: 'Cobro Extraordinario',
                        amount: '',
                        concept: '',
                        receipt_number: '',
                        voucher_image: '',
                      });
                      openModal('cashMovement');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
                  >
                    <ArrowUpRight className="w-4 h-4" /> + Registrar Ingreso
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMovementForm({
                        branch_id: selectedBranchId !== 'all' ? selectedBranchId : (branches[0] ? String(branches[0].id) : ''),
                        type: 'egreso',
                        category: 'Gasto Operativo Menor',
                        amount: '',
                        concept: '',
                        receipt_number: '',
                        voucher_image: '',
                      });
                      openModal('cashMovement');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
                  >
                    <ArrowDownRight className="w-4 h-4" /> - Registrar Egreso / Gasto
                  </button>
                </div>
              </div>

              {/* KPI Cards de Flujo de Caja */}
              {(() => {
                const totalIn = filteredCashMovements
                  .filter((m) => m.type === 'ingreso')
                  .reduce((sum, m) => sum + Number(m.amount || 0), 0);
                const totalOut = filteredCashMovements
                  .filter((m) => m.type === 'egreso')
                  .reduce((sum, m) => sum + Number(m.amount || 0), 0);
                const netBalance = totalIn - totalOut;

                return (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <ArrowUpRight className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Ingresos</span>
                        <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                          Bs. {totalIn.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                        </div>
                        <span className="text-[10px] text-slate-400">Ventas, aportes y cobros</span>
                      </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                        <ArrowDownRight className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Egresos / Gastos</span>
                        <div className="text-xl font-black text-rose-600 dark:text-rose-400">
                          Bs. {totalOut.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                        </div>
                        <span className="text-[10px] text-slate-400">Gastos diarios y compras menores</span>
                      </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-teal-50 dark:bg-slate-800 text-[#0d828a] dark:text-teal-400 flex items-center justify-center shrink-0">
                        <Wallet className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Saldo Neto en Caja</span>
                        <div className={`text-xl font-black ${netBalance >= 0 ? 'text-[#0d828a] dark:text-teal-400' : 'text-rose-600'}`}>
                          Bs. {netBalance.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                        </div>
                        <span className="text-[10px] text-slate-400">Diferencial disponible</span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Tabla de Movimientos de Caja */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-800 dark:text-white">
                      Movimientos Registrados ({filteredCashMovements.length})
                    </span>
                    <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs">
                      <button
                        type="button"
                        onClick={() => setMovementTypeFilter('all')}
                        className={`px-2.5 py-1 rounded-md font-semibold transition ${
                          movementTypeFilter === 'all'
                            ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                            : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                      >
                        Todos
                      </button>
                      <button
                        type="button"
                        onClick={() => setMovementTypeFilter('ingreso')}
                        className={`px-2.5 py-1 rounded-md font-semibold transition ${
                          movementTypeFilter === 'ingreso'
                            ? 'bg-emerald-500 text-white shadow-2xs'
                            : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                      >
                        Ingresos
                      </button>
                      <button
                        type="button"
                        onClick={() => setMovementTypeFilter('egreso')}
                        className={`px-2.5 py-1 rounded-md font-semibold transition ${
                          movementTypeFilter === 'egreso'
                            ? 'bg-rose-500 text-white shadow-2xs'
                            : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                      >
                        Egresos
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    placeholder="Filtrar por concepto, categoría o N° recibo..."
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    className="px-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-xl text-xs outline-none focus:border-[#0d828a] w-72"
                  />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 uppercase text-xs font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3.5">Fecha y Hora</th>
                        <th className="px-4 py-3.5">Sucursal</th>
                        <th className="px-4 py-3.5">Tipo</th>
                        <th className="px-4 py-3.5">Categoría</th>
                        <th className="px-4 py-3.5">Concepto / Detalle</th>
                        <th className="px-4 py-3.5">N° Recibo / Doc</th>
                        <th className="px-4 py-3.5">Cajero / Usuario</th>
                        <th className="px-4 py-3.5 text-right">Monto (Bs.)</th>
                        <th className="px-4 py-3.5 text-center">Comprobante</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {filteredCashMovements
                        .map((mov) => {
                          const isIngreso = mov.type === 'ingreso';
                          const amt = Number(mov.amount || 0);
                          return (
                            <tr key={mov.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                              <td className="px-4 py-3 text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                                {new Date(mov.movement_date || mov.created_at).toLocaleString('es-BO')}
                              </td>
                              <td className="px-4 py-3 text-slate-700 dark:text-slate-300 font-medium">
                                {mov.branch?.name || 'Sede General'}
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                                    isIngreso
                                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                                      : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                                  }`}
                                >
                                  {isIngreso ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                                  {isIngreso ? 'Ingreso' : 'Egreso'}
                                </span>
                              </td>
                              <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">
                                {mov.category}
                              </td>
                              <td className="px-4 py-3 text-slate-600 dark:text-slate-300 max-w-[200px] truncate" title={mov.concept}>
                                {mov.concept}
                              </td>
                              <td className="px-4 py-3 font-mono text-slate-500">
                                {mov.receipt_number || '—'}
                              </td>
                              <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                {mov.user?.name || 'Cajero de Turno'}
                              </td>
                              <td className={`px-4 py-3 text-right font-black text-sm ${isIngreso ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                {isIngreso ? '+' : '-'} Bs. {amt.toFixed(2)}
                              </td>
                              <td className="px-4 py-3 text-center">
                                {mov.voucher_image ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setViewReceiptData({
                                        title: `Comprobante de ${isIngreso ? 'Ingreso' : 'Egreso'} - Bs. ${amt.toFixed(2)}`,
                                        image: mov.voucher_image,
                                        info: `Concepto: ${mov.concept} • Categoría: ${mov.category} • Recibo: ${mov.receipt_number || 'N/A'}`
                                      });
                                      openModal('viewReceipt');
                                    }}
                                    className="px-2 py-1 rounded bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-[#0d828a] dark:text-teal-300 hover:bg-teal-100 font-semibold text-[11px] inline-flex items-center gap-1 transition"
                                  >
                                    <ImageIcon className="w-3 h-3" /> Ver Foto
                                  </button>
                                ) : (
                                  <span className="text-slate-400 italic text-[11px]">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
                <TablePagination total={filteredCashMovements.length} />
              </div>
            </div>
          )}

          {/* =========================================================
              13. CAJA & FACTURACIÓN: APERTURA Y CIERRE DE CAJA
             ========================================================= */}
          {activeSubmodule === 'pos_cash' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-[#0d828a]" />
                    Control de Arqueos y Turnos de Caja
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Apertura de turno por sucursal, registro de saldo inicial y balance de cierre.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const preferredBranch =
                      selectedBranchId !== 'all'
                        ? selectedBranchId
                        : (
                            branches.find(
                              (b) => !cashRegisters.some((c) => String(c.branch_id) === String(b.id) && c.status === 'open')
                            )?.id ?? branches[0]?.id
                          );
                    setCashForm({
                      branch_id: preferredBranch ? String(preferredBranch) : '',
                      opening_amount: '500',
                      notes: '',
                    });
                    openModal('cash');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Abrir Nuevo Turno de Caja
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800">
                    Historial de Turnos de Caja ({filteredCashRegisters.length})
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 uppercase text-xs font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Sucursal</th>
                        <th className="px-4 py-3">Cajero / Usuario</th>
                        <th className="px-4 py-3">Apertura</th>
                        <th className="px-4 py-3 text-right">Saldo Inicial (Bs.)</th>
                        <th className="px-4 py-3 text-right">Ventas Turno (Bs.)</th>
                        <th className="px-4 py-3 text-center">Estado</th>
                        <th className="px-4 py-3 text-center">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredCashRegisters.map((cash) => {
                        const shiftTotalSales =
                          Number(cash.cash_sales || 0) +
                          Number(cash.qr_sales || 0) +
                          Number(cash.card_sales || 0) +
                          Number(cash.transfer_sales || 0);
                        return (
                        <tr key={cash.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                          <td className="px-4 py-3 font-semibold text-slate-800 dark:text-white">{cash.branch?.name}</td>
                          <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{cash.user?.name || 'Administrador'}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                            {new Date(cash.opened_at).toLocaleString('es-BO')}
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-slate-700 dark:text-slate-200">
                            Bs. {Number(cash.opening_amount || 0).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-[#0d828a] dark:text-teal-400">
                            Bs. {shiftTotalSales.toFixed(2)}
                            {cash.status === 'closed' && cash.closing_amount !== null && (
                              <div className="text-[10px] font-normal text-slate-400">
                                Arqueo cierre: Bs. {Number(cash.closing_amount).toFixed(2)}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                                cash.status === 'open'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {cash.status === 'open' ? 'Abierta' : 'Cerrada'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            {cash.status === 'open' ? (
                              <button
                                type="button"
                                onClick={() => openCloseCashModal(cash)}
                                className="px-2.5 py-1 rounded bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 font-semibold transition"
                              >
                                Cerrar y Arquear
                              </button>
                            ) : (
                              <span className="text-slate-400 text-[11px]">Concluida</span>
                            )}
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <TablePagination total={filteredCashRegisters.length} />
              </div>
            </div>
          )}

          {/* =========================================================
              14. CATÁLOGO: MEDICAMENTOS E INSUMOS
             ========================================================= */}
          {activeSubmodule === 'cat_products' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#0d828a]" />
                    Catálogo Maestro de Fármacos e Insumos
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Precios de venta únicos a nivel nacional con historial de costo de compra en Bolivianos (Bs.).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openModal('product')}
                  className="px-3.5 py-2 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Registrar Fármaco / Insumo
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800">
                    Productos Físicos ({products.filter((p) => p.type === 'product').length})
                  </div>
                  <input
                    type="text"
                    placeholder="Buscar por SKU o descripción..."
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-[#0d828a] w-56"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 uppercase text-xs font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Fármaco / Insumo</th>
                        <th className="px-4 py-3">Código SKU</th>
                        <th className="px-4 py-3">Categoría</th>
                        <th className="px-4 py-3">Unidad</th>
                        <th className="px-4 py-3 text-right">Precio Compra (Bs.)</th>
                        <th className="px-4 py-3 text-right">Precio Venta Único (Bs.)</th>
                        <th className="px-4 py-3 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {products
                        .filter((p) => p.type === 'product' && (!tableSearch || p.name.toLowerCase().includes(tableSearch.toLowerCase()) || p.sku.toLowerCase().includes(tableSearch.toLowerCase())))
                        .map((prod) => (
                          <tr key={prod.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                            <td className="px-4 py-3 font-bold text-slate-800">
                              <div className="flex items-center gap-2.5">
                                {prod.image ? (
                                  <img
                                    src={prod.image}
                                    alt={prod.name}
                                    className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0 shadow-2xs"
                                  />
                                ) : (
                                  <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0d828a] font-bold text-[10px] shrink-0">
                                    Rx
                                  </div>
                                )}
                                <span>{prod.name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 font-mono font-bold text-[#0d828a]">{prod.sku}</td>
                            <td className="px-4 py-3 text-slate-600">{prod.category?.name || 'General'}</td>
                            <td className="px-4 py-3 text-slate-600 capitalize">{prod.unit}</td>
                            <td className="px-4 py-3 text-right text-slate-600">
                              Bs. {Number(prod.purchase_price || 0).toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right font-black text-slate-900">
                              Bs. {Number(prod.sale_price).toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProduct({ ...prod });
                                  openModal('editProduct');
                                }}
                                className="px-2.5 py-1 rounded bg-slate-100 hover:bg-teal-50 hover:text-[#0d828a] text-slate-600 font-semibold text-[11px] inline-flex items-center gap-1 transition"
                              >
                                <Edit3 className="w-3 h-3" /> Editar
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination total={products.filter((p) => p.type !== 'service').length} />
              </div>
            </div>
          )}

          {/* =========================================================
              15. CATÁLOGO: SERVICIOS CLÍNICOS & TARIFAS (EXACTO A IMAGEN DE REFERENCIA)
             ========================================================= */}
          {activeSubmodule === 'cat_services' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white text-base flex items-center gap-2">
                    <Tags className="w-5 h-5 text-[#0d828a]" />
                    Tarifas y Aranceles Clínicos
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Gestión de precios por prestación médica, consultas, cirugías, estética y laboratorio.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openModal('service')}
                    className="px-4 py-2.5 rounded-xl bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-sm flex items-center gap-2 shadow-sm transition"
                  >
                    <Plus className="w-4 h-4" /> Registrar
                  </button>
                  <button
                    type="button"
                    onClick={() => loadAllData()}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60 transition"
                    title="Actualizar datos"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Filtros de selección de la tabla idénticos a la referencia */}
              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Sucursal</label>
                  <select
                    value={selectedBranchId}
                    onChange={(e) => setSelectedBranchId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-xl text-xs outline-none focus:border-[#0d828a]"
                  >
                    <option value="all">Todas las sucursales</option>
                    {branches.map((b) => (
                      <option key={b.id} value={String(b.id)}>{b.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Categoría</label>
                  <select
                    value={serviceCategoryFilter}
                    onChange={(e) => setServiceCategoryFilter(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-xl text-xs outline-none focus:border-[#0d828a]"
                  >
                    <option value="">Todos</option>
                    {categories.map((c) => (
                      <option key={c.id} value={String(c.id)}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Moneda</label>
                  <select 
                    value={serviceCurrencyFilter}
                    onChange={(e) => setServiceCurrencyFilter(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-xl text-xs outline-none focus:border-[#0d828a]"
                  >
                    <option value="all">Todas</option>
                    <option value="BOB">BOB (Bolivianos)</option>
                    <option value="USD">USD (Dólares)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Modalidad de cobro</label>
                  <select 
                    value={serviceModalityFilter}
                    onChange={(e) => setServiceModalityFilter(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-xl text-xs outline-none focus:border-[#0d828a]"
                  >
                    <option value="all">Todos</option>
                    <option value="consulta">Por consulta</option>
                    <option value="noche">Por noche / internación</option>
                    <option value="procedimiento">Por procedimiento</option>
                  </select>
                </div>
              </div>

              {/* Tabla idéntica a la imagen de referencia */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 uppercase text-xs font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-5 py-4 w-12 text-center">Nº</th>
                        <th className="px-5 py-4">Tarifa / Procedimiento</th>
                        <th className="px-5 py-4">Precio</th>
                        <th className="px-5 py-4">Cobro</th>
                        <th className="px-5 py-4">Vigencia</th>
                        <th className="px-5 py-4">Estado</th>
                        <th className="px-5 py-4 text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {products
                        .filter((p) => p.type === 'service')
                        .filter((srv) => !serviceCategoryFilter || String(srv.category_id) === serviceCategoryFilter)
                        .map((srv, idx) => (
                          <tr key={srv.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                            <td className="px-5 py-4 text-center font-semibold text-slate-500 dark:text-slate-400">
                              {idx + 1}
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900 dark:text-white text-sm">
                                  {srv.name}
                                </span>
                                <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                  Por defecto
                                </span>
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {srv.sku} · {srv.category?.name || 'Servicio Médico General'}
                              </div>
                            </td>
                            <td className="px-5 py-4 font-extrabold text-slate-900 dark:text-white text-sm">
                              {Number(srv.sale_price).toFixed(2).replace('.', ',')} BOB
                            </td>
                            <td className="px-5 py-4 text-slate-600 dark:text-slate-300 text-sm">
                              Por atención
                            </td>
                            <td className="px-5 py-4 text-slate-600 dark:text-slate-300 text-sm">
                              Siempre
                            </td>
                            <td className="px-5 py-4">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Activo
                              </span>
                            </td>
                            <td className="px-5 py-4 text-center">
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingProduct({ ...srv });
                                    openModal('editProduct');
                                  }}
                                  className="p-1.5 rounded-lg text-sky-500 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/50 transition"
                                  title="Editar arancel"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (!window.confirm(`¿Dar de baja el arancel "${srv.name}"?`)) return;
                                    try {
                                      await apiRequest(`/products/${srv.id}`, { method: 'DELETE' });
                                      notify(`Arancel "${srv.name}" dado de baja`);
                                      loadAllData();
                                    } catch (err: any) {
                                      notify(err.message, 'err');
                                    }
                                  }}
                                  className="p-1.5 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition"
                                  title="Eliminar"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination total={products.filter((p) => p.type === 'service').length} />
              </div>
            </div>
          )}

          {/* =========================================================
              16. CATÁLOGO: CATEGORÍAS
             ========================================================= */}
          {activeSubmodule === 'cat_categories' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Tags className="w-4 h-4 text-[#0d828a]" />
                    Clasificación Taxonómica y Categorías
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Estructuración de medicamentos, alimentos balanceados, material descartable y servicios.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openModal('category')}
                  className="px-3.5 py-2 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Registrar Categoría
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 font-bold text-slate-800 text-xs">
                  Categorías Registradas ({categories.length})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 uppercase text-xs font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Código</th>
                        <th className="px-4 py-3">Nombre</th>
                        <th className="px-4 py-3">Tipo de Aplicación</th>
                        <th className="px-4 py-3 text-center">Ítems Vinculados</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {categories.map((cat) => (
                        <tr key={cat.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                          <td className="px-4 py-3 font-mono font-bold text-[#0d828a]">{cat.code}</td>
                          <td className="px-4 py-3 font-bold text-slate-800">{cat.name}</td>
                          <td className="px-4 py-3 capitalize text-slate-600">
                            {cat.type === 'service' ? 'Servicios Clínicos' : 'Fármacos e Insumos'}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 font-semibold text-slate-700">
                              {products.filter((p) => p.category_id === cat.id).length}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination total={categories.length} />
              </div>
            </div>
          )}

          {/* =========================================================
              16B. REPORTES GRÁFICOS Y ANALÍTICA
             ========================================================= */}
          {(activeSubmodule === 'rep_sales' ||
            activeSubmodule === 'rep_profitability' ||
            activeSubmodule === 'rep_purchases' ||
            activeSubmodule === 'rep_inventory' ||
            activeSubmodule === 'rep_cash') && (
            <ReportsModule
              activeReport={activeSubmodule as ReportSubmoduleId}
              onSelectReport={(id) => setActiveSubmodule(id)}
              sales={sales}
              purchaseEntries={purchaseEntries}
              warehouseStocks={warehouseStocks}
              cashRegisters={cashRegisters}
              cashMovements={cashMovements}
              products={products}
              branches={branches}
              selectedBranchId={selectedBranchId}
              canExport={hasPermission('reports_export') || hasPermission('reports_view')}
            />
          )}

          {/* =========================================================
              17. CONFIGURACIÓN: SUCURSALES
             ========================================================= */}
          {activeSubmodule === 'org_branches' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#0d828a]" />
                    Gestión de Sucursales y Filiales (Bolivia)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Administración de clínicas veterinarias y farmacias distribuidas a nivel nacional.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openModal('branch')}
                  className="px-3.5 py-2 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Registrar Nueva Sucursal
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800">
                    Sucursales Activas ({branches.length})
                  </div>
                  <input
                    type="text"
                    placeholder="Buscar por nombre o ciudad..."
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-[#0d828a] w-56"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 uppercase text-xs font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Código</th>
                        <th className="px-4 py-3">Nombre de la Sucursal</th>
                        <th className="px-4 py-3">Ciudad</th>
                        <th className="px-4 py-3">NIT Sucursal</th>
                        <th className="px-4 py-3">Teléfono</th>
                        <th className="px-4 py-3">Responsable Técnico</th>
                        <th className="px-4 py-3 text-center">Almacenes</th>
                        <th className="px-4 py-3 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {branches
                        .filter((b) => !tableSearch || b.name.toLowerCase().includes(tableSearch.toLowerCase()) || b.city.toLowerCase().includes(tableSearch.toLowerCase()))
                        .map((b) => {
                          const whs = warehouses.filter((w) => w.branch_id === b.id);
                          return (
                            <tr key={b.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                              <td className="px-4 py-3 font-mono font-bold text-[#0d828a]">{b.code}</td>
                              <td className="px-4 py-3 font-bold text-slate-800">
                                {b.name} {b.is_main && <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold ml-1">Matriz</span>}
                              </td>
                              <td className="px-4 py-3 text-slate-700">{b.city}</td>
                              <td className="px-4 py-3 font-mono text-slate-500">{b.nit || 'S/N'}</td>
                              <td className="px-4 py-3 text-slate-700">{b.phone || 'S/T'}</td>
                              <td className="px-4 py-3 text-slate-700">{b.manager_name || 'Dr. Asignado'}</td>
                              <td className="px-4 py-3 text-center">
                                <span className="px-2 py-0.5 rounded-full bg-teal-50 text-[#0d828a] font-bold">
                                  {whs.length}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingBranch({ ...b });
                                    openModal('editBranch');
                                  }}
                                  className="px-2.5 py-1 rounded bg-slate-100 hover:bg-teal-50 hover:text-[#0d828a] text-slate-600 font-semibold text-[11px] inline-flex items-center gap-1 transition"
                                >
                                  <Edit3 className="w-3 h-3" /> Editar
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
                <TablePagination total={branches.length} />
              </div>
            </div>
          )}

          {/* =========================================================
              18. CONFIGURACIÓN: ALMACENES POR SUCURSAL
             ========================================================= */}
          {activeSubmodule === 'org_warehouses' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <WarehouseIcon className="w-4 h-4 text-[#0d828a]" />
                    Almacenes y Depósitos por Sucursal
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Almacén central de abastecimiento, farmacias satélites y bodegas quirúrgicas.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openModal('warehouse')}
                  className="px-3.5 py-2 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Registrar Almacén
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800">
                    Almacenes Registrados ({warehouses.length})
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 uppercase text-xs font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Código</th>
                        <th className="px-4 py-3">Nombre del Almacén</th>
                        <th className="px-4 py-3">Sucursal Perteneciente</th>
                        <th className="px-4 py-3">Tipo</th>
                        <th className="px-4 py-3 text-center">Jerarquía</th>
                        <th className="px-4 py-3 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {warehouses.map((wh) => (
                        <tr key={wh.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                          <td className="px-4 py-3 font-mono font-bold text-[#0d828a]">{wh.code}</td>
                          <td className="px-4 py-3 font-bold text-slate-800">{wh.name}</td>
                          <td className="px-4 py-3 text-slate-700">{wh.branch?.name} ({wh.branch?.city})</td>
                          <td className="px-4 py-3 capitalize text-slate-600">{wh.type}</td>
                          <td className="px-4 py-3 text-center">
                            {wh.is_central ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-200">
                                Almacén Central
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600">
                                Satélite / Local
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingWarehouse({ ...wh });
                                openModal('editWarehouse');
                              }}
                              className="px-2.5 py-1 rounded bg-slate-100 hover:bg-teal-50 hover:text-[#0d828a] text-slate-600 font-semibold text-[11px] inline-flex items-center gap-1 transition"
                            >
                              <Edit3 className="w-3 h-3" /> Editar
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination total={warehouses.length} />
              </div>
            </div>
          )}

          {/* =========================================================
              19. CONFIGURACIÓN: USUARIOS Y PERMISOS
             ========================================================= */}
          {activeSubmodule === 'org_users' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#0d828a]" />
                    Control de Usuarios y Designación de Sucursales
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Asignación de roles de seguridad (Administrador, Veterinario, Caja, Almacenes) y sucursales autorizadas.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openModal('user')}
                  className="px-3.5 py-2 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Registrar Usuario
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800">
                    Usuarios del Sistema ({usersList.length})
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 uppercase text-xs font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Nombre</th>
                        <th className="px-4 py-3">Correo (Login)</th>
                        <th className="px-4 py-3">Rol Asignado</th>
                        <th className="px-4 py-3">Sucursal Principal</th>
                        <th className="px-4 py-3">Sucursales Autorizadas</th>
                        <th className="px-4 py-3 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {usersList.map((usr) => (
                        <tr key={usr.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                          <td className="px-4 py-3 font-bold text-slate-800">{usr.name}</td>
                          <td className="px-4 py-3 font-mono text-slate-600">{usr.email}</td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded bg-teal-50 text-[#0d828a] font-semibold text-[10px] capitalize">
                              {usr.role}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-700">{usr.default_branch?.name || 'Cualquiera'}</td>
                          <td className="px-4 py-3 text-slate-600">
                            {usr.branches && usr.branches.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {usr.branches.map((b: any) => (
                                  <span key={b.id} className="px-1.5 py-0.2 bg-slate-100 rounded text-[10px]">
                                    {b.code}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              'Acceso Global'
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUser({
                                  ...usr,
                                  branch_ids: usr.branches && usr.branches.length > 0 ? usr.branches.map((b: any) => b.id) : [usr.default_branch_id],
                                });
                                openModal('editUser');
                              }}
                              className="px-2.5 py-1 rounded bg-slate-100 hover:bg-teal-50 hover:text-[#0d828a] text-slate-600 font-semibold text-[11px] inline-flex items-center gap-1 transition"
                            >
                              <Edit3 className="w-3 h-3" /> Editar
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination total={usersList.length} />
              </div>
            </div>
          )}

          {/* =========================================================
              20. CONFIGURACIÓN: ROLES Y PERMISOS POR MÓDULO
             ========================================================= */}
          {activeSubmodule === 'org_roles' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[#0d828a]" />
                    Matriz de Roles y Control de Permisos Granulares
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Define privilegios específicos de lectura, edición y transacciones en POS, Inventario FEFO, Clínica y Sucursales.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingRole(null);
                    setRoleForm({
                      name: '',
                      code: '',
                      description: '',
                      permissions: ['clinic_view', 'inventory_view', 'pos_view'],
                    });
                    openModal('role');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Crear Nuevo Rol
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800">
                    Roles Registrados en la Red ({rolesList.length})
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Control de autorización para cajas, almacenes y consultorios
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 uppercase text-xs font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Rol / Cargo</th>
                        <th className="px-4 py-3">Código Identificador</th>
                        <th className="px-4 py-3">Descripción Funcional</th>
                        <th className="px-4 py-3">Permisos Habilitados</th>
                        <th className="px-4 py-3">Tipo</th>
                        <th className="px-4 py-3 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {rolesList.map((r: any) => (
                        <tr key={r.id || r.code} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                          <td className="px-4 py-3 font-bold text-slate-800">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-lg bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0d828a] font-bold text-xs">
                                {r.name.charAt(0)}
                              </div>
                              <span>{r.name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                            {r.code}
                          </td>
                          <td className="px-4 py-3 text-slate-600 max-w-xs">
                            {r.description || 'Sin descripción'}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1.5 max-w-lg">
                              {PERMISSION_MODULES.map((mod) => {
                                const assigned = mod.actions.filter((a) => (r.permissions || []).includes(a.id));
                                const hasLegacy = mod.id === 'clinic' && (r.permissions || []).includes('appointments_view');
                                if (assigned.length === 0 && !hasLegacy) return null;
                                const isFull = assigned.length === mod.actions.length;

                                return (
                                  <div
                                    key={mod.id}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs shadow-2xs"
                                  >
                                    <span className="font-bold text-slate-700 dark:text-slate-200">
                                      {mod.name.split(' ')[0]}:
                                    </span>
                                    {isFull ? (
                                      <span className="px-1.5 py-0.5 rounded bg-emerald-100/70 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 font-semibold text-[10px]">
                                        Acceso Total
                                      </span>
                                    ) : (
                                      <div className="flex items-center gap-1">
                                        {assigned.map((a) => (
                                          <span
                                            key={a.id}
                                            className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-[10px] text-slate-600 dark:text-slate-300 font-medium"
                                          >
                                            {a.label.split(' ')[0]}
                                          </span>
                                        ))}
                                        {hasLegacy && !assigned.some(a => a.id === 'clinic_view') && (
                                          <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px]">Citas</span>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                              {(!r.permissions || r.permissions.length === 0) && (
                                <span className="text-slate-400 text-xs italic">Sin permisos asignados</span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            {r.is_system ? (
                              <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold text-[10px]">
                                Sistema Base
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 font-semibold text-[10px]">
                                Personalizado
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingRole(r);
                                  setRoleForm({
                                    name: r.name,
                                    code: r.code,
                                    description: r.description || '',
                                    permissions: Array.isArray(r.permissions) ? [...r.permissions] : [],
                                  });
                                  openModal('role');
                                }}
                                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-slate-700 hover:text-[#0d828a] text-slate-700 dark:text-slate-200 font-semibold text-xs inline-flex items-center gap-1.5 transition"
                                title="Editar nombre y permisos del rol"
                              >
                                <Edit3 className="w-3.5 h-3.5" /> Editar Permisos
                              </button>
                              {!r.is_system && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRole(r.id, r.name)}
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 font-semibold text-xs inline-flex items-center gap-1 transition"
                                  title="Eliminar este rol de usuario"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination total={rolesList.length} />
              </div>
            </div>
          )}
          </>
          )}
        </main>
      </div>

      {/* =========================================================
          MODALES DE CREACIÓN (INGENIERÍA MODULAR LIMPIA)
         ========================================================= */}

      {/* 1. Modal Sucursal */}
      <Modal
        isOpen={modalState.branch}
        onClose={() => closeModal('branch')}
        title="Registrar Nueva Sucursal"
        subtitle="Agrega una nueva filial clínica a la red nacional de Bolivia"
      >
        <form onSubmit={handleCreateBranch} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Código Único *</label>
              <input
                required
                placeholder="SUC-CBBA"
                value={branchForm.code}
                onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Ciudad *</label>
              <select
                value={branchForm.city}
                onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                <option>Santa Cruz</option>
                <option>La Paz</option>
                <option>Cochabamba</option>
                <option>Tarija</option>
                <option>Sucre</option>
                <option>Oruro</option>
                <option>Potosí</option>
                <option>Beni</option>
                <option>Pando</option>
              </select>
            </div>
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Nombre de la Sucursal *</label>
            <input
              required
              placeholder="Ej. Sucursal Las Palmas"
              value={branchForm.name}
              onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">NIT Sucursal</label>
              <input
                placeholder="1028495023"
                value={branchForm.nit}
                onChange={(e) => setBranchForm({ ...branchForm, nit: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Teléfono</label>
              <input
                placeholder="77000000"
                value={branchForm.phone}
                onChange={(e) => setBranchForm({ ...branchForm, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Dirección / Zona</label>
            <input
              placeholder="Av. San Martín #450"
              value={branchForm.address}
              onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Responsable Médico</label>
            <input
              placeholder="Dr. / Lic."
              value={branchForm.manager_name}
              onChange={(e) => setBranchForm({ ...branchForm, manager_name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            />
          </div>
          <label className="flex items-center gap-2 text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={branchForm.create_default_warehouse}
              onChange={(e) => setBranchForm({ ...branchForm, create_default_warehouse: e.target.checked })}
              className="accent-[#0d828a]"
            />
            Crear almacén / farmacia automáticamente para esta sucursal
          </label>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => closeModal('branch')}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition"
            >
              Guardar Sucursal
            </button>
          </div>
        </form>
      </Modal>

      {/* 2. Modal Almacén */}
      <Modal
        isOpen={modalState.warehouse}
        onClose={() => closeModal('warehouse')}
        title="Crear Almacén o Farmacia"
        subtitle="Vincula un nuevo depósito físico a una de las sucursales"
      >
        <form onSubmit={handleCreateWarehouse} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Sucursal a la que pertenece *</label>
            <select
              value={warehouseForm.branch_id}
              onChange={(e) => setWarehouseForm({ ...warehouseForm, branch_id: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>{b.name} ({b.city})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Código Almacén *</label>
              <input
                required
                placeholder="ALM-DEP-02"
                value={warehouseForm.code}
                onChange={(e) => setWarehouseForm({ ...warehouseForm, code: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Tipo de Almacén *</label>
              <select
                value={warehouseForm.type}
                onChange={(e) => setWarehouseForm({ ...warehouseForm, type: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                <option value="farmacia">Farmacia / Tienda</option>
                <option value="deposito">Depósito Principal</option>
                <option value="quirofano">Quirófano / Cirugía</option>
                <option value="cuarentena">Cuarentena / Mermas</option>
              </select>
            </div>
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Nombre del Almacén *</label>
            <input
              required
              placeholder="Ej. Farmacia Mostrador Matriz"
              value={warehouseForm.name}
              onChange={(e) => setWarehouseForm({ ...warehouseForm, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Descripción / Uso</label>
            <input
              placeholder="Ubicación física y responsable"
              value={warehouseForm.description}
              onChange={(e) => setWarehouseForm({ ...warehouseForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            />
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => closeModal('warehouse')}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition"
            >
              Crear Almacén
            </button>
          </div>
        </form>
      </Modal>

      {/* 3. Modal Usuario */}
      <Modal
        isOpen={modalState.user}
        onClose={() => closeModal('user')}
        title="Crear Usuario y Designar Sucursales"
        subtitle="Asigna credenciales, rol laboral y sedes autorizadas"
      >
        <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Nombre Completo *</label>
            <input
              required
              placeholder="Dr. Juan Pérez"
              value={userForm.name}
              onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Correo (Login) *</label>
              <input
                type="email"
                required
                placeholder="juan@vetbolivia.bo"
                value={userForm.email}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Contraseña *</label>
              <input
                type="password"
                required
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Rol Operativo *</label>
              <select
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                <option value="admin">Administrador General</option>
                <option value="veterinario">Médico Veterinario</option>
                <option value="cajero">Cajero / POS</option>
                <option value="almacenero">Encargado de Almacenes</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Sucursal por Defecto</label>
              <select
                value={userForm.default_branch_id}
                onChange={(e) => setUserForm({ ...userForm, default_branch_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1.5">Sucursales Autorizadas</label>
            <div className="space-y-1.5 max-h-32 overflow-y-auto border border-slate-200 rounded-lg p-3 bg-slate-50/50">
              {branches.map((b) => {
                const checked = userForm.branch_ids.includes(b.id);
                return (
                  <label key={b.id} className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setUserForm({ ...userForm, branch_ids: [...userForm.branch_ids, b.id] });
                        } else {
                          setUserForm({ ...userForm, branch_ids: userForm.branch_ids.filter((id) => id !== b.id) });
                        }
                      }}
                      className="accent-[#0d828a]"
                    />
                    <span>{b.code} — {b.name} ({b.city})</span>
                  </label>
                );
              })}
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => closeModal('user')}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition"
            >
              Guardar Usuario
            </button>
          </div>
        </form>
      </Modal>

      {/* 4. Modal Producto */}
      <Modal
        isOpen={modalState.product}
        onClose={() => closeModal('product')}
        title="Registrar Fármaco o Insumo Físico"
        subtitle="Precios en Bolivianos (Bs.) con catálogo unificado"
      >
        <form onSubmit={handleCreateProduct} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Categoría</label>
              <select
                value={productForm.category_id}
                onChange={(e) => setProductForm({ ...productForm, category_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                <option value="">-- Sin categoría --</option>
                {categories.filter((c) => c.type === 'product').map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Código SKU *</label>
              <input
                required
                placeholder="MED-001"
                value={productForm.sku}
                onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Nombre Comercial del Fármaco *</label>
            <input
              required
              placeholder="Ej. NexGard Spectra 7.5 - 15kg"
              value={productForm.name}
              onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">
              Foto / Imagen del Fármaco (Compresión Web Automática ~25KB)
            </label>
            <div className="flex items-center gap-3">
              {productForm.image ? (
                <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                  <img src={productForm.image} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setProductForm({ ...productForm, image: '' })}
                    className="absolute top-0 right-0 bg-rose-600 text-white rounded-bl p-0.5"
                    title="Eliminar imagen"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <label className="w-14 h-14 rounded-lg border-2 border-dashed border-slate-300 hover:border-[#0d828a] flex flex-col items-center justify-center cursor-pointer text-slate-400 hover:text-[#0d828a] transition shrink-0 bg-slate-50">
                  <Camera className="w-5 h-5" />
                  <span className="text-[9px] font-semibold mt-0.5">Subir</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        try {
                          const compressed = await compressImage(file, 400, 0.75);
                          setProductForm({ ...productForm, image: compressed });
                        } catch {
                          notify('Error al procesar la imagen', 'err');
                        }
                      }
                    }}
                  />
                </label>
              )}
              <div className="text-[11px] text-slate-500 leading-tight">
                <span className="font-semibold text-slate-700">Optimización de Carga:</span> Se comprime al instante en canvas a JPEG liviano para catálogo rápido en POS y Almacenes.
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Unidad Medida</label>
              <select
                value={productForm.unit}
                onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                <option value="unidad">Unidad</option>
                <option value="frasco">Frasco</option>
                <option value="caja">Caja</option>
                <option value="comprimido">Comprimido</option>
                <option value="ampolla">Ampolla</option>
                <option value="kg">Kilogramo</option>
                <option value="ml">Mililitro</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Precio Compra Ref. (Bs.)</label>
              <input
                type="number"
                step="0.01"
                required
                value={productForm.purchase_price}
                onChange={(e) => setProductForm({ ...productForm, purchase_price: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Precio Venta Único (Bs.) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={productForm.sale_price}
                onChange={(e) => setProductForm({ ...productForm, sale_price: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a] font-bold"
              />
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => closeModal('product')}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition"
            >
              Guardar Fármaco
            </button>
          </div>
        </form>
      </Modal>

      {/* 5. Modal Servicio */}
      <Modal
        isOpen={modalState.service}
        onClose={() => closeModal('service')}
        title="Registrar Servicio Clínico o Procedimiento"
        subtitle="Aranceles de consulta, cirugía o peluquería en Bs."
      >
        <form onSubmit={handleCreateService} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Nombre del Servicio *</label>
            <input
              required
              placeholder="Ej. Consulta Médica General Canina"
              value={serviceForm.name}
              onChange={(e) => setServiceForm({ ...serviceForm, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Código Identificador</label>
              <input
                placeholder="SRV-CONS-01"
                value={serviceForm.sku}
                onChange={(e) => setServiceForm({ ...serviceForm, sku: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Arancel al Público (Bs.) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={serviceForm.sale_price}
                onChange={(e) => setServiceForm({ ...serviceForm, sale_price: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a] font-bold"
              />
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => closeModal('service')}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition"
            >
              Guardar Servicio
            </button>
          </div>
        </form>
      </Modal>

      {/* 6. Modal Categoría */}
      <Modal
        isOpen={modalState.category}
        onClose={() => closeModal('category')}
        title="Crear Nueva Categoría"
        subtitle="Clasificación para farmacia o servicios clínicos"
      >
        <form onSubmit={handleCreateCategory} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Código de Categoría *</label>
              <input
                required
                placeholder="CAT-VAC"
                value={categoryForm.code}
                onChange={(e) => setCategoryForm({ ...categoryForm, code: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Tipo *</label>
              <select
                value={categoryForm.type}
                onChange={(e) => setCategoryForm({ ...categoryForm, type: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                <option value="product">Fármacos / Insumos Físicos</option>
                <option value="service">Servicios Clínicos</option>
              </select>
            </div>
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Nombre de la Categoría *</label>
            <input
              required
              placeholder="Ej. Vacunas y Biológicos"
              value={categoryForm.name}
              onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            />
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => closeModal('category')}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition"
            >
              Guardar Categoría
            </button>
          </div>
        </form>
      </Modal>

      {/* 7. Modal Proveedor */}
      <Modal
        isOpen={modalState.supplier}
        onClose={() => closeModal('supplier')}
        title="Registrar Proveedor Homologado"
        subtitle="Laboratorios farmacéuticos y distribuidores autorizados en Bolivia"
      >
        <form onSubmit={handleCreateSupplier} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Razón Social / Empresa *</label>
            <input
              required
              placeholder="Ej. Agrovet Market Bolivia S.R.L."
              value={supplierForm.name}
              onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">NIT *</label>
              <input
                required
                placeholder="1029384019"
                value={supplierForm.nit}
                onChange={(e) => setSupplierForm({ ...supplierForm, nit: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Ciudad *</label>
              <input
                value={supplierForm.city}
                onChange={(e) => setSupplierForm({ ...supplierForm, city: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Persona de Contacto</label>
              <input
                placeholder="Lic. María Rodríguez"
                value={supplierForm.contact_name}
                onChange={(e) => setSupplierForm({ ...supplierForm, contact_name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Teléfono</label>
              <input
                placeholder="3-3450000"
                value={supplierForm.phone}
                onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => closeModal('supplier')}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition"
            >
              Guardar Proveedor
            </button>
          </div>
        </form>
      </Modal>

      {/* 8. Modal Compra con Lote */}
      <Modal
        isOpen={modalState.purchase}
        onClose={() => closeModal('purchase')}
        title="Ingresar Compra de Proveedor con Lote"
        subtitle="Actualiza stock físico, fecha de expiración (FEFO) y recalcula Costo Promedio (CPP)"
      >
        <form onSubmit={handleCreatePurchaseEntry} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Proveedor *</label>
              <select
                value={purchaseForm.supplier_id}
                onChange={(e) => setPurchaseForm({ ...purchaseForm, supplier_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Almacén Receptor *</label>
              <select
                value={purchaseForm.warehouse_id}
                onChange={(e) => setPurchaseForm({ ...purchaseForm, warehouse_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.name} ({w.branch?.city})</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Nº Factura / Remisión</label>
              <input
                placeholder="FAC-90812"
                value={purchaseForm.invoice_number}
                onChange={(e) => setPurchaseForm({ ...purchaseForm, invoice_number: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Fecha de Ingreso</label>
              <input
                type="date"
                value={purchaseForm.entry_date}
                onChange={(e) => setPurchaseForm({ ...purchaseForm, entry_date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Fármaco o Insumo *</label>
            <select
              value={purchaseForm.product_id}
              onChange={(e) => setPurchaseForm({ ...purchaseForm, product_id: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            >
              {products.filter((p) => p.type === 'product').map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Número de Lote *</label>
              <input
                required
                placeholder="LOTE-2026-X"
                value={purchaseForm.lot_number}
                onChange={(e) => setPurchaseForm({ ...purchaseForm, lot_number: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a] font-mono"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Fecha de Caducidad (FEFO) *</label>
              <input
                type="date"
                required
                value={purchaseForm.expires_at}
                onChange={(e) => setPurchaseForm({ ...purchaseForm, expires_at: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Cantidad Comprada *</label>
              <input
                type="number"
                min="1"
                required
                value={purchaseForm.quantity}
                onChange={(e) => setPurchaseForm({ ...purchaseForm, quantity: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a] font-bold"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Precio Unitario de Compra (Bs.) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={purchaseForm.unit_cost}
                onChange={(e) => setPurchaseForm({ ...purchaseForm, unit_cost: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a] font-bold"
              />
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => closeModal('purchase')}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition"
            >
              Registrar Entrada
            </button>
          </div>
        </form>
      </Modal>

      {/* 9. Modal Traspaso */}
      <Modal
        isOpen={modalState.transfer}
        onClose={() => closeModal('transfer')}
        title="Despachar Traspaso entre Almacenes"
        subtitle="El sistema deduce existencias por criterio FEFO en el origen e incrementa el destino"
      >
        <form onSubmit={handleCreateTransfer} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Almacén Origen *</label>
              <select
                value={transferForm.source_warehouse_id}
                onChange={(e) => setTransferForm({ ...transferForm, source_warehouse_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.name} ({w.branch?.city})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Almacén Destino *</label>
              <select
                value={transferForm.target_warehouse_id}
                onChange={(e) => setTransferForm({ ...transferForm, target_warehouse_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.name} ({w.branch?.city})</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Fármaco / Insumo *</label>
            <select
              value={transferForm.product_id}
              onChange={(e) => setTransferForm({ ...transferForm, product_id: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            >
              {products.filter((p) => p.type === 'product').map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Cantidad a Transferir *</label>
            <input
              type="number"
              min="1"
              required
              value={transferForm.quantity}
              onChange={(e) => setTransferForm({ ...transferForm, quantity: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a] font-bold"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Observaciones / Motivo</label>
            <input
              placeholder="Reabastecimiento urgente de farmacia satélite"
              value={transferForm.notes}
              onChange={(e) => setTransferForm({ ...transferForm, notes: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            />
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => closeModal('transfer')}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition"
            >
              Ejecutar Traspaso
            </button>
          </div>
        </form>
      </Modal>

      {/* 10. Modal Cliente */}
      <Modal
        isOpen={modalState.client}
        onClose={() => closeModal('client')}
        title="Registrar Propietario (Cliente)"
        subtitle="Datos del tutor para historial médico y facturación"
      >
        <form onSubmit={handleCreateClient} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Nombre Completo del Tutor *</label>
            <input
              required
              placeholder="Carlos Menacho"
              value={clientForm.name}
              onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">CI o NIT (Facturación)</label>
              <input
                placeholder="4839201"
                value={clientForm.ci_nit}
                onChange={(e) => setClientForm({ ...clientForm, ci_nit: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a] font-mono"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Teléfono / WhatsApp *</label>
              <input
                required
                placeholder="77000000"
                value={clientForm.phone}
                onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Ciudad</label>
              <input
                value={clientForm.city}
                onChange={(e) => setClientForm({ ...clientForm, city: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Correo Electrónico</label>
              <input
                type="email"
                placeholder="cliente@gmail.com"
                value={clientForm.email}
                onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => closeModal('client')}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition"
            >
              Guardar Tutor
            </button>
          </div>
        </form>
      </Modal>

      {/* 11. Modal Mascota */}
      <Modal
        isOpen={modalState.pet}
        onClose={() => closeModal('pet')}
        title="Registrar Nuevo Paciente (Mascota)"
        subtitle="Asigna el paciente a un tutor registrado"
      >
        <form onSubmit={handleCreatePet} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-600 block mb-1">Propietario / Tutor *</label>
            <select
              required
              value={petForm.client_id}
              onChange={(e) => setPetForm({ ...petForm, client_id: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            >
              <option value="">-- Selecciona un tutor --</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name} (CI: {c.ci_nit || 'S/N'})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Nombre del Paciente *</label>
              <input
                required
                placeholder="Max"
                value={petForm.name}
                onChange={(e) => setPetForm({ ...petForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Especie *</label>
              <select
                value={petForm.species}
                onChange={(e) => setPetForm({ ...petForm, species: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                <option>Canino</option>
                <option>Felino</option>
                <option>Equino</option>
                <option>Ave</option>
                <option>Roedor / Exótico</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Raza</label>
              <input
                placeholder="Golden Retriever"
                value={petForm.breed}
                onChange={(e) => setPetForm({ ...petForm, breed: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Sexo</label>
              <select
                value={petForm.sex}
                onChange={(e) => setPetForm({ ...petForm, sex: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                <option>Macho</option>
                <option>Hembra</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Peso (kg)</label>
              <input
                type="number"
                step="0.1"
                placeholder="25.5"
                value={petForm.weight_kg}
                onChange={(e) => setPetForm({ ...petForm, weight_kg: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Microchip (si aplica)</label>
              <input
                placeholder="9810981290"
                value={petForm.microchip}
                onChange={(e) => setPetForm({ ...petForm, microchip: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a] font-mono"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Alergias o Condiciones</label>
              <input
                placeholder="Penicilina, etc."
                value={petForm.allergies}
                onChange={(e) => setPetForm({ ...petForm, allergies: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => closeModal('pet')}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition"
            >
              Guardar Paciente
            </button>
          </div>
        </form>
      </Modal>

      {/* 12. Modal Cita */}
      <Modal
        isOpen={modalState.appointment}
        onClose={() => closeModal('appointment')}
        title="Agendar Nueva Cita / Turno Clínico"
        subtitle="Reserva de horario médico por sucursal"
      >
        <form onSubmit={handleCreateAppointment} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Sucursal *</label>
              <select
                value={appointmentForm.branch_id}
                onChange={(e) => setAppointmentForm({ ...appointmentForm, branch_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Fecha y Hora *</label>
              <input
                type="datetime-local"
                required
                value={appointmentForm.scheduled_at}
                onChange={(e) => setAppointmentForm({ ...appointmentForm, scheduled_at: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Tutor *</label>
              <select
                required
                value={appointmentForm.client_id}
                onChange={(e) => {
                  const cId = e.target.value;
                  const firstPet = pets.find((p) => String(p.client_id) === cId);
                  setAppointmentForm({
                    ...appointmentForm,
                    client_id: cId,
                    pet_id: firstPet ? String(firstPet.id) : '',
                  });
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                <option value="">-- Selecciona un tutor --</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Paciente (Mascota) *</label>
              <select
                required
                value={appointmentForm.pet_id}
                onChange={(e) => setAppointmentForm({ ...appointmentForm, pet_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                <option value="">-- Selecciona mascota --</option>
                {pets
                  .filter((p) => !appointmentForm.client_id || String(p.client_id) === String(appointmentForm.client_id))
                  .map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.species})</option>
                  ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Tipo de Atención</label>
              <select
                value={appointmentForm.type}
                onChange={(e) => setAppointmentForm({ ...appointmentForm, type: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                <option value="consulta">Consulta General</option>
                <option value="vacunacion">Vacunación / Desparasitación</option>
                <option value="cirugia">Cirugía / Procedimiento</option>
                <option value="estetica">Peluquería y Baño</option>
                <option value="urgencia">Urgencia Médica</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Motivo Principal *</label>
              <input
                required
                placeholder="Ej. Chequeo preventivo anual"
                value={appointmentForm.reason}
                onChange={(e) => setAppointmentForm({ ...appointmentForm, reason: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => closeModal('appointment')}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition"
            >
              Agendar Turno
            </button>
          </div>
        </form>
      </Modal>

      {/* 13. Modal Consulta SOAP */}
      <Modal
        isOpen={modalState.consultation}
        onClose={() => closeModal('consultation')}
        title="Registrar Atención Médica (Metodología SOAP)"
        subtitle="Registro clínico completo con deducción automática de fármacos por FEFO"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreateConsultation} className="space-y-4 text-xs">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Sucursal *</label>
              <select
                value={consultationForm.branch_id}
                onChange={(e) => setConsultationForm({ ...consultationForm, branch_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Almacén Fármacos *</label>
              <select
                value={consultationForm.warehouse_id}
                onChange={(e) => setConsultationForm({ ...consultationForm, warehouse_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Paciente *</label>
              <select
                required
                value={consultationForm.pet_id}
                onChange={(e) => setConsultationForm({ ...consultationForm, pet_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                <option value="">-- Selecciona paciente --</option>
                {pets.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.species} - Tutor: {p.client?.name})</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Peso Actual (kg)</label>
              <input
                type="number"
                step="0.1"
                placeholder="15.2"
                value={consultationForm.weight_kg}
                onChange={(e) => setConsultationForm({ ...consultationForm, weight_kg: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Temperatura (°C)</label>
              <input
                type="number"
                step="0.1"
                placeholder="38.5"
                value={consultationForm.temperature_c}
                onChange={(e) => setConsultationForm({ ...consultationForm, temperature_c: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Tipo de Visita</label>
              <select
                value={consultationForm.visit_type}
                onChange={(e) => setConsultationForm({ ...consultationForm, visit_type: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              >
                <option value="consulta">Consulta General</option>
                <option value="control">Control Posoperatorio</option>
                <option value="vacunacion">Vacunación</option>
                <option value="urgencia">Urgencia</option>
              </select>
            </div>
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">S - Subjetivo (Anamnesis / Motivo de consulta) *</label>
            <textarea
              required
              rows={2}
              placeholder="El tutor relata decaimiento hace 2 días, inapetencia y vómitos aislados..."
              value={consultationForm.anamnesis}
              onChange={(e) => setConsultationForm({ ...consultationForm, anamnesis: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">O - Objetivo (Examen Físico)</label>
              <textarea
                rows={2}
                placeholder="Mucosas rosadas, TRC 2s, linfonodos normales, dolor leve a la palpación epigástrica..."
                value={consultationForm.physical_exam}
                onChange={(e) => setConsultationForm({ ...consultationForm, physical_exam: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">A - Apreciación (Diagnóstico presuntivo) *</label>
              <textarea
                required
                rows={2}
                placeholder="Gastritis aguda alimentaria. Descarte de parasitosis intestinal."
                value={consultationForm.diagnosis}
                onChange={(e) => setConsultationForm({ ...consultationForm, diagnosis: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
          </div>
          <div>
            <label className="font-semibold text-slate-600 block mb-1">P - Plan (Tratamiento & Prescripción para el tutor) *</label>
            <textarea
              required
              rows={2}
              placeholder="Omeprazol 1mg/kg cada 24h por 7 días. Dieta blanda. Rehidratación oral."
              value={consultationForm.treatment}
              onChange={(e) => setConsultationForm({ ...consultationForm, treatment: e.target.value, prescription: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            />
          </div>
          <div className="p-3 bg-teal-50/60 rounded-xl border border-teal-200/80 space-y-2">
            <span className="font-bold text-teal-900 block text-[11px]">
              Deducción de Fármaco Aplicado en Clínica (Criterio FEFO automático)
            </span>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <select
                  value={consultationForm.insumo_product_id}
                  onChange={(e) => setConsultationForm({ ...consultationForm, insumo_product_id: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-teal-300 rounded-lg bg-white text-xs"
                >
                  <option value="">-- Sin insumo deducible --</option>
                  {products.filter((p) => p.type === 'product').map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.unit})</option>
                  ))}
                </select>
              </div>
              <div>
                <input
                  type="number"
                  min="1"
                  placeholder="Cantidad (1)"
                  value={consultationForm.insumo_qty}
                  onChange={(e) => setConsultationForm({ ...consultationForm, insumo_qty: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-teal-300 rounded-lg bg-white text-xs"
                />
              </div>
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => closeModal('consultation')}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition"
            >
              Completar Consulta
            </button>
          </div>
        </form>
      </Modal>

      {/* 14. Modal Apertura de Caja */}
      <Modal
        isOpen={modalState.cash}
        onClose={() => closeModal('cash')}
        title="Apertura de Turno de Caja"
        subtitle="Registra el monto inicial de cambio por sucursal"
      >
        <form onSubmit={handleOpenCash} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-600 dark:text-slate-300 block mb-1">Sucursal de Caja *</label>
            <select
              value={cashForm.branch_id}
              onChange={(e) => setCashForm({ ...cashForm, branch_id: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-[#0d828a]"
            >
              {branches.map((b) => {
                const hasOpen = cashRegisters.some((c) => String(c.branch_id) === String(b.id) && c.status === 'open');
                return (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.city}){hasOpen ? ' — Ya tiene caja abierta' : ''}
                  </option>
                );
              })}
            </select>
            {cashRegisters.some((c) => String(c.branch_id) === String(cashForm.branch_id) && c.status === 'open') && (
              <div className="mt-2 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium">
                Esta sucursal ya tiene un turno abierto. Cierra y arquea esa caja primero o selecciona otra sucursal.
              </div>
            )}
          </div>
          <div>
            <label className="font-semibold text-slate-600 dark:text-slate-300 block mb-1">Monto de Apertura (Cambio en Bs.) *</label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={cashForm.opening_amount}
              onChange={(e) => setCashForm({ ...cashForm, opening_amount: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-[#0d828a] font-bold text-sm"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-600 dark:text-slate-300 block mb-1">Observaciones de Turno</label>
            <input
              placeholder="Turno mañana / Caja principal"
              value={cashForm.notes}
              onChange={(e) => setCashForm({ ...cashForm, notes: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-[#0d828a]"
            />
          </div>
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => closeModal('cash')}
              className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition"
            >
              Abrir Caja
            </button>
          </div>
        </form>
      </Modal>

      {/* 14B. Modal Cierre y Arqueo de Caja */}
      <Modal
        isOpen={modalState.closeCash}
        onClose={() => {
          closeModal('closeCash');
          setClosingRegister(null);
        }}
        title="Cierre y Arqueo de Caja"
        subtitle={closingRegister ? `${closingRegister.branch?.name || 'Sucursal'} · Turno #${closingRegister.id}` : ''}
      >
        {closingRegister && (
          <form onSubmit={handleCloseCashSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              <div>
                <div className="text-[11px] text-slate-500">Saldo Inicial</div>
                <div className="font-bold text-slate-800 dark:text-white">
                  Bs. {Number(closingRegister.opening_amount || 0).toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Ventas en Efectivo</div>
                <div className="font-bold text-emerald-600 dark:text-emerald-400">
                  + Bs. {Number(closingRegister.cash_sales || 0).toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">QR Simple / Tarjeta</div>
                <div className="font-bold text-[#0d828a] dark:text-teal-400">
                  Bs. {(Number(closingRegister.qr_sales || 0) + Number(closingRegister.card_sales || 0) + Number(closingRegister.transfer_sales || 0)).toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Egresos / Gastos</div>
                <div className="font-bold text-rose-600 dark:text-rose-400">
                  - Bs. {Number(closingRegister.expenses_amount || 0).toFixed(2)}
                </div>
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                Monto Real Contado en Efectivo al Cierre (Bs.) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={closeCashForm.closing_amount}
                onChange={(e) => setCloseCashForm({ ...closeCashForm, closing_amount: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-[#0d828a] font-bold text-sm"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-600 dark:text-slate-300 block mb-1">Observaciones de Cierre</label>
              <input
                placeholder="Arqueo sin novedades"
                value={closeCashForm.notes}
                onChange={(e) => setCloseCashForm({ ...closeCashForm, notes: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  closeModal('closeCash');
                  setClosingRegister(null);
                }}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg shadow-sm transition"
              >
                Confirmar Cierre y Arqueo
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* 15. Modal Configuración / Edición QR Simple */}
      <Modal
        isOpen={modalState.qr}
        onClose={() => closeModal('qr')}
        title="Configurar Código QR Simple y Datos Bancarios"
        subtitle="Actualiza el código QR y cuenta bancaria que verán los cajeros y clientes al cobrar"
      >
        <form onSubmit={handleSaveQrSettings} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-600 block mb-1">
              Imagen del Código QR Simple (Compresión Automática) *
            </label>
            <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl border border-slate-200">
              {qrEditForm.qr_image ? (
                <div className="relative w-28 h-28 rounded-lg overflow-hidden border border-slate-300 bg-white p-1 shrink-0">
                  <img src={qrEditForm.qr_image} alt="QR Code" className="w-full h-full object-contain" />
                  <button
                    type="button"
                    onClick={() => setQrEditForm({ ...qrEditForm, qr_image: '' })}
                    className="absolute top-1 right-1 bg-rose-600 text-white rounded p-1 shadow"
                    title="Eliminar QR"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <label className="w-28 h-28 rounded-lg border-2 border-dashed border-slate-300 hover:border-[#0d828a] flex flex-col items-center justify-center cursor-pointer text-slate-400 hover:text-[#0d828a] transition shrink-0 bg-white">
                  <QrCode className="w-8 h-8" />
                  <span className="text-[10px] font-bold mt-1">Cargar QR</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        try {
                          const compressed = await compressImage(file, 450, 0.85);
                          setQrEditForm({ ...qrEditForm, qr_image: compressed });
                        } catch {
                          notify('Error al procesar imagen de QR', 'err');
                        }
                      }
                    }}
                  />
                </label>
              )}
              <div className="text-[11px] text-slate-500 space-y-1">
                <p className="font-bold text-slate-700">Suba una captura o foto de su QR Simple bancario.</p>
                <p>El sistema lo procesará y optimizará automáticamente para mostrarlo en el POS y comprobantes.</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Entidad Bancaria *</label>
              <input
                required
                placeholder="Ej. Banco Unión, BCP, Banco Bisa"
                value={qrEditForm.bank_name}
                onChange={(e) => setQrEditForm({ ...qrEditForm, bank_name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">NIT o CI del Titular *</label>
              <input
                required
                placeholder="1028495023"
                value={qrEditForm.account_nit}
                onChange={(e) => setQrEditForm({ ...qrEditForm, account_nit: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-600 block mb-1">Nombre o Razón Social del Titular *</label>
            <input
              required
              placeholder="Ej. Veterinaria Bolivia S.R.L."
              value={qrEditForm.account_holder}
              onChange={(e) => setQrEditForm({ ...qrEditForm, account_holder: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => closeModal('qr')}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" /> Guardar QR Simple
            </button>
          </div>
        </form>
      </Modal>

      {/* 16. Modal Crear / Editar Rol & Permisos */}
      <Modal
        isOpen={modalState.role}
        onClose={() => {
          setEditingRole(null);
          closeModal('role');
        }}
        title={editingRole ? `Editar Permisos del Rol: ${editingRole.name}` : "Crear Rol de Usuario y Asignar Privilegios"}
        subtitle="Define qué módulos puede ver y qué acciones (Crear, Editar, Eliminar) puede ejecutar este perfil"
        maxWidth="max-w-4xl"
      >
        <form onSubmit={handleCreateRole} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Nombre del Rol *</label>
              <input
                required
                placeholder="Ej. Supervisor de Sucursal"
                value={roleForm.name}
                onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Código Identificador *</label>
              <input
                required
                placeholder="ej. supervisor"
                value={roleForm.code}
                disabled={!!editingRole}
                onChange={(e) => setRoleForm({ ...roleForm, code: e.target.value.toLowerCase().replace(/\s+/g, '_') })}
                className={`w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-mono ${
                  editingRole ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : 'focus:border-[#0d828a]'
                }`}
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-600 block mb-1">Descripción de Funciones</label>
            <input
              placeholder="Responsable de supervisión diaria, aperturas y arqueos de caja"
              value={roleForm.description}
              onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div>
                <label className="font-bold text-slate-800 dark:text-slate-100 block text-xs">
                  Matriz de Permisos por Módulo y Acciones
                </label>
                <p className="text-[11px] text-slate-400">
                  Selecciona de forma clara qué módulos puede ver y qué acciones (Crear, Editar, Eliminar) puede realizar.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const allActions = PERMISSION_MODULES.flatMap((m) => m.actions.map((a) => a.id));
                    setRoleForm({ ...roleForm, permissions: allActions });
                  }}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 transition"
                >
                  Seleccionar Todos
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const viewActions = PERMISSION_MODULES.flatMap((m) => m.actions.filter((a) => a.action === 'view').map((a) => a.id));
                    setRoleForm({ ...roleForm, permissions: viewActions });
                  }}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100 transition"
                >
                  Solo Lectura
                </button>
                <button
                  type="button"
                  onClick={() => setRoleForm({ ...roleForm, permissions: [] })}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg hover:bg-slate-200 transition"
                >
                  Desmarcar Todos
                </button>
              </div>
            </div>

            <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
              {PERMISSION_MODULES.map((mod) => {
                const ModIcon = mod.icon || Shield;
                const modActionIds = mod.actions.map((a) => a.id);
                const allModChecked = modActionIds.every((id) => roleForm.permissions.includes(id));
                const someModChecked = modActionIds.some((id) => roleForm.permissions.includes(id));

                const toggleAllInModule = () => {
                  if (allModChecked) {
                    setRoleForm({
                      ...roleForm,
                      permissions: roleForm.permissions.filter((id) => !modActionIds.includes(id)),
                    });
                  } else {
                    const newPerms = Array.from(new Set([...roleForm.permissions, ...modActionIds]));
                    setRoleForm({ ...roleForm, permissions: newPerms });
                  }
                };

                return (
                  <div
                    key={mod.id}
                    className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs transition"
                  >
                    {/* Header del Módulo */}
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-[#0d828a] flex items-center justify-center border border-teal-100 dark:border-teal-900">
                          <ModIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-800 dark:text-slate-100 text-xs">
                            {mod.name}
                          </h4>
                          <p className="text-[10px] text-slate-400">
                            {mod.description}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={toggleAllInModule}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition border ${
                          allModChecked
                            ? 'bg-teal-50 dark:bg-teal-950/40 text-[#0d828a] border-teal-200 dark:border-teal-800'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-teal-300'
                        }`}
                      >
                        {allModChecked ? '✓ Módulo Completo' : someModChecked ? 'Completar Módulo' : 'Marcar Todo'}
                      </button>
                    </div>

                    {/* Acciones del Módulo */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {mod.actions.map((act) => {
                        const isChecked = roleForm.permissions.includes(act.id);
                        let ActionIcon = Eye;
                        let actionBadgeBg = 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300';
                        if (act.action === 'create') {
                          ActionIcon = Plus;
                          actionBadgeBg = 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300';
                        } else if (act.action === 'edit') {
                          ActionIcon = Edit3;
                          actionBadgeBg = 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300';
                        } else if (act.action === 'delete') {
                          ActionIcon = Trash2;
                          actionBadgeBg = 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300';
                        }

                        return (
                          <label
                            key={act.id}
                            className={`flex items-start gap-2 p-2.5 rounded-lg border cursor-pointer transition select-none ${
                              isChecked
                                ? 'bg-teal-50/40 dark:bg-teal-950/20 border-[#0d828a]/40 shadow-2xs'
                                : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  const viewAction = mod.actions.find((a) => a.action === 'view');
                                  const permsToAdd = [act.id];
                                  if (viewAction && !roleForm.permissions.includes(viewAction.id)) {
                                    permsToAdd.push(viewAction.id);
                                  }
                                  setRoleForm({
                                    ...roleForm,
                                    permissions: Array.from(new Set([...roleForm.permissions, ...permsToAdd])),
                                  });
                                } else {
                                  if (act.action === 'view') {
                                    setRoleForm({
                                      ...roleForm,
                                      permissions: roleForm.permissions.filter((id) => !modActionIds.includes(id)),
                                    });
                                  } else {
                                    setRoleForm({
                                      ...roleForm,
                                      permissions: roleForm.permissions.filter((id) => id !== act.id),
                                    });
                                  }
                                }
                              }}
                              className="mt-0.5 rounded text-[#0d828a] focus:ring-[#0d828a]"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <span className={`p-0.5 rounded ${actionBadgeBg}`}>
                                  <ActionIcon className="w-3 h-3" />
                                </span>
                                <span className="font-bold text-slate-800 dark:text-white text-xs truncate">
                                  {act.label}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-tight">
                                {act.description}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingRole(null);
                closeModal('role');
              }}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" /> {editingRole ? 'Guardar Cambios de Permisos' : 'Guardar Nuevo Rol'}
            </button>
          </div>
        </form>
      </Modal>

      {/* 17. Modal Editar Sucursal */}
      <Modal
        isOpen={modalState.editBranch}
        onClose={() => closeModal('editBranch')}
        title={`Editar Sucursal: ${editingBranch?.code || ''}`}
        subtitle="Actualiza los datos institucionales, ciudad y responsable técnico de la filial"
      >
        {editingBranch && (
          <form onSubmit={handleEditBranchSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Código de Sucursal</label>
                <input
                  disabled
                  value={editingBranch.code}
                  className="w-full px-3 py-2 border border-slate-200 bg-slate-50 text-slate-500 rounded-lg outline-none font-mono font-bold"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Ciudad *</label>
                <select
                  value={editingBranch.city}
                  onChange={(e) => setEditingBranch({ ...editingBranch, city: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
                >
                  <option value="Santa Cruz">Santa Cruz</option>
                  <option value="La Paz">La Paz</option>
                  <option value="Cochabamba">Cochabamba</option>
                  <option value="Tarija">Tarija</option>
                  <option value="Sucre">Sucre</option>
                  <option value="Oruro">Oruro</option>
                  <option value="Potosí">Potosí</option>
                  <option value="Beni">Beni</option>
                  <option value="Pando">Pando</option>
                </select>
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-600 block mb-1">Nombre Comercial de la Sucursal *</label>
              <input
                required
                value={editingBranch.name}
                onChange={(e) => setEditingBranch({ ...editingBranch, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a] font-bold"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-600 block mb-1">NIT de Sucursal</label>
                <input
                  value={editingBranch.nit || ''}
                  onChange={(e) => setEditingBranch({ ...editingBranch, nit: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Teléfono / Celular</label>
                <input
                  value={editingBranch.phone || ''}
                  onChange={(e) => setEditingBranch({ ...editingBranch, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-600 block mb-1">Dirección Completa</label>
              <input
                value={editingBranch.address || ''}
                onChange={(e) => setEditingBranch({ ...editingBranch, address: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-600 block mb-1">Encargado / Responsable Técnico</label>
              <input
                value={editingBranch.manager_name || ''}
                onChange={(e) => setEditingBranch({ ...editingBranch, manager_name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => closeModal('editBranch')}
                className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" /> Guardar Cambios
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* 18. Modal Editar Almacén */}
      <Modal
        isOpen={modalState.editWarehouse}
        onClose={() => closeModal('editWarehouse')}
        title={`Editar Almacén: ${editingWarehouse?.code || ''}`}
        subtitle="Modifica la denominación, función y asignación del depósito o farmacia"
      >
        {editingWarehouse && (
          <form onSubmit={handleEditWarehouseSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Sucursal a la que Pertenece *</label>
                <select
                  value={editingWarehouse.branch_id}
                  onChange={(e) => setEditingWarehouse({ ...editingWarehouse, branch_id: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name} ({b.city})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Tipo de Almacén *</label>
                <select
                  value={editingWarehouse.type}
                  onChange={(e) => setEditingWarehouse({ ...editingWarehouse, type: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
                >
                  <option value="farmacia">Farmacia / Venta Mostrador</option>
                  <option value="deposito">Depósito General</option>
                  <option value="consultorio">Consultorio Médico</option>
                  <option value="central">Almacén Central Distribuidor</option>
                </select>
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-600 block mb-1">Nombre del Almacén *</label>
              <input
                required
                value={editingWarehouse.name}
                onChange={(e) => setEditingWarehouse({ ...editingWarehouse, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a] font-bold"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-600 block mb-1">Descripción / Ubicación Interna</label>
              <input
                value={editingWarehouse.description || ''}
                onChange={(e) => setEditingWarehouse({ ...editingWarehouse, description: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="edit_is_central"
                checked={Boolean(editingWarehouse.is_central)}
                onChange={(e) => setEditingWarehouse({ ...editingWarehouse, is_central: e.target.checked })}
                className="rounded text-[#0d828a] focus:ring-[#0d828a]"
              />
              <label htmlFor="edit_is_central" className="font-semibold text-slate-700">
                Designar como Almacén Central de Distribución (Abastecedor)
              </label>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => closeModal('editWarehouse')}
                className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" /> Guardar Cambios
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* 19. Modal Editar Usuario y Asignación de Sucursales */}
      <Modal
        isOpen={modalState.editUser}
        onClose={() => closeModal('editUser')}
        title={`Editar Usuario: ${editingUser?.name || ''}`}
        subtitle="Ajusta los accesos, rol de seguridad y sucursales habilitadas"
      >
        {editingUser && (
          <form onSubmit={handleEditUserSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Nombre Completo *</label>
                <input
                  required
                  value={editingUser.name}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Correo Electrónico *</label>
                <input
                  required
                  type="email"
                  value={editingUser.email}
                  onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Rol en el Sistema *</label>
                <select
                  value={editingUser.role}
                  onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a] font-semibold"
                >
                  <option value="super_admin">Administrador General</option>
                  <option value="veterinario">Médico Veterinario</option>
                  <option value="cajero">Cajero / Recepción</option>
                  <option value="almacenero">Jefe de Almacén</option>
                  <option value="gerente_sucursal">Gerente de Sucursal</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Sucursal por Defecto *</label>
                <select
                  value={editingUser.default_branch_id}
                  onChange={(e) => setEditingUser({ ...editingUser, default_branch_id: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name} ({b.city})</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Sucursales con Acceso Autorizado:</label>
              <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                {branches.map((b) => {
                  const authorized = (editingUser.branch_ids || []).includes(b.id);
                  return (
                    <label key={b.id} className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 cursor-pointer hover:border-teal-400">
                      <input
                        type="checkbox"
                        checked={authorized}
                        onChange={(e) => {
                          const currentIds: number[] = editingUser.branch_ids || [];
                          if (e.target.checked) {
                            setEditingUser({ ...editingUser, branch_ids: [...currentIds, b.id] });
                          } else {
                            if (currentIds.length > 1) {
                              setEditingUser({ ...editingUser, branch_ids: currentIds.filter((id) => id !== b.id) });
                            } else {
                              notify('El usuario debe tener al menos una sucursal autorizada', 'err');
                            }
                          }
                        }}
                        className="rounded text-[#0d828a] focus:ring-[#0d828a]"
                      />
                      <div>
                        <div className="font-bold text-slate-800 text-[11px]">{b.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{b.city} • {b.code}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => closeModal('editUser')}
                className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" /> Guardar Cambios de Usuario
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* 20. Modal Editar Fármaco / Insumo */}
      <Modal
        isOpen={modalState.editProduct}
        onClose={() => closeModal('editProduct')}
        title={`Editar Fármaco: ${editingProduct?.sku || ''}`}
        subtitle="Ajusta precios de venta y compra, categoría y foto comprimida"
      >
        {editingProduct && (
          <form onSubmit={handleEditProductSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Categoría</label>
                <select
                  value={editingProduct.category_id || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, category_id: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
                >
                  <option value="">-- Sin categoría --</option>
                  {categories.filter((c) => c.type === 'product').map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Código SKU</label>
                <input
                  disabled
                  value={editingProduct.sku}
                  className="w-full px-3 py-2 border border-slate-200 bg-slate-50 text-slate-500 rounded-lg outline-none font-mono font-bold"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-600 block mb-1">Nombre Comercial del Fármaco *</label>
              <input
                required
                value={editingProduct.name}
                onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a] font-bold"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-600 block mb-1">
                Foto / Imagen (Compresión Web Automática ~25KB)
              </label>
              <div className="flex items-center gap-3">
                {editingProduct.image ? (
                  <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                    <img src={editingProduct.image} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setEditingProduct({ ...editingProduct, image: '' })}
                      className="absolute top-0 right-0 bg-rose-600 text-white rounded-bl p-0.5"
                      title="Eliminar imagen"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <label className="w-14 h-14 rounded-lg border-2 border-dashed border-slate-300 hover:border-[#0d828a] flex flex-col items-center justify-center cursor-pointer text-slate-400 hover:text-[#0d828a] transition shrink-0 bg-slate-50">
                    <Camera className="w-5 h-5" />
                    <span className="text-[9px] font-semibold mt-0.5">Subir</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          try {
                            const compressed = await compressImage(file, 400, 0.75);
                            setEditingProduct({ ...editingProduct, image: compressed });
                          } catch {
                            notify('Error al procesar la imagen', 'err');
                          }
                        }
                      }}
                    />
                  </label>
                )}
                <div className="text-[11px] text-slate-500 leading-tight">
                  <span className="font-semibold text-slate-700">Optimización activa:</span> Cambia o añade la foto del fármaco para el POS e Inventarios.
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Unidad de Medida</label>
                <select
                  value={editingProduct.unit}
                  onChange={(e) => setEditingProduct({ ...editingProduct, unit: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
                >
                  <option value="unidad">Unidad</option>
                  <option value="frasco">Frasco</option>
                  <option value="caja">Caja</option>
                  <option value="comprimido">Comprimido</option>
                  <option value="ampolla">Ampolla</option>
                  <option value="kg">Kilogramo</option>
                  <option value="ml">Mililitro</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Precio Compra Ref. (Bs.)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={editingProduct.purchase_price}
                  onChange={(e) => setEditingProduct({ ...editingProduct, purchase_price: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a]"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Precio Venta Único (Bs.) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={editingProduct.sale_price}
                  onChange={(e) => setEditingProduct({ ...editingProduct, sale_price: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#0d828a] font-bold text-sm text-[#0d828a]"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => closeModal('editProduct')}
                className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg shadow-sm transition flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" /> Guardar Cambios
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* 21. Modal Registrar Movimiento de Caja (Ingreso / Egreso) */}
      <Modal
        isOpen={modalState.cashMovement}
        onClose={() => closeModal('cashMovement')}
        title={movementForm.type === 'ingreso' ? 'Registrar Ingreso a Caja' : 'Registrar Egreso / Gasto de Caja'}
        subtitle={
          movementForm.type === 'ingreso'
            ? 'Entrada de dinero a caja por aportes o cobros directos'
            : 'Salida de dinero de caja por gastos de operación, insumos menores o servicios'
        }
      >
        <form onSubmit={handleCreateCashMovement} className="space-y-4 text-xs">
          <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setMovementForm((prev) => ({ ...prev, type: 'egreso', category: 'Gasto Operativo Menor' }))}
              className={`flex-1 py-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition ${
                movementForm.type === 'egreso'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <ArrowDownRight className="w-4 h-4" /> Egreso / Gasto
            </button>
            <button
              type="button"
              onClick={() => setMovementForm((prev) => ({ ...prev, type: 'ingreso', category: 'Cobro Extraordinario' }))}
              className={`flex-1 py-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition ${
                movementForm.type === 'ingreso'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" /> Ingreso
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Sucursal *</label>
              <select
                value={movementForm.branch_id}
                onChange={(e) => setMovementForm({ ...movementForm, branch_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg outline-none focus:border-[#0d828a]"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name} ({b.city})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Categoría *</label>
              <select
                value={movementForm.category}
                onChange={(e) => setMovementForm({ ...movementForm, category: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg outline-none focus:border-[#0d828a]"
              >
                {movementForm.type === 'egreso' ? (
                  <>
                    <option value="Gasto Operativo Menor">Gasto Operativo Menor</option>
                    <option value="Servicios Básicos (Luz/Agua/Net)">Servicios Básicos (Luz/Agua/Net)</option>
                    <option value="Compra Menor de Insumos / Farmacia">Compra Menor de Insumos / Farmacia</option>
                    <option value="Artículos de Limpieza y Aseo">Artículos de Limpieza y Aseo</option>
                    <option value="Alimentación y Viáticos Personal">Alimentación y Viáticos Personal</option>
                    <option value="Honorarios Médicos de Guardia">Honorarios Médicos de Guardia</option>
                    <option value="Devolución a Cliente">Devolución a Cliente</option>
                    <option value="Otros Egresos">Otros Egresos</option>
                  </>
                ) : (
                  <>
                    <option value="Cobro Extraordinario">Cobro Extraordinario</option>
                    <option value="Aporte Adicional de Turno">Aporte Adicional de Turno</option>
                    <option value="Cobro de Deuda Anterior">Cobro de Deuda Anterior</option>
                    <option value="Otros Ingresos">Otros Ingresos</option>
                  </>
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Monto en Bolivianos (Bs.) *</label>
              <input
                type="number"
                step="0.01"
                min="0.1"
                required
                placeholder="0.00"
                value={movementForm.amount}
                onChange={(e) => setMovementForm({ ...movementForm, amount: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg outline-none focus:border-[#0d828a] font-bold text-sm"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">N° Recibo / Factura / Vale</label>
              <input
                placeholder="Ej. REC-0842 / Fac-1123"
                value={movementForm.receipt_number}
                onChange={(e) => setMovementForm({ ...movementForm, receipt_number: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg outline-none focus:border-[#0d828a] font-mono"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Concepto / Detalle Justificativo *</label>
            <textarea
              required
              rows={2}
              placeholder="Ej. Compra de jeringas de emergencia de farmacia vecina por falta de stock..."
              value={movementForm.concept}
              onChange={(e) => setMovementForm({ ...movementForm, concept: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg outline-none focus:border-[#0d828a]"
            />
          </div>

          {/* Adjuntar Foto del Comprobante / Abrir Cámara */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-[#0d828a]" /> Respaldo / Foto del Recibo o Factura:
              </label>
              {movementForm.voucher_image && (
                <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                  ✓ Foto Adjunta
                </span>
              )}
            </div>

            {movementForm.voucher_image ? (
              <div className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                <img
                  src={movementForm.voucher_image}
                  alt="Recibo"
                  className="w-14 h-14 object-cover rounded border border-slate-300 dark:border-slate-600"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800 dark:text-white text-xs truncate">Comprobante guardado</p>
                  <p className="text-[10px] text-slate-400">Listo para registrar</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMovementForm((prev) => ({ ...prev, voucher_image: '' }))}
                  className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                  title="Eliminar foto"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:border-[#0d828a] rounded-lg cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200 transition">
                  <Camera className="w-3.5 h-3.5 text-[#0d828a]" />
                  <span>Abrir Cámara</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        try {
                          const base64 = await compressImage(file, 1200, 0.85);
                          setMovementForm((prev) => ({ ...prev, voucher_image: base64 }));
                          notify('Foto capturada con la cámara');
                        } catch (err: any) {
                          notify('Error al procesar foto: ' + err.message, 'err');
                        }
                      }
                    }}
                  />
                </label>

                <label className="flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:border-[#0d828a] rounded-lg cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200 transition">
                  <Upload className="w-3.5 h-3.5 text-[#0d828a]" />
                  <span>Subir Archivo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        try {
                          const base64 = await compressImage(file, 1200, 0.85);
                          setMovementForm((prev) => ({ ...prev, voucher_image: base64 }));
                          notify('Foto de comprobante cargada');
                        } catch (err: any) {
                          notify('Error al cargar archivo: ' + err.message, 'err');
                        }
                      }
                    }}
                  />
                </label>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => closeModal('cashMovement')}
              className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={`px-4 py-2 text-white font-semibold rounded-lg shadow-sm transition flex items-center gap-1.5 ${
                movementForm.type === 'ingreso' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              <Check className="w-3.5 h-3.5" /> Confirmar {movementForm.type === 'ingreso' ? 'Ingreso' : 'Egreso'}
            </button>
          </div>
        </form>
      </Modal>

      {/* 22. Modal Visor de Comprobante / Recibo Lightbox */}
      <Modal
        isOpen={modalState.viewReceipt}
        onClose={() => closeModal('viewReceipt')}
        title={viewReceiptData?.title || 'Visualizador de Comprobante'}
        subtitle={viewReceiptData?.info || 'Detalle del respaldo gráfico adjuntado'}
      >
        <div className="space-y-4 text-center">
          {viewReceiptData?.image ? (
            <div className="bg-slate-900/10 dark:bg-slate-950 p-2 rounded-xl flex items-center justify-center border border-slate-200 dark:border-slate-800">
              <img
                src={viewReceiptData.image}
                alt="Comprobante"
                className="max-h-[65vh] max-w-full rounded-lg object-contain shadow-md"
              />
            </div>
          ) : (
            <div className="py-12 text-slate-400 text-sm">
              No hay imagen disponible para este comprobante.
            </div>
          )}

          <div className="flex items-center justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => closeModal('viewReceipt')}
              className="px-5 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-semibold rounded-lg text-xs shadow-sm transition"
            >
              Cerrar Visor
            </button>
          </div>
        </div>
      </Modal>

      {/* 23. Modal QR Grande de Cara al Cliente */}
      <Modal
        isOpen={modalState.customerQr}
        onClose={() => closeModal('customerQr')}
        title="Código QR Simple para Pago Bancario"
        subtitle="Muestre este código QR al cliente para que lo escanee desde su celular"
        maxWidth="max-w-md"
      >
        <div className="space-y-4 text-center">
          <div className="p-4 bg-teal-50 dark:bg-slate-800/80 rounded-2xl border border-teal-200 dark:border-teal-800 flex flex-col items-center">
            {/* Monto prominente */}
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Total a Pagar
            </div>
            <div className="text-3xl font-black text-[#0d828a] dark:text-teal-400 mb-3">
              Bs. {posTotal.toFixed(2)}
            </div>

            {/* Código QR Gigante y Nítido */}
            <div className="p-4 bg-white rounded-2xl shadow-md border-2 border-slate-200 dark:border-slate-700">
              {activeQrImage ? (
                <img
                  src={activeQrImage}
                  alt="QR Simple Bolivia"
                  className="w-64 h-64 sm:w-72 sm:h-72 object-contain rounded-lg"
                />
              ) : (
                <div className="w-64 h-64 flex flex-col items-center justify-center text-slate-400">
                  <QrCode className="w-16 h-16 text-[#0d828a] animate-pulse" />
                  <span className="text-xs mt-2">Generando código QR...</span>
                </div>
              )}
            </div>

            {/* Datos bancarios */}
            <div className="mt-3.5 space-y-1 text-xs">
              <div className="font-extrabold text-slate-800 dark:text-white text-sm">
                {qrSettings.bank_name}
              </div>
              <div className="font-semibold text-slate-600 dark:text-slate-300">
                {qrSettings.account_holder}
              </div>
              <div className="text-slate-500 dark:text-slate-400 text-[11px] font-mono">
                NIT / CI: {qrSettings.account_nit}
              </div>
            </div>

            {/* Instrucción clara */}
            <div className="mt-3 p-2 bg-white/80 dark:bg-slate-900/80 rounded-xl border border-teal-100 dark:border-teal-900/50 text-[11px] text-slate-600 dark:text-slate-300 max-w-xs">
              📱 Compatible con <strong>BCP, Banco Unión, BNB, Mercantil Santa Cruz, Banco FIE, Banco Ganadero, Banco Sol</strong> y toda la banca boliviana.
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => closeModal('customerQr')}
              className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 text-xs font-semibold transition"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={() => closeModal('customerQr')}
              className="px-5 py-2 bg-[#0d828a] hover:bg-[#0b6e75] text-white font-bold rounded-lg text-xs shadow-sm transition flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" /> Continuar y Adjuntar Comprobante
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
