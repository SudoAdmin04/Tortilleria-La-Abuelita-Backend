import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { OwnedEntity } from '../../common/owned.entity';
import { decimalTransformer } from '../../common/decimal.transformer';
import { Product } from '../products/product.entity';
import { Sale } from './sale.entity';

/**
 * Renglón de una venta. Guarda el nombre, precio y costo unitario como
 * snapshot para que el margen histórico no cambie si el producto se edita.
 */
@Entity('sale_items')
@Index(['saleId'])
@Index(['productId'])
export class SaleItem extends OwnedEntity {
  @Column({ type: 'uuid' })
  saleId: string;

  @ManyToOne(() => Sale, (s) => s.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'saleId' })
  sale: Sale;

  @Column({ type: 'uuid' })
  productId: string;

  @ManyToOne(() => Product, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'productId' })
  product: Product;

  @Column({ type: 'varchar', length: 160 })
  productName: string;

  @Column({ type: 'decimal', precision: 14, scale: 3, transformer: decimalTransformer })
  quantity: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, transformer: decimalTransformer })
  unitPrice: number;

  /** Costo de producción al momento de la venta. */
  @Column({ type: 'decimal', precision: 14, scale: 4, transformer: decimalTransformer })
  unitCost: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, transformer: decimalTransformer })
  lineTotal: number;
}
