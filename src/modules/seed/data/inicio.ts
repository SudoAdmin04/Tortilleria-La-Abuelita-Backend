import {
  AccountType,
  AdjustmentSource,
  CategoryKind,
  DebtDirection,
  DebtStatus,
  NotificationType,
  PaymentMethod,
  ProductUnit,
  SupplyUnit,
  TransactionStatus,
  TransactionType,
} from '../../../common/enums';
import { round2 } from '../../../common/decimal.transformer';

// ---------------------------------------------------------------------------
// Contratos de la data semilla
// ---------------------------------------------------------------------------

export interface SeedRole {
  name: string;
  description?: string;
  isAdmin?: boolean;
  isActive?: boolean;
}

export interface SeedScreen {
  name: string;
  path?: string;
  icon?: string;
  order?: number;
  module?: string;
  parentRef?: number;
  isActive?: boolean;
}

export interface SeedUser {
  email: string;
  password: string;
  name: string;
  currency?: string;
  timezone?: string;
  rolRef: number;
}

export interface SeedRoleScreen {
  pantallaRef: number;
  canRead: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}

export interface SeedRolePermisos {
  rolRef: number;
  pantallas: SeedRoleScreen[];
}

export interface SeedAccount {
  /** Referencia seed-local (1-based) al arreglo `usuarios`. Dueño de la cuenta. */
  usuarioRef: number;
  name: string;
  type: AccountType;
  institution?: string;
  last4?: string;
  currency?: string;
  initialBalance?: number;
  creditLimit?: number;
  isPrimary?: boolean;
}

export interface SeedCategory {
  /** Dueño del catálogo (sus categorías son privadas por usuario). */
  usuarioRef: number;
  name: string;
  kind: CategoryKind;
  icon?: string;
  color?: string;
  sortOrder?: number;
  /**
   * Referencia seed-local (1-based) al rubro padre dentro de `categorias`.
   * Si se omite, es un rubro (nivel 1); si se define, es partida (nivel 2).
   */
  parentRef?: number;
}

export interface SeedDebt {
  usuarioRef: number;
  name: string;
  counterparty?: string;
  reference?: string;
  direction: DebtDirection;
  principalAmount: number;
  status?: DebtStatus;
  dueDate?: string;
  notes?: string;
}

export interface SeedTransaction {
  usuarioRef: number;
  /** Referencia seed-local (1-based) a `cuentas`. */
  cuentaRef: number;
  /** Solo transferencias: referencia a la cuenta destino en `cuentas`. */
  destinoRef?: number;
  /** Referencia seed-local (1-based) a `categorias`. Obligatoria en income/expense, prohibida en transfer. */
  categoriaRef?: number;
  /** Referencia seed-local (1-based) a `deudas`. */
  deudaRef?: number;
  type: TransactionType;
  amount: number;
  /** YYYY-MM-DD */
  date: string;
  concept: string;
  description?: string;
  paymentMethod?: PaymentMethod;
  status?: TransactionStatus;
  reference?: string;
}

export interface SeedBudget {
  usuarioRef: number;
  /** Referencia seed-local (1-based) a `categorias`. */
  categoriaRef: number;
  year: number;
  month: number;
  amount: number;
}

export interface SeedBudgetAdjustment {
  /** Dueño (debe coincidir con el dueño del presupuesto referenciado). */
  usuarioRef: number;
  /** Referencia seed-local (1-based) a `presupuestos`. */
  presupuestoRef: number;
  previousAmount: number;
  newAmount: number;
  reason?: string;
  source?: AdjustmentSource;
}

export interface SeedCalendarEvent {
  usuarioRef: number;
  /** Referencia seed-local (1-based) a `categorias`. */
  categoriaRef: number;
  /** Referencia seed-local (1-based) a `presupuestos` (vínculo opcional al techo mensual). */
  presupuestoRef?: number;
  title?: string;
  amount: number;
  /** YYYY-MM-DD inclusive */
  startDate: string;
  /** YYYY-MM-DD inclusive. Igual a startDate = 1 día. */
  endDate: string;
  notes?: string;
  color?: string;
  isAllDay?: boolean;
}

export interface SeedSavingGoal {
  usuarioRef: number;
  name: string;
  monthlyContribution: number;
  targetAmount?: number;
  /** Referencia seed-local (1-based) a `cuentas`. */
  cuentaRef?: number;
  /** Referencia seed-local (1-based) a `categorias`. El avance = egresos de esa categoría. */
  categoriaRef?: number;
}

export interface SeedNotification {
  usuarioRef: number;
  title: string;
  body: string;
  type?: NotificationType;
}

// --- Operación de la tortillería (todo pertenece al usuario demo) ---

export interface SeedSupplier {
  name: string;
  contactName?: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
}

export interface SeedSupply {
  name: string;
  sku?: string;
  unit: SupplyUnit;
  minStock?: number;
  initialCost?: number;
  notes?: string;
}

export interface SeedRecipeLine {
  /** Nombre del insumo (clave natural dentro de `insumos`). */
  supply: string;
  /** Cantidad de insumo por una unidad de producto. */
  quantity: number;
}

export interface SeedProduct {
  name: string;
  sku?: string;
  unit: ProductUnit;
  price: number;
  minStock?: number;
  cost?: number;
  description?: string;
  recipe: SeedRecipeLine[];
}

export interface SeedPurchaseItem {
  /** Nombre del insumo (clave natural dentro de `insumos`). */
  supply: string;
  quantity: number;
  unitCost: number;
}

export interface SeedPurchase {
  /** Nombre del proveedor (clave natural dentro de `proveedores`). */
  supplier: string;
  /** Referencia seed-local (1-based) a `cuentas`. */
  cuentaRef: number;
  date: string;
  invoiceNumber: string;
  paymentMethod?: PaymentMethod;
  tax?: number;
  notes?: string;
  items: SeedPurchaseItem[];
}

export interface SeedProduction {
  /** Nombre del producto (clave natural dentro de `productos`). */
  product: string;
  date: string;
  quantity: number;
  notes: string;
}

export interface SeedSale {
  /** Referencia seed-local (1-based) a `cuentas`. */
  cuentaRef: number;
  date: string;
  customerName?: string;
  paymentMethod?: PaymentMethod;
  discount?: number;
  notes: string;
  items: { product: string; quantity: number }[];
}

// ---------------------------------------------------------------------------
// Usuario demo
// ---------------------------------------------------------------------------

/**
 * Dueño de toda la data operativa/financiera de ejemplo (proveedores,
 * insumos, productos, compras, producción y ventas de noviembre y diciembre
 * de 2026).
 */
export const DEMO_USER_REF = 6;
export const DEMO_USER_EMAIL = 'claudiaHueda@tortilleria.com';
export const DEMO_USER_PASSWORD = 'Coquetita8#';
export const DEMO_YEAR = 2026;
/** Meses con operación completa de ejemplo: 11 = noviembre, 12 = diciembre. */
export const DEMO_MONTHS = [11, 12] as const;

// ---------------------------------------------------------------------------
// Roles y pantallas
// ---------------------------------------------------------------------------

export const roles: SeedRole[] = [
  {
    name: 'Super Administrador',
    description: 'Desarrollador del proyecto. Acceso total, incluyendo RBAC.',
    isAdmin: true,
    isActive: true,
  },
  {
    name: 'Administrador General',
    description: 'Administración completa de la tortillería y sus catálogos.',
    isAdmin: true,
    isActive: true,
  },
  {
    name: 'Encargado de Sucursal',
    description: 'Operación diaria: ventas, compras, producción, inventario y reportes.',
    isAdmin: false,
    isActive: true,
  },
  {
    name: 'Cajero / Vendedor',
    description: 'Registro de ventas de mostrador y consulta de sus movimientos.',
    isAdmin: false,
    isActive: true,
  },
  {
    name: 'Producción / Inventario',
    description: 'Producción de lotes, insumos, productos, compras y proveedores.',
    isAdmin: false,
    isActive: true,
  },
];

