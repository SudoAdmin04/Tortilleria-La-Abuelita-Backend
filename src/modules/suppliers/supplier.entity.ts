import { Column, Entity, Index } from 'typeorm';
import { OwnedEntity } from '../../common/owned.entity';

/** Proveedor de insumos (harina, gas, empaques, etc.). */
@Entity('suppliers')
@Index(['userId', 'name'], { unique: true })
export class Supplier extends OwnedEntity {
  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  contactName: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 254, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', length: 250, nullable: true })
  address: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;
}
