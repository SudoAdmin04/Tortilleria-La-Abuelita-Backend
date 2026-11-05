import { Column, Entity, Index, OneToMany } from 'typeorm';
import { OwnedEntity } from '../../common/owned.entity';
import { decimalTransformer } from '../../common/decimal.transformer';
import { ProductUnit } from '../../common/enums';
import { ProductSupply } from './product-supply.entity';

/** Producto terminado que se vende (tortilla por kilo, por pieza, tostadas...). */
@Entity('products')
@Index(['userId', 'name'], { unique: true })
export class Product extends OwnedEntity {
  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Column({ type: 'varchar', length: 60, nullable: true })
  sku: string | null;

  @Column({ type: 'enum', enum: ProductUnit, enumName: 'product_unit' })
  unit: ProductUnit;

  @Column({ type: 'decimal', precision: 14, scale: 2, transformer: decimalTransformer })
  price: number;

  /** Costo unitario de producción (se actualiza al producir). */
  @Column({ type: 'decimal', precision: 14, scale: 4, default: 0, transformer: decimalTransformer })
  cost: number;

  @Column({ type: 'decimal', precision: 14, scale: 3, default: 0, transformer: decimalTransformer })
  stock: number;

  @Column({ type: 'decimal', precision: 14, scale: 3, default: 0, transformer: decimalTransformer })
  minStock: number;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @OneToMany(() => ProductSupply, (r) => r.product, { cascade: true })
  recipe: ProductSupply[];
}
