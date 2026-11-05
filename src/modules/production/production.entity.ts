import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { OwnedEntity } from '../../common/owned.entity';
import { decimalTransformer } from '../../common/decimal.transformer';
import { ProductionStatus } from '../../common/enums';
import { Product } from '../products/product.entity';

/**
 * Lote de producción: consume insumos según la receta y da entrada al
 * producto terminado. No genera movimiento financiero (solo transforma valor).
 */
@Entity('productions')
@Index(['userId', 'date'])
@Index(['userId', 'productId'])
export class Production extends OwnedEntity {
  @Column({ type: 'uuid' })
  productId: string;

  @ManyToOne(() => Product, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'productId' })
  product: Product;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'decimal', precision: 14, scale: 3, transformer: decimalTransformer })
  quantity: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0, transformer: decimalTransformer })
  totalCost: number;

  @Column({ type: 'decimal', precision: 14, scale: 4, default: 0, transformer: decimalTransformer })
  unitCost: number;

  @Column({
    type: 'enum',
    enum: ProductionStatus,
    enumName: 'production_status',
    default: ProductionStatus.COMPLETED,
  })
  status: ProductionStatus;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}