/**
 * Catálogo de pantallas del sidebar.
 *
 * Convención de agrupación (2 niveles máximo; el menú del frontend solo
 * resuelve hijos directos):
 *   - `parentRef` es la posición 1-based de la pantalla padre **dentro de este
 *     mismo arreglo**, por lo que el padre siempre debe declararse antes.
 *     Es lo que define la jerarquía del sidebar.
 *   - `module` es la sección lógica: todas las pantallas de una misma sección
 *     comparten el mismo valor (`finanzas`, `reportes`, `ordenes`,
 *     `inventario`, `sistema`).
 *   - Las pantallas de área (Finanzas, Reportes, Órdenes, Inventario,
 *     Configuración) conservan un `path` real: son navegables y agrupan a sus
 *     hijas. Si un rol no tiene la pantalla padre, sus hijas se muestran como
 *     entradas de primer nivel (fallback del frontend).
 *   - Dashboard, Transacciones y Deudas son pantallas raíz: no llevan
 *     `parentRef` ni `module` porque no pertenecen a ninguna sección.
 */
export const screens: SeedScreen[] = [
  // --- Finanzas ---------------------------------------------------------
  {
    name: 'Finanzas',
    path: '/finanzas',
    icon: 'i-lucide-chart-pie',
    order: 10,
    module: 'finanzas',
  },
  // Dashboard, Transacciones y Deudas son pantallas raíz del sidebar: no
  // dependen de ninguna sección y no llevan `parentRef`.
  {
    name: 'Dashboard',
    path: '/dashboard',
    icon: 'i-lucide-layout-dashboard',
    order: 20,
  },
  {
    name: 'Transacciones',
    path: '/transacciones',
    icon: 'i-lucide-arrow-left-right',
    order: 30,
  },
  {
    name: 'Presupuestos',
    path: '/presupuestos',
    icon: 'i-lucide-wallet',
    order: 40,
    module: 'finanzas',
    parentRef: 1,
  },
  {
    name: 'Detalle de presupuesto',
    path: '/presupuestos/[id]',
    icon: 'i-lucide-file-text',
    order: 41,
    module: 'finanzas',
    parentRef: 1,
  },
  {
    name: 'Calendario de presupuestos',
    path: '/presupuestos/calendario',
    icon: 'i-lucide-calendar-days',
    order: 42,
    module: 'finanzas',
    parentRef: 1,
  },
  {
    name: 'Cuentas',
    path: '/cuentas',
    icon: 'i-lucide-landmark',
    order: 50,
    module: 'finanzas',
    parentRef: 1,
  },
  {
    name: 'Categorías',
    path: '/categorias',
    icon: 'i-lucide-tags',
    order: 60,
    module: 'finanzas',
    parentRef: 1,
  },
  {
    name: 'Metas de ahorro',
    path: '/metas-ahorro',
    icon: 'i-lucide-piggy-bank',
    order: 70,
    module: 'finanzas',
    parentRef: 1,
  },
  {
    name: 'Deudas',
    path: '/deudas',
    icon: 'i-lucide-hand-coins',
    order: 80,
  },

  // --- Reportes ---------------------------------------------------------
  {
    name: 'Reportes',
    path: '/reportes',
    icon: 'i-lucide-files',
    order: 90,
    module: 'reportes',
  },
  {
    name: 'Analíticas',
    path: '/reportes/analiticas',
    icon: 'i-lucide-chart-no-axes-combined',
    order: 91,
    module: 'reportes',
    parentRef: 11,
  },
  {
    name: 'Reporte de presupuestos',
    path: '/reportes/presupuestos',
    icon: 'i-lucide-wallet',
    order: 92,
    module: 'reportes',
    parentRef: 11,
  },
  {
    name: 'Reportes del negocio',
    path: '/reportes/negocio',
    icon: 'i-lucide-chart-column',
    order: 93,
    module: 'reportes',
    parentRef: 11,
  },
  {
    name: 'Estado de resultados',
    path: '/reportes/resultados',
    icon: 'i-lucide-scale',
    order: 94,
    module: 'reportes',
    parentRef: 11,
  },

  // --- Órdenes ----------------------------------------------------------
  {
    name: 'Órdenes',
    path: '/ordenes',
    icon: 'i-lucide-clipboard-list',
    order: 100,
    module: 'ordenes',
  },
  {
    name: 'Ventas',
    path: '/ventas',
    icon: 'i-lucide-shopping-cart',
    order: 110,
    module: 'ordenes',
    parentRef: 16,
  },
  {
    name: 'Compras',
    path: '/compras',
    icon: 'i-lucide-truck',
    order: 120,
    module: 'ordenes',
    parentRef: 16,
  },

  // --- Inventario -------------------------------------------------------
  {
    name: 'Inventario',
    path: '/inventario',
    icon: 'i-lucide-boxes',
    order: 130,
    module: 'inventario',
  },
  {
    name: 'Productos',
    path: '/productos',
    icon: 'i-lucide-cookie',
    order: 131,
    module: 'inventario',
    parentRef: 19,
  },
  {
    name: 'Insumos',
    path: '/insumos',
    icon: 'i-lucide-wheat',
    order: 132,
    module: 'inventario',
    parentRef: 19,
  },
  {
    name: 'Proveedores',
    path: '/proveedores',
    icon: 'i-lucide-building-2',
    order: 133,
    module: 'inventario',
    parentRef: 19,
  },
  {
    name: 'Producción',
    path: '/produccion',
    icon: 'i-lucide-factory',
    order: 134,
    module: 'inventario',
    parentRef: 19,
  },

  // --- Configuración ----------------------------------------------------
  {
    name: 'Configuración',
    path: '/configuracion',
    icon: 'i-lucide-settings',
    order: 200,
    module: 'sistema',
  },
  {
    name: 'Usuarios',
    path: '/configuracion/usuarios',
    icon: 'i-lucide-users',
    order: 210,
    module: 'sistema',
    parentRef: 24,
  },
  {
    name: 'Roles',
    path: '/configuracion/roles',
    icon: 'i-lucide-user-shield',
    order: 220,
    module: 'sistema',
    parentRef: 24,
  },
  {
    name: 'Pantallas',
    path: '/configuracion/pantallas',
    icon: 'i-lucide-monitor',
    order: 230,
    module: 'sistema',
    parentRef: 24,
  },
  {
    name: 'Permisos',
    path: '/configuracion/permisos',
    icon: 'i-lucide-shield-user',
    order: 240,
    module: 'sistema',
    parentRef: 24,
  },
  {
    name: 'Notificaciones',
    path: '/configuracion/notificaciones',
    icon: 'i-lucide-bell',
    order: 250,
    module: 'sistema',
    parentRef: 24,
  },
];

export const pantallas = screens;

// ---------------------------------------------------------------------------
// Usuarios de configuración + usuario demo
// ---------------------------------------------------------------------------

