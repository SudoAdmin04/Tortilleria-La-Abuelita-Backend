import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { OwnedEntity } from '../../common/owned.entity';
import { decimalTransformer } from '../../common/decimal.transformer';
import { PaymentMethod, SaleStatus } from '../../common/enums';
import { Account } from '../accounts/account.entity';
import { SaleItem } from './sale-item.entity';

/** Venta de productos terminados. Genera ingreso y salida de inventario. */
@Entity('sales')
@Index(['userId', 'date'])
export class Sale extends OwnedEntity {
  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  customerName: string | null;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0, transformer: decimalTransformer })
  subtotal: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0, transformer: decimalTransformer })
  discount: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0, transformer: decimalTransformer })
  total: number;

  @Column({ type: 'enum', enum: SaleStatus, enumName: 'sale_status', default: SaleStatus.COMPLETED })
  status: SaleStatus;

  @Column({ type: 'enum', enum: PaymentMethod, enumName: 'payment_method', nullable: true })
  paymentMethod: PaymentMethod | null;

  @Column({ type: 'uuid' })
  accountId: string;

  @ManyToOne(() => Account, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'accountId' })
  account: Account;

  /** Ingreso generado automáticamente por la venta. */
  @Column({ type: 'uuid', nullable: true })
  transactionId: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @OneToMany(() => SaleItem, (item) => item.sale, { cascade: true })
  items: SaleItem[];
}
