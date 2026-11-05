import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { OwnedEntity } from '../../common/owned.entity';
import { decimalTransformer } from '../../common/decimal.transformer';
import { Supply } from '../supplies/supply.entity';
import { Purchase } from './purchase.entity';

/** Renglón de una compra: insumo, cantidad, costo unitario y total. */
@Entity('purchase_items')
@Index(['purchaseId'])
@Index(['supplyId'])
export class PurchaseItem extends OwnedEntity {
  @Column({ type: 'uuid' })
  purchaseId: string;

  @ManyToOne(() => Purchase, (p) => p.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'purchaseId' })
  purchase: Purchase;

  @Column({ type: 'uuid' })
  supplyId: string;

  @ManyToOne(() => Supply, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'supplyId' })
  supply: Supply;

  @Column({ type: 'decimal', precision: 14, scale: 3, transformer: decimalTransformer })
  quantity: number;

  @Column({ type: 'decimal', precision: 14, scale: 4, transformer: decimalTransformer })
  unitCost: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, transformer: decimalTransformer })
  lineTotal: number;
}