export const usuarios: SeedUser[] = [
  {
    email: 'superAdmin@god.com',
    password: 'SuperAdmin123#',
    name: 'Super Administrador (Desarrollador)',
    currency: 'MXN',
    timezone: 'America/Monterrey',
    rolRef: 1,
  },
  {
    email: 'admin@tortilleria.local',
    password: 'Admin2026#',
    name: 'Administrador General',
    currency: 'MXN',
    timezone: 'America/Monterrey',
    rolRef: 2,
  },
  {
    email: 'encargado@tortilleria.local',
    password: 'Encargado2026#',
    name: 'Encargado de Sucursal',
    currency: 'MXN',
    timezone: 'America/Monterrey',
    rolRef: 3,
  },
  {
    email: 'cajero@tortilleria.local',
    password: 'Cajero2026#',
    name: 'Cajero de Mostrador',
    currency: 'MXN',
    timezone: 'America/Monterrey',
    rolRef: 4,
  },
  {
    email: 'produccion@tortilleria.local',
    password: 'Produccion2026#',
    name: 'Encargado de Producción e Inventario',
    currency: 'MXN',
    timezone: 'America/Monterrey',
    rolRef: 5,
  },
  {
    // Rol admin para que el usuario de pruebas vea todos los módulos.
    email: DEMO_USER_EMAIL,
    password: DEMO_USER_PASSWORD,
    name: 'Tortillería La Abuelita (Demo)',
    currency: 'MXN',
    timezone: 'America/Monterrey',
    rolRef: 3,
  },
];

const fullAccess = (pantallaRef: number): SeedRoleScreen => ({
  pantallaRef,
  canRead: true,
  canCreate: true,
  canUpdate: true,
  canDelete: true,
});

const readOnly = (pantallaRef: number): SeedRoleScreen => ({
  pantallaRef,
  canRead: true,
  canCreate: false,
  canUpdate: false,
  canDelete: false,
});

const ALL_SCREENS = Array.from({ length: screens.length }, (_, i) => i + 1);

// Pantallas de operación que usa el encargado (no incluye RBAC).
// El arreglo está agrupado por áreas, así que 1..23 cubre Finanzas, Reportes,
// Órdenes e Inventario; Configuración queda fuera (24..29).
const ENCARGADO_SCREENS = Array.from({ length: 23 }, (_, i) => i + 1);

export const permisos: SeedRolePermisos[] = [
  // Los roles admin reciben todas las pantallas de forma implícita; se dejan
  // explícitas para que el catálogo de permisos también quede completo.
  { rolRef: 1, pantallas: ALL_SCREENS.map(fullAccess) },
  { rolRef: 2, pantallas: ALL_SCREENS.map(fullAccess) },
  {
    rolRef: 3,
    pantallas: [
      ...ENCARGADO_SCREENS.map(fullAccess)
    ],
  },
  {
    rolRef: 4,
    pantallas: [
      // El cajero registra ventas y consulta su operación.
      fullAccess(17), // Ventas
      ...[
        1,  // Finanzas (área)
        2,  // Dashboard
        3,  // Transacciones
        7,  // Cuentas
        8,  // Categorías
        10, // Deudas
        16, // Órdenes (área)
        29, // Notificaciones
      ].map(readOnly),
    ],
  },
  {
    rolRef: 5,
    pantallas: [
      // Producción e inventario operan compras, lotes, insumos y proveedores.
      ...[18, 19, 20, 21, 22, 23].map(fullAccess), // Compras, Inventario, Productos, Insumos, Proveedores, Producción
      ...[
        1,  // Finanzas (área)
        2,  // Dashboard
        3,  // Transacciones
        11, // Reportes (área)
        12, // Analíticas
        13, // Reporte de presupuestos
        14, // Reportes del negocio
        15, // Estado de resultados
        16, // Órdenes (área)
      ].map(readOnly),
    ],
  },
];

// ---------------------------------------------------------------------------
// Catálogo financiero del usuario demo
// ---------------------------------------------------------------------------

/** Referencias (1-based) a `categorias`; facilitan leer el resto de la data. */
const CAT = {
  ventas: 1,
  ventasMostrador: 2,
  ventasMayoreo: 3,
  otrosIngresos: 4,
  comprasInsumos: 5,
  harinaMaiz: 6,
  masaNixtamal: 7,
  empaques: 8,
  gasEnergia: 9,
  operacion: 10,
  renta: 11,
  luz: 12,
  agua: 13,
  internet: 14,
  mantenimiento: 15,
  personal: 16,
  sueldos: 17,
  prestaciones: 18,
  impuestosTramites: 19,
  impuestos: 20,
  licencias: 21,
  ahorro: 22,
  fondoReposicion: 23,
  fondoEmergencia: 24,
  deudas: 25,
  creditoProveedores: 26,
  prestamos: 27,
} as const;

// --- Cuentas del usuario demo (refs 1-3) ---
export const cuentas: SeedAccount[] = [
  {
    usuarioRef: DEMO_USER_REF,
    name: 'Caja mostrador',
    type: AccountType.CASH,
    currency: 'MXN',
    initialBalance: 4500,
    isPrimary: true,
  },
  {
    usuarioRef: DEMO_USER_REF,
    name: 'Cuenta bancaria del negocio',
    type: AccountType.CHECKING,
    institution: 'BBVA',
    last4: '4821',
    currency: 'MXN',
    initialBalance: 38000,
  },
  {
    usuarioRef: DEMO_USER_REF,
    name: 'Ahorro del negocio',
    type: AccountType.SAVINGS,
    institution: 'BBVA',
    last4: '7710',
    currency: 'MXN',
    initialBalance: 25000,
  },
];

