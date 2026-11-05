export enum AccountType {
  CHECKING = 'checking',
  SAVINGS = 'savings',
  CASH = 'cash',
  CREDIT_CARD = 'credit_card',
}

export enum CategoryKind {
  INCOME = 'income',
  EXPENSE = 'expense',
  SAVINGS = 'savings',
  DEBT = 'debt',
}

export enum TransactionType {
  INCOME = 'income',
  EXPENSE = 'expense',
  TRANSFER = 'transfer',
}

export enum TransactionStatus {
  PENDING = 'pending',
  RECONCILED = 'reconciled',
}

export enum PaymentMethod {
  BANK_TRANSFER = 'bank_transfer',
  DEBIT_CARD = 'debit_card',
  CREDIT_CARD = 'credit_card',
  CASH = 'cash',
}

export enum DebtDirection {
  PAYABLE = 'payable',
  RECEIVABLE = 'receivable',
}

export enum DebtStatus {
  OPEN = 'open',
  PAID = 'paid',
}

export enum AdjustmentSource {
  MANUAL = 'manual',
  SYSTEM = 'system',
}

export enum NotificationType {
  INFO = 'info',
  WARNING = 'warning',
  SUCCESS = 'success',
  ERROR = 'error',
}

export enum SavingsGoalEntryKind {
  DEPOSIT = 'deposit',
  WITHDRAWAL = 'withdrawal',
}

/** Unidades de compra/almacenamiento de insumos. */
export enum SupplyUnit {
  KG = 'kg',
  G = 'g',
  L = 'l',
  ML = 'ml',
  PIECE = 'piece',
  PACK = 'pack',
  BOX = 'box',
}

/** Unidades de venta de productos terminados. */
export enum ProductUnit {
  KG = 'kg',
  PIECE = 'piece',
  DOZEN = 'dozen',
  PACK = 'pack',
  BOX = 'box',
}

export enum InventoryItemType {
  SUPPLY = 'supply',
  PRODUCT = 'product',
}

/**
 * Tipos de movimiento de inventario. `quantity` siempre es positiva;
 * el tipo determina si suma o resta al stock.
 */
export enum InventoryMovementType {
  INITIAL = 'initial',
  PURCHASE = 'purchase',
  SALE = 'sale',
  PRODUCTION_INPUT = 'production_input',
  PRODUCTION_OUTPUT = 'production_output',
  ADJUSTMENT_IN = 'adjustment_in',
  ADJUSTMENT_OUT = 'adjustment_out',
  WASTE = 'waste',
  RETURN_IN = 'return_in',
  RETURN_OUT = 'return_out',
}

export enum PurchaseStatus {
  RECEIVED = 'received',
  CANCELLED = 'cancelled',
}

export enum SaleStatus {
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum ProductionStatus {
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}
