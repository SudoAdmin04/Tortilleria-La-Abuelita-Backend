import { CategoryKind } from '../../common/enums';

interface DefaultCategory {
  name: string;
  kind: CategoryKind;
  icon: string;
  color: string;
  children?: { name: string; icon: string }[];
}

/**
 * Catálogo base para una tortillería. Los nombres raíz `Ventas` y
 * `Compras de insumos` coinciden con `BUSINESS_CATEGORIES`, así que las
 * ventas y compras automáticas reutilizan estas categorías.
 */
export const DEFAULT_CATEGORIES: DefaultCategory[] = [
  {
    name: 'Ventas',
    kind: CategoryKind.INCOME,
    icon: 'point_of_sale',
    color: '#10b981',
    children: [
      { name: 'Ventas al mostrador', icon: 'storefront' },
      { name: 'Ventas a mayoreo', icon: 'local_shipping' },
      { name: 'Otros ingresos', icon: 'add_card' },
    ],
  },
  {
    name: 'Compras de insumos',
    kind: CategoryKind.EXPENSE,
    icon: 'shopping_cart',
    color: '#f97316',
    children: [
      { name: 'Harina y maíz', icon: 'grain' },
      { name: 'Masa y nixtamal', icon: 'bakery_dining' },
      { name: 'Gas y energía', icon: 'local_fire_department' },
      { name: 'Empaques y bolsas', icon: 'inventory_2' },
    ],
  },
  {
    name: 'Operación',
    kind: CategoryKind.EXPENSE,
    icon: 'store',
    color: '#3b82f6',
    children: [
      { name: 'Renta del local', icon: 'home_work' },
      { name: 'Luz', icon: 'bolt' },
      { name: 'Agua', icon: 'water_drop' },
      { name: 'Internet y telefonía', icon: 'wifi' },
      { name: 'Mantenimiento y limpieza', icon: 'cleaning_services' },
    ],
  },
  {
    name: 'Personal',
    kind: CategoryKind.EXPENSE,
    icon: 'groups',
    color: '#8b5cf6',
    children: [
      { name: 'Sueldos', icon: 'payments' },
      { name: 'Prestaciones', icon: 'card_giftcard' },
    ],
  },
  {
    name: 'Impuestos y trámites',
    kind: CategoryKind.EXPENSE,
    icon: 'receipt_long',
    color: '#ef4444',
    children: [
      { name: 'Impuestos', icon: 'account_balance' },
      { name: 'Licencias y permisos', icon: 'verified' },
    ],
  },
  {
    name: 'Ahorro del negocio',
    kind: CategoryKind.SAVINGS,
    icon: 'savings',
    color: '#adc6ff',
    children: [
      { name: 'Fondo de reposición', icon: 'savings' },
      { name: 'Fondo de emergencia', icon: 'shield' },
    ],
  },
  {
    name: 'Deudas',
    kind: CategoryKind.DEBT,
    icon: 'request_quote',
    color: '#f43f5e',
    children: [
      { name: 'Crédito de proveedores', icon: 'handshake' },
      { name: 'Préstamos', icon: 'account_balance' },
    ],
  },
];