// --- Catálogo de categorías del usuario demo (rubros + partidas) ---
export const categorias: SeedCategory[] = [
  { usuarioRef: DEMO_USER_REF, name: 'Ventas', kind: CategoryKind.INCOME, icon: 'point_of_sale', color: '#10b981', sortOrder: 0 },
  { usuarioRef: DEMO_USER_REF, name: 'Ventas al mostrador', kind: CategoryKind.INCOME, icon: 'storefront', color: '#10b981', parentRef: CAT.ventas },
  { usuarioRef: DEMO_USER_REF, name: 'Ventas a mayoreo', kind: CategoryKind.INCOME, icon: 'local_shipping', color: '#8b5cf6', parentRef: CAT.ventas },
  { usuarioRef: DEMO_USER_REF, name: 'Otros ingresos', kind: CategoryKind.INCOME, icon: 'add_card', color: '#06b6d4', parentRef: CAT.ventas },

  { usuarioRef: DEMO_USER_REF, name: 'Compras de insumos', kind: CategoryKind.EXPENSE, icon: 'shopping_cart', color: '#f97316', sortOrder: 1 },
  { usuarioRef: DEMO_USER_REF, name: 'Harina y maíz', kind: CategoryKind.EXPENSE, icon: 'grain', color: '#f97316', parentRef: CAT.comprasInsumos },
  { usuarioRef: DEMO_USER_REF, name: 'Masa y nixtamal', kind: CategoryKind.EXPENSE, icon: 'bakery_dining', color: '#f97316', parentRef: CAT.comprasInsumos },
  { usuarioRef: DEMO_USER_REF, name: 'Empaques y bolsas', kind: CategoryKind.EXPENSE, icon: 'inventory_2', color: '#f97316', parentRef: CAT.comprasInsumos },
  { usuarioRef: DEMO_USER_REF, name: 'Gas y energía', kind: CategoryKind.EXPENSE, icon: 'local_fire_department', color: '#f97316', parentRef: CAT.comprasInsumos },

  { usuarioRef: DEMO_USER_REF, name: 'Operación', kind: CategoryKind.EXPENSE, icon: 'store', color: '#3b82f6', sortOrder: 2 },
  { usuarioRef: DEMO_USER_REF, name: 'Renta del local', kind: CategoryKind.EXPENSE, icon: 'home_work', color: '#3b82f6', parentRef: CAT.operacion },
  { usuarioRef: DEMO_USER_REF, name: 'Luz', kind: CategoryKind.EXPENSE, icon: 'bolt', color: '#3b82f6', parentRef: CAT.operacion },
  { usuarioRef: DEMO_USER_REF, name: 'Agua', kind: CategoryKind.EXPENSE, icon: 'water_drop', color: '#3b82f6', parentRef: CAT.operacion },
  { usuarioRef: DEMO_USER_REF, name: 'Internet y telefonía', kind: CategoryKind.EXPENSE, icon: 'wifi', color: '#3b82f6', parentRef: CAT.operacion },
  { usuarioRef: DEMO_USER_REF, name: 'Mantenimiento y limpieza', kind: CategoryKind.EXPENSE, icon: 'cleaning_services', color: '#3b82f6', parentRef: CAT.operacion },

  { usuarioRef: DEMO_USER_REF, name: 'Personal', kind: CategoryKind.EXPENSE, icon: 'groups', color: '#8b5cf6', sortOrder: 3 },
  { usuarioRef: DEMO_USER_REF, name: 'Sueldos', kind: CategoryKind.EXPENSE, icon: 'payments', color: '#8b5cf6', parentRef: CAT.personal },
  { usuarioRef: DEMO_USER_REF, name: 'Prestaciones', kind: CategoryKind.EXPENSE, icon: 'card_giftcard', color: '#8b5cf6', parentRef: CAT.personal },

  { usuarioRef: DEMO_USER_REF, name: 'Impuestos y trámites', kind: CategoryKind.EXPENSE, icon: 'receipt_long', color: '#ef4444', sortOrder: 4 },
  { usuarioRef: DEMO_USER_REF, name: 'Impuestos', kind: CategoryKind.EXPENSE, icon: 'account_balance', color: '#ef4444', parentRef: CAT.impuestosTramites },
  { usuarioRef: DEMO_USER_REF, name: 'Licencias y permisos', kind: CategoryKind.EXPENSE, icon: 'verified', color: '#ef4444', parentRef: CAT.impuestosTramites },

  { usuarioRef: DEMO_USER_REF, name: 'Ahorro del negocio', kind: CategoryKind.SAVINGS, icon: 'savings', color: '#adc6ff', sortOrder: 5 },
  { usuarioRef: DEMO_USER_REF, name: 'Fondo de reposición', kind: CategoryKind.SAVINGS, icon: 'savings', color: '#adc6ff', parentRef: CAT.ahorro },
  { usuarioRef: DEMO_USER_REF, name: 'Fondo de emergencia', kind: CategoryKind.SAVINGS, icon: 'shield', color: '#adc6ff', parentRef: CAT.ahorro },

  { usuarioRef: DEMO_USER_REF, name: 'Deudas', kind: CategoryKind.DEBT, icon: 'request_quote', color: '#f43f5e', sortOrder: 6 },
  { usuarioRef: DEMO_USER_REF, name: 'Crédito de proveedores', kind: CategoryKind.DEBT, icon: 'handshake', color: '#f43f5e', parentRef: CAT.deudas },
  { usuarioRef: DEMO_USER_REF, name: 'Préstamos', kind: CategoryKind.DEBT, icon: 'account_balance', color: '#f43f5e', parentRef: CAT.deudas },
];

// --- Deudas del usuario demo (refs 1-3) ---
export const deudas: SeedDebt[] = [
  {
    usuarioRef: DEMO_USER_REF,
    name: 'Préstamo bancario',
    counterparty: 'Banco del Norte',
    reference: 'CRED-NOV-2026',
    direction: DebtDirection.PAYABLE,
    principalAmount: 60000,
    status: DebtStatus.OPEN,
    dueDate: '2027-06-30',
    notes: 'Mensualidad de $3,500 los días 25. Abonos con categoría Préstamos.',
  },
  {
    usuarioRef: DEMO_USER_REF,
    name: 'Crédito proveedor de masa',
    counterparty: 'Masa y Nixtamal del Valle',
    reference: 'CP-2026-11',
    direction: DebtDirection.PAYABLE,
    principalAmount: 12000,
    status: DebtStatus.OPEN,
    dueDate: '2026-12-15',
    notes: 'Compra de masa a crédito; liquidar antes del cierre de año.',
  },
  {
    usuarioRef: DEMO_USER_REF,
    name: 'Cuenta por cobrar mayoreo',
    counterparty: 'Taquería El Paseo',
    reference: '#C-1042',
    direction: DebtDirection.RECEIVABLE,
    principalAmount: 4500,
    status: DebtStatus.OPEN,
    dueDate: '2026-12-05',
    notes: 'Pedido de mayoreo de la última semana de noviembre.',
  },
  {
    usuarioRef: DEMO_USER_REF,
    name: 'Compra de refrigerador industrial',
    counterparty: 'Refrigeración Industrial MTY',
    reference: 'EQP-2026-12',
    direction: DebtDirection.PAYABLE,
    principalAmount: 18500,
    status: DebtStatus.OPEN,
    dueDate: '2027-06-30',
    notes: 'Equipo nuevo para el área de producción. Abonos mensuales de $1,500.',
  },
];

