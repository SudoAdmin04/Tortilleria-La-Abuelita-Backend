import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { OwnedEntity } from '../../common/owned.entity';
import { decimalTransformer } from '../../common/decimal.transformer';
import { Supply } from '../supplies/supply.entity';
import { Product } from './product.entity';

/** Receta: cantidad de insumo necesaria para producir una unidad del producto. */
@Entity('product_supplies')
@Index(['productId', 'supplyId'], { unique: true })
export class ProductSupply extends OwnedEntity {
  @Column({ type: 'uuid' })
  productId: string;

  @ManyToOne(() => Product, (p) => p.recipe, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'productId' })
  product: Product;

  @Column({ type: 'uuid' })
  supplyId: string;

  @ManyToOne(() => Supply, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'supplyId' })
  supply: Supply;

  /** Insumo consumido por cada unidad de producto. */
  @Column({ type: 'decimal', precision: 14, scale: 3, transformer: decimalTransformer })
  quantity: number;
}
