import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { round2, round3, round4 } from '../../common/decimal.transformer';
import {
  InventoryMovementType,
  ProductionStatus,
} from '../../common/enums';
import { InventoryMovement } from '../inventory/inventory-movement.entity';
import { InventoryService } from '../inventory/inventory.service';
import { Product } from '../products/product.entity';
import {
  CreateProductionDto,
  ProductionResponseDto,
  QueryProductionsDto,
} from './dto/production.dto';
import { Production } from './production.entity';

@Injectable()
export class ProductionService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Production) private readonly repo: Repository<Production>,
    @InjectRepository(InventoryMovement)
    private readonly movements: Repository<InventoryMovement>,
    private readonly inventory: InventoryService,
  ) {}

  async findAllPaginated(userId: string, query: QueryProductionsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;

    const qb = this.repo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.product', 'product')
      .where('p.userId = :userId', { userId });

    if (query.productId) qb.andWhere('p.productId = :productId', { productId: query.productId });
    if (query.status) qb.andWhere('p.status = :status', { status: query.status });
    if (query.from) qb.andWhere('p.date >= :from', { from: query.from });
    if (query.to) qb.andWhere('p.date <= :to', { to: query.to });

    qb.orderBy('p.date', 'DESC')
      .addOrderBy('p.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [productions, total] = await qb.getManyAndCount();
    return {
      items: productions.map((p) => this.toResponse(p)),
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  }

  async findOne(userId: string, id: string) {
    return this.findOneInManager(this.dataSource.manager, userId, id);
  }

  async create(userId: string, dto: CreateProductionDto) {
    return this.dataSource.transaction(async (manager) => {
      const product = await manager.getRepository(Product).findOne({
        where: { id: dto.productId, userId },
        relations: ['recipe', 'recipe.supply'],
      });
      if (!product) throw new NotFoundException('Producto no encontrado');
      if (!product.isActive) throw new BadRequestException('El producto está inactivo');
      if (!product.recipe?.length) {
        throw new BadRequestException(
          'El producto no tiene receta configurada; define los insumos antes de producirlo',
        );
      }

      const production = await manager.getRepository(Production).save(
        manager.getRepository(Production).create({
          userId,
          productId: product.id,
          date: dto.date,
          quantity: dto.quantity,
          totalCost: 0,
          unitCost: 0,
          status: ProductionStatus.COMPLETED,
          notes: dto.notes ?? null,
        }),
      );

      let totalCost = 0;
      for (const line of product.recipe) {
        const required = round3(Number(line.quantity) * dto.quantity);
        const unitCost = Number(line.supply?.averageCost ?? 0);

        await this.inventory.decreaseSupply(manager, userId, line.supplyId, {
          userId,
          quantity: required,
          type: InventoryMovementType.PRODUCTION_INPUT,
          unitCost,
          referenceType: 'production',
          referenceId: production.id,
          date: dto.date,
          notes: `Producción de ${product.name}`,
        });

        totalCost += required * unitCost;
      }

      const roundedTotal = round2(totalCost);
      const unitCost = round4(roundedTotal / dto.quantity);

      await this.inventory.increaseProduct(manager, userId, product.id, {
        userId,
        quantity: dto.quantity,
        type: InventoryMovementType.PRODUCTION_OUTPUT,
        unitCost,
        referenceType: 'production',
        referenceId: production.id,
        date: dto.date,
        notes: `Producción de ${product.name}`,
        updateProductCost: true,
      });

      production.totalCost = roundedTotal;
      production.unitCost = unitCost;
      await manager.getRepository(Production).save(production);

      return this.findOneInManager(manager, userId, production.id);
    });
  }

  async cancel(userId: string, id: string) {
    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(Production);
      const production = await repo.findOne({
        where: { id, userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!production) throw new NotFoundException('Producción no encontrada');
      if (production.status === ProductionStatus.CANCELLED) {
        throw new BadRequestException('La producción ya está cancelada');
      }

      const inputs = await manager.getRepository(InventoryMovement).find({
        where: {
          userId,
          referenceType: 'production',
          referenceId: production.id,
          type: InventoryMovementType.PRODUCTION_INPUT,
        },
      });

      for (const input of inputs) {
        if (!input.supplyId) continue;
        await this.inventory.increaseSupply(manager, userId, input.supplyId, {
          userId,
          quantity: Number(input.quantity),
          type: InventoryMovementType.RETURN_IN,
          unitCost: Number(input.unitCost ?? 0),
          referenceType: 'production_cancel',
          referenceId: production.id,
          date: new Date().toISOString().slice(0, 10),
          notes: 'Cancelación de producción',
        });
      }

      await this.inventory.decreaseProduct(manager, userId, production.productId, {
        userId,
        quantity: Number(production.quantity),
        type: InventoryMovementType.RETURN_OUT,
        unitCost: Number(production.unitCost),
        referenceType: 'production_cancel',
        referenceId: production.id,
        date: new Date().toISOString().slice(0, 10),
        notes: 'Cancelación de producción',
      });

      production.status = ProductionStatus.CANCELLED;
      await repo.save(production);

      return this.findOneInManager(manager, userId, production.id);
    });
  }

  // ------------------------------------------------------------------ internos
  private async findOneInManager(
    manager: EntityManager,
    userId: string,
    id: string,
  ): Promise<ProductionResponseDto> {
    const production = await manager.getRepository(Production).findOneOrFail({
      where: { id, userId },
      relations: ['product'],
    });

    const inputs = await manager.getRepository(InventoryMovement).find({
      where: {
        userId,
        referenceType: 'production',
        referenceId: production.id,
        type: InventoryMovementType.PRODUCTION_INPUT,
      },
      relations: ['supply'],
      order: { createdAt: 'ASC' },
    });

    return {
      ...this.toResponse(production),
      inputs: inputs.map((input) => ({
        supplyId: input.supplyId ?? '',
        supplyName: input.supply?.name ?? '',
        supplyUnit: input.supply?.unit ?? '',
        quantity: Number(input.quantity),
        unitCost: round4(Number(input.unitCost ?? 0)),
        totalCost: round2(Number(input.totalCost ?? 0)),
      })),
    };
  }

  private toResponse(production: Production): ProductionResponseDto {
    return {
      id: production.id,
      productId: production.productId,
      productName: production.product?.name ?? '',
      date: production.date,
      quantity: round3(Number(production.quantity)),
      totalCost: round2(Number(production.totalCost)),
      unitCost: round4(Number(production.unitCost)),
      status: production.status,
      notes: production.notes,
      createdAt: production.createdAt,
      updatedAt: production.updatedAt,
    };
  }
}