// --- Movimientos manuales de noviembre y diciembre 2026 (las ventas/compras generan los suyos) ---
export const transacciones: SeedTransaction[] = [
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.renta,
    type: TransactionType.EXPENSE,
    amount: 8500,
    date: '2026-11-01',
    concept: 'Renta del local',
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.luz,
    type: TransactionType.EXPENSE,
    amount: 1450,
    date: '2026-11-03',
    concept: 'Pago de luz',
    paymentMethod: PaymentMethod.DEBIT_CARD,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.agua,
    type: TransactionType.EXPENSE,
    amount: 320,
    date: '2026-11-04',
    concept: 'Pago de agua',
    paymentMethod: PaymentMethod.DEBIT_CARD,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.internet,
    type: TransactionType.EXPENSE,
    amount: 899,
    date: '2026-11-05',
    concept: 'Internet y telefonía',
    paymentMethod: PaymentMethod.DEBIT_CARD,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 1,
    categoriaRef: CAT.mantenimiento,
    type: TransactionType.EXPENSE,
    amount: 650,
    date: '2026-11-07',
    concept: 'Limpieza y mantenimiento del local',
    paymentMethod: PaymentMethod.CASH,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 1,
    categoriaRef: CAT.otrosIngresos,
    type: TransactionType.INCOME,
    amount: 750,
    date: '2026-11-10',
    concept: 'Venta de costales vacíos',
    paymentMethod: PaymentMethod.CASH,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.licencias,
    type: TransactionType.EXPENSE,
    amount: 500,
    date: '2026-11-12',
    concept: 'Refrendo de licencia de funcionamiento',
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.sueldos,
    type: TransactionType.EXPENSE,
    amount: 9500,
    date: '2026-11-15',
    concept: 'Sueldos primera quincena',
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    destinoRef: 3,
    type: TransactionType.TRANSFER,
    amount: 3000,
    date: '2026-11-16',
    concept: 'Traspaso al ahorro del negocio',
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.impuestos,
    type: TransactionType.EXPENSE,
    amount: 4800,
    date: '2026-11-20',
    concept: 'Pago provisional de impuestos',
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.prestamos,
    deudaRef: 1,
    type: TransactionType.EXPENSE,
    amount: 3500,
    date: '2026-11-25',
    concept: 'Abono préstamo bancario (nov)',
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    status: TransactionStatus.RECONCILED,
    reference: 'CRED-NOV-2026',
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.sueldos,
    type: TransactionType.EXPENSE,
    amount: 9500,
    date: '2026-11-30',
    concept: 'Sueldos segunda quincena',
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 1,
    categoriaRef: CAT.otrosIngresos,
    type: TransactionType.INCOME,
    amount: 1200,
    date: '2026-11-30',
    concept: 'Venta de tambos y tarimas',
    paymentMethod: PaymentMethod.CASH,
    status: TransactionStatus.RECONCILED,
  },

  // --- Diciembre 2026 ---
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.renta,
    type: TransactionType.EXPENSE,
    amount: 8500,
    date: '2026-12-01',
    concept: 'Renta del local (diciembre)',
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.luz,
    type: TransactionType.EXPENSE,
    amount: 1500,
    date: '2026-12-03',
    concept: 'Pago de luz de diciembre',
    paymentMethod: PaymentMethod.DEBIT_CARD,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.agua,
    type: TransactionType.EXPENSE,
    amount: 320,
    date: '2026-12-04',
    concept: 'Pago de agua de diciembre',
    paymentMethod: PaymentMethod.DEBIT_CARD,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.internet,
    type: TransactionType.EXPENSE,
    amount: 899,
    date: '2026-12-05',
    concept: 'Internet y telefonía de diciembre',
    paymentMethod: PaymentMethod.DEBIT_CARD,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 1,
    categoriaRef: CAT.mantenimiento,
    type: TransactionType.EXPENSE,
    amount: 650,
    date: '2026-12-07',
    concept: 'Limpieza y mantenimiento del local (diciembre)',
    paymentMethod: PaymentMethod.CASH,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 1,
    categoriaRef: CAT.otrosIngresos,
    type: TransactionType.INCOME,
    amount: 750,
    date: '2026-12-10',
    concept: 'Venta de costales vacíos (diciembre)',
    paymentMethod: PaymentMethod.CASH,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.licencias,
    type: TransactionType.EXPENSE,
    amount: 500,
    date: '2026-12-12',
    concept: 'Refrendo de licencia de funcionamiento (diciembre)',
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.sueldos,
    type: TransactionType.EXPENSE,
    amount: 9500,
    date: '2026-12-15',
    concept: 'Sueldos primera quincena de diciembre',
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    destinoRef: 3,
    type: TransactionType.TRANSFER,
    amount: 3000,
    date: '2026-12-16',
    concept: 'Traspaso al ahorro del negocio (diciembre)',
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 3,
    categoriaRef: CAT.fondoReposicion,
    type: TransactionType.EXPENSE,
    amount: 2000,
    date: '2026-12-16',
    concept: 'Aporte al fondo de reposición (diciembre)',
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 3,
    categoriaRef: CAT.fondoEmergencia,
    type: TransactionType.EXPENSE,
    amount: 1000,
    date: '2026-12-17',
    concept: 'Aporte al fondo de emergencia (diciembre)',
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.prestaciones,
    type: TransactionType.EXPENSE,
    amount: 8000,
    date: '2026-12-18',
    concept: 'Aguinaldo al personal',
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.impuestos,
    type: TransactionType.EXPENSE,
    amount: 5200,
    date: '2026-12-20',
    concept: 'Pago provisional de impuestos (diciembre)',
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.prestamos,
    deudaRef: 1,
    type: TransactionType.EXPENSE,
    amount: 3500,
    date: '2026-12-25',
    concept: 'Abono préstamo bancario (dic)',
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    status: TransactionStatus.RECONCILED,
    reference: 'CRED-2026-12',
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.prestamos,
    deudaRef: 4,
    type: TransactionType.EXPENSE,
    amount: 1500,
    date: '2026-12-28',
    concept: 'Abono refrigerador industrial (dic)',
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    status: TransactionStatus.RECONCILED,
    reference: 'EQP-2026-12',
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 2,
    categoriaRef: CAT.sueldos,
    type: TransactionType.EXPENSE,
    amount: 9500,
    date: '2026-12-30',
    concept: 'Sueldos segunda quincena de diciembre',
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    status: TransactionStatus.RECONCILED,
  },
  {
    usuarioRef: DEMO_USER_REF,
    cuentaRef: 1,
    categoriaRef: CAT.otrosIngresos,
    type: TransactionType.INCOME,
    amount: 1200,
    date: '2026-12-30',
    concept: 'Venta de tambos y tarimas (diciembre)',
    paymentMethod: PaymentMethod.CASH,
    status: TransactionStatus.RECONCILED,
  },
];

// --- Presupuestos mensuales (noviembre y diciembre 2026) ---

/**
 * Techos mensuales base por categoría. Diciembre aplica un factor mayor
 * (temporada navideña) para que el comparativo entre meses y los ajustes de
 * presupuesto tengan sentido.
 *
 * Orden: primero se generan los 25 presupuestos de noviembre (refs 1-25) y
 * después los 25 de diciembre (refs 26-50), por lo que las refs usadas en
 * `ajustesPresupuesto` y `eventosCalendario` son estables.
 */
const PRESUPUESTOS_BASE: Array<{ categoriaRef: number; amount: number }> = [
  { categoriaRef: CAT.ventas, amount: 90000 },
  { categoriaRef: CAT.ventasMostrador, amount: 70000 },
  { categoriaRef: CAT.ventasMayoreo, amount: 15000 },
  { categoriaRef: CAT.otrosIngresos, amount: 5000 },
  { categoriaRef: CAT.comprasInsumos, amount: 40000 },
  { categoriaRef: CAT.harinaMaiz, amount: 2500 },
  { categoriaRef: CAT.masaNixtamal, amount: 33000 },
  { categoriaRef: CAT.empaques, amount: 2200 },
  { categoriaRef: CAT.gasEnergia, amount: 1200 },
  { categoriaRef: CAT.operacion, amount: 18000 },
  { categoriaRef: CAT.renta, amount: 8500 },
  { categoriaRef: CAT.luz, amount: 1600 },
  { categoriaRef: CAT.agua, amount: 400 },
  { categoriaRef: CAT.internet, amount: 900 },
  { categoriaRef: CAT.mantenimiento, amount: 800 },
  { categoriaRef: CAT.personal, amount: 19000 },
  { categoriaRef: CAT.sueldos, amount: 19000 },
  { categoriaRef: CAT.impuestosTramites, amount: 5000 },
  { categoriaRef: CAT.impuestos, amount: 4800 },
  { categoriaRef: CAT.licencias, amount: 500 },
  { categoriaRef: CAT.ahorro, amount: 3000 },
  { categoriaRef: CAT.fondoReposicion, amount: 2000 },
  { categoriaRef: CAT.fondoEmergencia, amount: 1000 },
  { categoriaRef: CAT.deudas, amount: 3500 },
  { categoriaRef: CAT.prestamos, amount: 3500 },
];

const buildPresupuestos = (year: number, month: number, factor: number): SeedBudget[] =>
  PRESUPUESTOS_BASE.map((p) => ({
    usuarioRef: DEMO_USER_REF,
    categoriaRef: p.categoriaRef,
    year,
    month,
    amount: round2(p.amount * factor),
  }));

export const presupuestos: SeedBudget[] = DEMO_MONTHS.flatMap((month, i) =>
  buildPresupuestos(DEMO_YEAR, month, i === 0 ? 1 : 1.08),
);

// --- Historial de ajustes (refs 1-based a `presupuestos`) ---
export const ajustesPresupuesto: SeedBudgetAdjustment[] = [
  {
    usuarioRef: DEMO_USER_REF,
    presupuestoRef: 7,
    previousAmount: 30000,
    newAmount: 33000,
    reason: 'Ajuste por incremento en el precio de la masa',
    source: AdjustmentSource.MANUAL,
  },
  {
    usuarioRef: DEMO_USER_REF,
    presupuestoRef: 17,
    previousAmount: 18000,
    newAmount: 19000,
    reason: 'Ajuste de nómina de noviembre',
    source: AdjustmentSource.MANUAL,
  },
  {
    usuarioRef: DEMO_USER_REF,
    // Diciembre: ref 32 = masa y nixtamal (33,000 -> 35,640).
    presupuestoRef: 32,
    previousAmount: 33000,
    newAmount: 35640,
    reason: 'Ajuste de diciembre por incremento en la masa',
    source: AdjustmentSource.MANUAL,
  },
  {
    usuarioRef: DEMO_USER_REF,
    // Diciembre: ref 42 = sueldos (19,000 -> 20,520 con factor de temporada).
    presupuestoRef: 42,
    previousAmount: 19000,
    newAmount: 20520,
    reason: 'Ajuste de diciembre por aguinaldo y bono de temporada',
    source: AdjustmentSource.MANUAL,
  },
];

