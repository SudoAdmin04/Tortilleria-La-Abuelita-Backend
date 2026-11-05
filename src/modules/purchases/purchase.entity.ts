import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { OwnedEntity } from '../../common/owned.entity';
import { decimalTransformer } from '../../common/decimal.transformer';
import { PaymentMethod, PurchaseStatus } from '../../common/enums';
import { Account } from '../accounts/account.entity';
import { Supplier } from '../suppliers/supplier.entity';
import { PurchaseItem } from './purchase-item.entity';

/** Compra de insumos a un proveedor. Genera egreso y entrada de inventario. */
@Entity('purchases')
@Index(['userId', 'date'])
@Index(['userId', 'supplierId'])
export class Purchase extends OwnedEntity {
  @Column({ type: 'uuid' })
  supplierId: string;

  @ManyToOne(() => Supplier, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'supplierId' })
  supplier: Supplier;

  @Column({ type: 'varchar', length: 60, nullable: true })
  invoiceNumber: string | null;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0, transformer: decimalTransformer })
  subtotal: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0, transformer: decimalTransformer })
  tax: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0, transformer: decimalTransformer })
  total: number;

  @Column({ type: 'enum', enum: PurchaseStatus, enumName: 'purchase_status', default: PurchaseStatus.RECEIVED })
  status: PurchaseStatus;

  @Column({ type: 'enum', enum: PaymentMethod, enumName: 'payment_method', nullable: true })
  paymentMethod: PaymentMethod | null;

  @Column({ type: 'uuid' })
  accountId: string;

  @ManyToOne(() => Account, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'accountId' })
  account: Account;

  /** Egreso generado automáticamente por la compra. */
  @Column({ type: 'uuid', nullable: true })
  transactionId: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @OneToMany(() => PurchaseItem, (item) => item.purchase, { cascade: true })
  items: PurchaseItem[];
}
