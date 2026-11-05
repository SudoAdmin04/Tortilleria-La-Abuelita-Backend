import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { OwnedEntity } from '../../common/owned.entity';
import { decimalTransformer } from '../../common/decimal.transformer';
import { InventoryItemType, InventoryMovementType } from '../../common/enums';
import { Product } from '../products/product.entity';
import { Supply } from '../supplies/supply.entity';

/**
 * Ledger de inventario: cada entrada/salida de insumos o productos queda
 * registrada con el stock antes/después para auditoría.
 */
@Entity('inventory_movements')
@Index(['userId', 'date'])
@Index(['userId', 'itemType', 'type'])
@Index(['supplyId'])
@Index(['productId'])
@Index(['referenceType', 'referenceId'])
export class InventoryMovement extends OwnedEntity {
  @Column({ type: 'enum', enum: InventoryItemType, enumName: 'inventory_item_type' })
  itemType: InventoryItemType;

  @Column({ type: 'uuid', nullable: true })
  supplyId: string | null;

  @ManyToOne(() => Supply, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'supplyId' })
  supply: Supply | null;

  @Column({ type: 'uuid', nullable: true })
  productId: string | null;

  @ManyToOne(() => Product, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'productId' })
  product: Product | null;

  @Column({ type: 'enum', enum: InventoryMovementType, enumName: 'inventory_movement_type' })
  type: InventoryMovementType;

  @Column({ type: 'decimal', precision: 14, scale: 3, transformer: decimalTransformer })
  quantity: number;

  @Column({ type: 'decimal', precision: 14, scale: 4, nullable: true, transformer: decimalTransformer })
  unitCost: number | null;

  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true, transformer: decimalTransformer })
  totalCost: number | null;

  @Column({ type: 'decimal', precision: 14, scale: 3, transformer: decimalTransformer })
  stockBefore: number;

  @Column({ type: 'decimal', precision: 14, scale: 3, transformer: decimalTransformer })
  stockAfter: number;

  @Column({ type: 'varchar', length: 30, nullable: true })
  referenceType: string | null;

  @Column({ type: 'uuid', nullable: true })
  referenceId: string | null;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}