// --- Calendario de presupuestos de noviembre y diciembre 2026 ---
export const eventosCalendario: SeedCalendarEvent[] = [
  {
    usuarioRef: DEMO_USER_REF,
    categoriaRef: CAT.renta,
    presupuestoRef: 11,
    title: 'Renta del local',
    amount: 8500,
    startDate: '2026-11-01',
    endDate: '2026-11-01',
    notes: 'Pago puntual el día 1',
    isAllDay: true,
  },
  {
    usuarioRef: DEMO_USER_REF,
    categoriaRef: CAT.luz,
    presupuestoRef: 12,
    title: 'Pago de luz',
    amount: 1450,
    startDate: '2026-11-03',
    endDate: '2026-11-03',
    notes: 'Domiciliado a tarjeta',
    isAllDay: true,
  },
  {
    usuarioRef: DEMO_USER_REF,
    categoriaRef: CAT.sueldos,
    presupuestoRef: 17,
    title: 'Sueldos primera quincena',
    amount: 9500,
    startDate: '2026-11-15',
    endDate: '2026-11-15',
    notes: 'Transferencia a nómina',
    isAllDay: true,
  },
  {
    usuarioRef: DEMO_USER_REF,
    categoriaRef: CAT.ahorro,
    presupuestoRef: 21,
    title: 'Traspaso al ahorro',
    amount: 3000,
    startDate: '2026-11-16',
    endDate: '2026-11-16',
    notes: 'Fondo de reposición del negocio',
    isAllDay: true,
  },
  {
    usuarioRef: DEMO_USER_REF,
    categoriaRef: CAT.impuestos,
    presupuestoRef: 19,
    title: 'Pago provisional de impuestos',
    amount: 4800,
    startDate: '2026-11-20',
    endDate: '2026-11-20',
    notes: 'Declaración mensual',
    isAllDay: true,
  },
  {
    usuarioRef: DEMO_USER_REF,
    categoriaRef: CAT.prestamos,
    presupuestoRef: 25,
    title: 'Abono préstamo bancario',
    amount: 3500,
    startDate: '2026-11-25',
    endDate: '2026-11-25',
    notes: 'Mensualidad CRED-NOV-2026',
    isAllDay: true,
  },
  {
    usuarioRef: DEMO_USER_REF,
    categoriaRef: CAT.sueldos,
    presupuestoRef: 17,
    title: 'Sueldos segunda quincena',
    amount: 9500,
    startDate: '2026-11-30',
    endDate: '2026-11-30',
    notes: 'Cierre de nómina del mes',
    isAllDay: true,
  },

  // --- Diciembre 2026 ---
  {
    usuarioRef: DEMO_USER_REF,
    categoriaRef: CAT.renta,
    presupuestoRef: 36,
    title: 'Renta del local (diciembre)',
    amount: 8500,
    startDate: '2026-12-01',
    endDate: '2026-12-01',
    notes: 'Pago puntual el día 1',
    isAllDay: true,
  },
  {
    usuarioRef: DEMO_USER_REF,
    categoriaRef: CAT.luz,
    presupuestoRef: 37,
    title: 'Pago de luz (diciembre)',
    amount: 1500,
    startDate: '2026-12-03',
    endDate: '2026-12-03',
    notes: 'Domiciliado a tarjeta',
    isAllDay: true,
  },
  {
    usuarioRef: DEMO_USER_REF,
    categoriaRef: CAT.sueldos,
    presupuestoRef: 42,
    title: 'Sueldos primera quincena de diciembre',
    amount: 9500,
    startDate: '2026-12-15',
    endDate: '2026-12-15',
    notes: 'Transferencia a nómina',
    isAllDay: true,
  },
  {
    usuarioRef: DEMO_USER_REF,
    categoriaRef: CAT.ahorro,
    presupuestoRef: 46,
    title: 'Traspaso al ahorro (diciembre)',
    amount: 3000,
    startDate: '2026-12-16',
    endDate: '2026-12-16',
    notes: 'Fondo de reposición del negocio',
    isAllDay: true,
  },
  {
    usuarioRef: DEMO_USER_REF,
    categoriaRef: CAT.impuestos,
    presupuestoRef: 44,
    title: 'Pago provisional de impuestos (diciembre)',
    amount: 5200,
    startDate: '2026-12-20',
    endDate: '2026-12-20',
    notes: 'Declaración mensual',
    isAllDay: true,
  },
  {
    usuarioRef: DEMO_USER_REF,
    categoriaRef: CAT.prestamos,
    presupuestoRef: 50,
    title: 'Abono préstamo bancario (diciembre)',
    amount: 3500,
    startDate: '2026-12-25',
    endDate: '2026-12-25',
    notes: 'Mensualidad de diciembre',
    isAllDay: true,
  },
  {
    usuarioRef: DEMO_USER_REF,
    categoriaRef: CAT.sueldos,
    presupuestoRef: 42,
    title: 'Sueldos segunda quincena de diciembre',
    amount: 9500,
    startDate: '2026-12-30',
    endDate: '2026-12-30',
    notes: 'Cierre de nómina del año',
    isAllDay: true,
  },
];

// --- Metas de ahorro ---
export const metasAhorro: SeedSavingGoal[] = [
  {
    usuarioRef: DEMO_USER_REF,
    name: 'Fondo de reposición',
    monthlyContribution: 2000,
    targetAmount: 50000,
    cuentaRef: 3,
    categoriaRef: CAT.fondoReposicion,
  },
  {
    usuarioRef: DEMO_USER_REF,
    name: 'Fondo de emergencia',
    monthlyContribution: 1000,
    targetAmount: 30000,
    cuentaRef: 3,
    categoriaRef: CAT.fondoEmergencia,
  },
];

// --- Notificaciones del usuario demo ---
export const notificaciones: SeedNotification[] = [
  {
    usuarioRef: DEMO_USER_REF,
    title: 'Bienvenido a Tortillería La Abuelita',
    body: 'Tu cuenta demo ya tiene datos de noviembre y diciembre de 2026: ventas, compras, producción e inventario.',
    type: NotificationType.SUCCESS,
  },
  {
    usuarioRef: DEMO_USER_REF,
    title: 'Inventario bajo',
    body: 'La masa de maíz y las bolsas están cerca del mínimo. Revisa el módulo de inventario.',
    type: NotificationType.WARNING,
  },
  {
    usuarioRef: DEMO_USER_REF,
    title: 'Corte de caja pendiente',
    body: 'Recuerda conciliar la caja del mostrador antes de cerrar el día.',
    type: NotificationType.INFO,
  },
  {
    usuarioRef: DEMO_USER_REF,
    title: 'Pago a proveedor próximo',
    body: 'El crédito con Masa y Nixtamal del Valle vence el 15 de diciembre de 2026.',
    type: NotificationType.WARNING,
  },
  {
    usuarioRef: DEMO_USER_REF,
    title: 'Diciembre 2026 cargado',
    body: 'Ya están disponibles las ventas, compras, producción, presupuestos y movimientos de diciembre de 2026.',
    type: NotificationType.SUCCESS,
  },
  {
    usuarioRef: DEMO_USER_REF,
    title: 'Aguinaldo registrado',
    body: 'Se registró el pago de aguinaldo al personal por $8,000. Revisa el detalle en Transacciones.',
    type: NotificationType.INFO,
  },
  {
    usuarioRef: DEMO_USER_REF,
    title: 'Cierre de año',
    body: 'El 30 de diciembre corresponde la segunda quincena y el cierre de presupuestos de diciembre.',
    type: NotificationType.INFO,
  },
];

