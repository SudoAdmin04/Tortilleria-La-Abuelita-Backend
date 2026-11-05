import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { rethrowUnique } from '../../common/db-errors';
import { InventoryMovementType } from '../../common/enums';
import { InventoryMovement } from '../inventory/inventory-movement.entity';
import { InventoryService } from '../inventory/inventory.service';
import { ProductSupply } from '../products/product-supply.entity';
import { CreateSupplyDto, QuerySuppliesDto, UpdateSupplyDto } from './dto/supply.dto';
import { Supply } from './supply.entity';

@Injectable()
export class SuppliesService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Supply) private readonly repo: Repository<Supply>,
    @InjectRepository(InventoryMovement) private readonly movements: Repository<InventoryMovement>,
    @InjectRepository(ProductSupply) private readonly recipes: Repository<ProductSupply>,
    private readonly inventory: InventoryService,
  ) {}

  findAll(userId: string) {
    return this.repo.find({ where: { userId }, order: { name: 'ASC' } });
  }

  async findAllPaginated(userId: string, query: QuerySuppliesDto) {
    const pagina = Math.max(1, Number(query.pagina) || 1);
    const registros = Math.min(100, Math.max(1, Number(query.registros) || 10));
    const buscar = query.buscar?.trim();

    const qb = this.repo
      .createQueryBuilder('s')
      .where('s.userId = :userId', { userId });
    if (buscar) qb.andWhere('s.name ILIKE :buscar', { buscar: `%${buscar}%` });
    if (query.isActive !== undefined) qb.andWhere('s.isActive = :isActive', { isActive: query.isActive });
    if (query.lowStock) qb.andWhere('s.stock <= s.minStock');

    qb.orderBy('s.name', 'ASC')
      .skip((pagina - 1) * registros)
      .take(registros);

    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  async findOne(userId: string, id: string) {
    const supply = await this.repo.findOne({ where: { id, userId } });
    if (!supply) throw new NotFoundException('Insumo no encontrado');
    return supply;
  }

  async create(userId: string, dto: CreateSupplyDto) {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const supply = await manager.getRepository(Supply).save(
          manager.getRepository(Supply).create({
            userId,
            name: dto.name,
            sku: dto.sku ?? null,
            unit: dto.unit,
            minStock: dto.minStock ?? 0,
            notes: dto.notes ?? null,
            stock: 0,
            averageCost: dto.initialCost ?? 0,
            lastCost: dto.initialCost ?? 0,
            isActive: true,
          }),
        );

        if (dto.initialStock && dto.initialStock > 0) {
          await this.inventory.increaseSupply(manager, userId, supply.id, {
            userId,
            quantity: dto.initialStock,
            type: InventoryMovementType.INITIAL,
            unitCost: dto.initialCost ?? null,
            referenceType: 'initial',
            referenceId: supply.id,
            date: new Date().toISOString().slice(0, 10),
            notes: 'Stock inicial',
            updateAverageCost: dto.initialCost !== undefined,
          });
        }

        return manager.getRepository(Supply).findOneOrFail({ where: { id: supply.id, userId } });
      });
    } catch (e) {
      rethrowUnique(e, 'Ya existe un insumo con ese nombre');
    }
  }

  async update(userId: string, id: string, dto: UpdateSupplyDto) {
    const supply = await this.findOne(userId, id);
    const { initialStock, initialCost, ...rest } = dto as UpdateSupplyDto & {
      initialStock?: number;
      initialCost?: number;
    };
    Object.assign(supply, rest);
    try {
      return await this.repo.save(supply);
    } catch (e) {
      rethrowUnique(e, 'Ya existe un insumo con ese nombre');
    }
  }

  async toggleActive(userId: string, id: string) {
    const supply = await this.findOne(userId, id);
    supply.isActive = !supply.isActive;
    return this.repo.save(supply);
  }

  async remove(userId: string, id: string) {
    const supply = await this.findOne(userId, id);
    const [used, inRecipe] = await Promise.all([
      this.movements.count({ where: { userId, supplyId: id } }),
      this.recipes.count({ where: { supplyId: id } }),
    ]);
    if (used || inRecipe) {
      throw new ConflictException(
        'El insumo tiene movimientos o se usa en una receta; desactívalo en lugar de eliminarlo',
      );
    }
    await this.repo.remove(supply);
  }
}
