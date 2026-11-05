import { Column, Entity, Index } from 'typeorm';
import { OwnedEntity } from '../../common/owned.entity';
import { decimalTransformer } from '../../common/decimal.transformer';
import { SupplyUnit } from '../../common/enums';

/** Insumo comprado para producir o vender (harina, masa, gas, bolsas...). */
@Entity('supplies')
@Index(['userId', 'name'], { unique: true })
export class Supply extends OwnedEntity {
  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Column({ type: 'varchar', length: 60, nullable: true })
  sku: string | null;

  @Column({ type: 'enum', enum: SupplyUnit, enumName: 'supply_unit' })
  unit: SupplyUnit;

  @Column({ type: 'decimal', precision: 14, scale: 3, default: 0, transformer: decimalTransformer })
  stock: number;

  @Column({ type: 'decimal', precision: 14, scale: 3, default: 0, transformer: decimalTransformer })
  minStock: number;

  /** Costo promedio ponderado por unidad. */
  @Column({ type: 'decimal', precision: 14, scale: 4, default: 0, transformer: decimalTransformer })
  averageCost: number;

  /** Último costo de compra por unidad. */
  @Column({ type: 'decimal', precision: 14, scale: 4, default: 0, transformer: decimalTransformer })
  lastCost: number;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;
}