// ---------------------------------------------------------------------------
// Catálogos operativos de la tortillería
// ---------------------------------------------------------------------------

export const proveedores: SeedSupplier[] = [
  {
    name: 'Masa y Nixtamal del Valle',
    contactName: 'Laura Méndez',
    phone: '8181234567',
    email: 'ventas@masadelnorte.mx',
    address: 'Av. Central 123, Monterrey, N.L.',
    notes: 'Proveedor principal de masa fresca. Entrega diaria antes de las 6:00 a.m.',
  },
  {
    name: 'Harinas del Norte',
    contactName: 'Ricardo Salas',
    phone: '8187654321',
    email: 'pedidos@harinasdelnorte.mx',
    address: 'Carr. Miguel Alemán 450, Apodaca, N.L.',
    notes: 'Harina de trigo, manteca, aceite y sal.',
  },
  {
    name: 'Insumos y Empaques Regiomontanos',
    contactName: 'Diana Torres',
    phone: '8112345678',
    email: 'contacto@empaquesregio.mx',
    address: 'Calle Colima 88, Guadalupe, N.L.',
    notes: 'Bolsas, papel encerado y agua purificada.',
  },
  {
    name: 'Gas Express del Norte',
    contactName: 'Jorge Ramírez',
    phone: '8198765432',
    email: 'servicio@gasexpressnorte.mx',
    address: 'Av. Constitución 1500, Monterrey, N.L.',
    notes: 'Suministro de gas LP para la producción.',
  },
];

export const insumos: SeedSupply[] = [
  { name: 'Masa de maíz', sku: 'MASA-MAIZ', unit: SupplyUnit.KG, minStock: 80, initialCost: 12, notes: 'Masa fresca para tortilla y tamales.' },
  { name: 'Harina de trigo', sku: 'HAR-TRIGO', unit: SupplyUnit.KG, minStock: 20, initialCost: 20, notes: 'Para tortilla de harina.' },
  { name: 'Manteca vegetal', sku: 'MAN-VEG', unit: SupplyUnit.KG, minStock: 8, initialCost: 38, notes: 'Para tortilla de harina y masa de tamales.' },
  { name: 'Aceite vegetal', sku: 'ACE-VEG', unit: SupplyUnit.L, minStock: 10, initialCost: 32, notes: 'Para tostadas y totopos.' },
  { name: 'Sal', sku: 'SAL', unit: SupplyUnit.KG, minStock: 5, initialCost: 12, notes: 'Sal de mesa.' },
  { name: 'Agua purificada', sku: 'AGUA', unit: SupplyUnit.L, minStock: 100, initialCost: 2.5, notes: 'Para la masa de tortilla de harina.' },
  { name: 'Bolsas de plástico', sku: 'BOL-PLAST', unit: SupplyUnit.PACK, minStock: 15, initialCost: 35, notes: 'Paquete de 100 bolsas para mostrador.' },
  { name: 'Papel encerado', sku: 'PAP-ENC', unit: SupplyUnit.PACK, minStock: 5, initialCost: 28, notes: 'Para envolver tostadas.' },
  { name: 'Gas LP', sku: 'GAS-LP', unit: SupplyUnit.KG, minStock: 20, initialCost: 22, notes: 'Combustible para la máquina tortilladora.' },
];

export const productos: SeedProduct[] = [
  {
    name: 'Tortilla de maíz por kilo',
    sku: 'TOR-KG',
    unit: ProductUnit.KG,
    price: 24,
    minStock: 20,
    description: 'Tortilla de maíz recién hecha, venta por kilo.',
    recipe: [
      { supply: 'Masa de maíz', quantity: 1.05 },
      { supply: 'Sal', quantity: 0.005 },
      { supply: 'Bolsas de plástico', quantity: 0.02 },
    ],
  },
  {
    name: 'Tortilla de maíz por docena',
    sku: 'TOR-DOC',
    unit: ProductUnit.DOZEN,
    price: 18,
    minStock: 15,
    description: 'Paquete de una docena de tortillas de maíz.',
    recipe: [
      { supply: 'Masa de maíz', quantity: 0.63 },
      { supply: 'Sal', quantity: 0.003 },
      { supply: 'Bolsas de plástico', quantity: 0.01 },
    ],
  },
  {
    name: 'Tostadas de maíz (paquete 20 pzas)',
    sku: 'TOS-20',
    unit: ProductUnit.PACK,
    price: 32,
    minStock: 10,
    description: 'Tostadas de maíz crujientes, paquete de 20 piezas.',
    recipe: [
      { supply: 'Masa de maíz', quantity: 0.35 },
      { supply: 'Aceite vegetal', quantity: 0.08 },
      { supply: 'Sal', quantity: 0.002 },
      { supply: 'Bolsas de plástico', quantity: 0.01 },
      { supply: 'Papel encerado', quantity: 0.005 },
    ],
  },
  {
    name: 'Totopos (bolsa 200 g)',
    sku: 'TOT-200',
    unit: ProductUnit.PACK,
    price: 28,
    minStock: 8,
    description: 'Totopos de maíz, bolsa de 200 gramos.',
    recipe: [
      { supply: 'Masa de maíz', quantity: 0.22 },
      { supply: 'Aceite vegetal', quantity: 0.06 },
      { supply: 'Sal', quantity: 0.002 },
      { supply: 'Bolsas de plástico', quantity: 0.01 },
    ],
  },
  {
    name: 'Tortilla de harina (paquete 10 pzas)',
    sku: 'TOR-HAR',
    unit: ProductUnit.PACK,
    price: 35,
    minStock: 6,
    description: 'Tortillas de harina de trigo, paquete de 10 piezas.',
    recipe: [
      { supply: 'Harina de trigo', quantity: 0.5 },
      { supply: 'Manteca vegetal', quantity: 0.08 },
      { supply: 'Agua purificada', quantity: 0.25 },
      { supply: 'Sal', quantity: 0.005 },
      { supply: 'Bolsas de plástico', quantity: 0.01 },
    ],
  },
  {
    name: 'Masa preparada para tamales (kg)',
    sku: 'MASA-TAM',
    unit: ProductUnit.KG,
    price: 26,
    minStock: 5,
    description: 'Masa sazonada lista para tamales.',
    recipe: [
      { supply: 'Masa de maíz', quantity: 1 },
      { supply: 'Manteca vegetal', quantity: 0.05 },
      { supply: 'Sal', quantity: 0.005 },
    ],
  },
];

// ---------------------------------------------------------------------------
// Operación de la tortillería: noviembre y diciembre de 2026
// ---------------------------------------------------------------------------

interface PeriodoOperacion {
  year: number;
  /** Mes 1-based. */
  month: number;
  /** Días del mes con operación (se excluyen los días de cierre). */
  dias: number[];
  /** Día del mes en que inicia cada semana de producción. */
  semanas: number[];
  /** Días de reposición semanal de insumos (previos al lote de la semana). */
  reposiciones: number[];
  /** Multiplicador de demanda por temporada. */
  demanda: number;
  /** Prefijo de folios de compra. */
  folio: string;
}

const rangoDias = (desde: number, hasta: number) =>
  Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);

export const PERIODOS_OPERACION: PeriodoOperacion[] = [
  {
    year: DEMO_YEAR,
    month: 11,
    // Noviembre 2026: el día 1 es domingo; se opera del 2 al 30.
    dias: rangoDias(2, 30),
    semanas: [2, 9, 16, 23, 30],
    reposiciones: [8, 15, 22],
    demanda: 1,
    folio: 'NOV26',
  },
  {
    year: DEMO_YEAR,
    month: 12,
    // Diciembre 2026: operación todo el mes salvo el 25 (Navidad).
    dias: rangoDias(1, 31).filter((dia) => dia !== 25),
    semanas: [1, 7, 14, 21, 28],
    reposiciones: [6, 13, 20, 27],
    // Temporada navideña: la demanda sube ~15%.
    demanda: 1.15,
    folio: 'DIC26',
  },
];

/** Factor de demanda por día de la semana (0 = domingo). */
const FACTOR_DIA = [0.7, 0.95, 1.0, 1.02, 1.05, 1.15, 1.3];

const DEMANDA_BASE: Array<{ product: string; base: number }> = [
  { product: 'Tortilla de maíz por kilo', base: 58 },
  { product: 'Tortilla de maíz por docena', base: 26 },
  { product: 'Tostadas de maíz (paquete 20 pzas)', base: 12 },
  { product: 'Totopos (bolsa 200 g)', base: 9 },
  { product: 'Tortilla de harina (paquete 10 pzas)', base: 7 },
  { product: 'Masa preparada para tamales (kg)', base: 4 },
];

const round3 = (value: number) => Math.round(value * 1000) / 1000;

const fecha = (p: PeriodoOperacion, dia: number) =>
  `${p.year}-${String(p.month).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

const diaSemana = (p: PeriodoOperacion, dia: number) =>
  new Date(Date.UTC(p.year, p.month - 1, dia)).getUTCDay();

const demandaDelDia = (p: PeriodoOperacion, dia: number) =>
  DEMANDA_BASE.map(({ product, base }) => ({
    product,
    quantity: round3(base * p.demanda * FACTOR_DIA[diaSemana(p, dia)]),
  }));

// --- Ventas: un corte diario con todos los productos ---
export const ventas: SeedSale[] = PERIODOS_OPERACION.flatMap((p) =>
  p.dias.map((dia) => {
    const esViernes = diaSemana(p, dia) === 5;
    const esDomingo = diaSemana(p, dia) === 0;
    const esNochebuena = p.month === 12 && dia === 24;

    return {
      cuentaRef: esViernes ? 2 : 1,
      date: fecha(p, dia),
      customerName: esViernes ? 'Taquería El Paseo' : 'Mostrador',
      paymentMethod: esViernes ? PaymentMethod.BANK_TRANSFER : PaymentMethod.CASH,
      discount: esViernes ? 60 : 0,
      notes: esViernes
        ? 'Pedido de mayoreo'
        : esNochebuena
          ? 'Corte de Nochebuena'
          : esDomingo
            ? 'Corte de caja dominical'
            : 'Corte de caja del día',
      items: demandaDelDia(p, dia),
    };
  }),
);

// --- Producción: lote semanal que cubre la demanda de la semana + 5% ---
export const producciones: SeedProduction[] = PERIODOS_OPERACION.flatMap((p) =>
  p.semanas.flatMap((inicio) => {
    const dias = p.dias.filter((dia) => dia >= inicio && dia < inicio + 7);

    return DEMANDA_BASE.map(({ product }) => {
      const demanda = dias.reduce((sum, dia) => {
        const item = demandaDelDia(p, dia).find((i) => i.product === product);
        return sum + (item?.quantity ?? 0);
      }, 0);

      return {
        product,
        date: fecha(p, inicio),
        quantity: round3(demanda * 1.05),
        notes: `Lote semanal ${fecha(p, inicio)}`,
      };
    });
  }),
);

// --- Compras: carga inicial + reposición semanal por proveedor ---
const compraSemanal = (date: string, folio: string, factor: number): SeedPurchase[] => [
  {
    supplier: 'Masa y Nixtamal del Valle',
    cuentaRef: 2,
    date,
    invoiceNumber: `${folio}-A`,
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    notes: 'Reposición semanal de masa',
    items: [{ supply: 'Masa de maíz', quantity: round3(700 * factor), unitCost: 12 }],
  },
  {
    supplier: 'Harinas del Norte',
    cuentaRef: 2,
    date,
    invoiceNumber: `${folio}-B`,
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    notes: 'Reposición semanal de insumos secos',
    items: [
      { supply: 'Harina de trigo', quantity: round3(25 * factor), unitCost: 20 },
      { supply: 'Manteca vegetal', quantity: round3(7 * factor), unitCost: 38 },
      { supply: 'Aceite vegetal', quantity: round3(14 * factor), unitCost: 32 },
      { supply: 'Sal', quantity: round3(4 * factor), unitCost: 12 },
    ],
  },
  {
    supplier: 'Insumos y Empaques Regiomontanos',
    cuentaRef: 1,
    date,
    invoiceNumber: `${folio}-C`,
    paymentMethod: PaymentMethod.CASH,
    notes: 'Reposición semanal de bolsas',
    items: [{ supply: 'Bolsas de plástico', quantity: round3(15 * factor), unitCost: 35 }],
  },
];

const compraInicial = (date: string, folio: string, factor: number): SeedPurchase[] => {
  const f = (n: number) => round3(n * factor);

  return [
    {
      supplier: 'Masa y Nixtamal del Valle',
      cuentaRef: 2,
      date,
      invoiceNumber: `${folio}-001`,
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      notes: 'Carga inicial de masa del mes',
      items: [{ supply: 'Masa de maíz', quantity: f(700), unitCost: 12 }],
    },
    {
      supplier: 'Harinas del Norte',
      cuentaRef: 2,
      date,
      invoiceNumber: `${folio}-002`,
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      notes: 'Carga inicial de insumos secos',
      items: [
        { supply: 'Harina de trigo', quantity: f(60), unitCost: 20 },
        { supply: 'Manteca vegetal', quantity: f(12), unitCost: 38 },
        { supply: 'Aceite vegetal', quantity: f(20), unitCost: 32 },
        { supply: 'Sal', quantity: f(10), unitCost: 12 },
      ],
    },
    {
      supplier: 'Insumos y Empaques Regiomontanos',
      cuentaRef: 1,
      date,
      invoiceNumber: `${folio}-003`,
      paymentMethod: PaymentMethod.CASH,
      notes: 'Carga inicial de empaques y agua',
      items: [
        { supply: 'Bolsas de plástico', quantity: f(20), unitCost: 35 },
        { supply: 'Papel encerado', quantity: f(10), unitCost: 28 },
        { supply: 'Agua purificada', quantity: f(200), unitCost: 2.5 },
      ],
    },
    {
      supplier: 'Gas Express del Norte',
      cuentaRef: 1,
      date,
      invoiceNumber: `${folio}-004`,
      paymentMethod: PaymentMethod.CASH,
      notes: 'Carga de gas del mes',
      items: [{ supply: 'Gas LP', quantity: f(60), unitCost: 22 }],
    },
  ];
};

export const compras: SeedPurchase[] = PERIODOS_OPERACION.flatMap((p) => {
  const inicial = compraInicial(fecha(p, 1), p.folio, p.demanda);
  const semanales = p.reposiciones.flatMap((dia, i) =>
    compraSemanal(
      fecha(p, dia),
      `${p.folio}-${String(5 + i * 3).padStart(3, '0')}`,
      p.demanda,
    ),
  );

  return [...inicial, ...semanales];
});
