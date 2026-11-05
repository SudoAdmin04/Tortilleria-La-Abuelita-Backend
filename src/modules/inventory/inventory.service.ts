import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { round2, round3, round4 } from '../../common/decimal.transformer';
import {
  InventoryItemType,
  InventoryMovementType,
} from '../../common/enums';
import { Product } from '../products/product.entity';
import { Supply } from '../supplies/supply.entity';
import {
  AdjustInventoryDto,
  LowStockItemDto,
  QueryInventoryMovementsDto,
} from './dto/inventory.dto';
import { InventoryMovement } from './inventory-movement.entity';

type Direction = 1 | -1;

export interface StockMoveInput {
  userId: string;
  quantity: number;
  type: InventoryMovementType;
  unitCost?: number | null;
  referenceType?: string | null;
  referenceId?: string | null;
  date: string;
  notes?: string | null;
  /** Para compras: recalcula el costo promedio ponderado del insumo. */
  updateAverageCost?: boolean;
  /** Para producción: actualiza el costo unitario del producto. */
  updateProductCost?: boolean;
}

@Injectable()
export class InventoryService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Supply) private readonly supplies: Repository<Supply>,
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(InventoryMovement)
    private readonly movements: Repository<InventoryMovement>,
  ) {}

  async adjust(userId: string, dto: AdjustInventoryDto) {
    return this.dataSource.transaction(async (manager) => {
      const direction: Direction = [
        InventoryMovementType.ADJUSTMENT_IN,
        InventoryMovementType.RETURN_IN,
      ].includes(dto.type as InventoryMovementType)
        ? 1
        : -1;

      if (dto.itemType === InventoryItemType.SUPPLY) {
        return this.moveSupply(manager, userId, dto.itemId, dto.quantity, direction, {
          userId,
          quantity: dto.quantity,
          type: dto.type as InventoryMovementType,
          unitCost: dto.unitCost ?? null,
          date: dto.date,
          notes: dto.notes ?? null,
          updateAverageCost: direction === 1 && dto.unitCost !== undefined,
        });
      }
      return this.moveProduct(manager, userId, dto.itemId, dto.quantity, direction, {
        userId,
        quantity: dto.quantity,
        type: dto.type as InventoryMovementType,
        unitCost: dto.unitCost ?? null,
        date: dto.date,
        notes: dto.notes ?? null,
        updateProductCost: direction === 1 && dto.unitCost !== undefined,
      });
    });
  }

  async findMovements(userId: string, q: QueryInventoryMovementsDto) {
    const page = q.page ?? 1;
    const limit = q.limit ?? 25;
    const qb = this.movements
      .createQueryBuilder('m')
      .leftJoinAndSelect('m.supply', 'supply')
      .leftJoinAndSelect('m.product', 'product')
      .where('m.userId = :userId', { userId });

    if (q.itemType) qb.andWhere('m.itemType = :itemType', { itemType: q.itemType });
    if (q.type) qb.andWhere('m.type = :type', { type: q.type });
    if (q.supplyId) qb.andWhere('m.supplyId = :supplyId', { supplyId: q.supplyId });
    if (q.productId) qb.andWhere('m.productId = :productId', { productId: q.productId });
    if (q.referenceType) qb.andWhere('m.referenceType = :referenceType', { referenceType: q.referenceType });
    if (q.from) qb.andWhere('m.date >= :from', { from: q.from });
    if (q.to) qb.andWhere('m.date <= :to', { to: q.to });

    qb.orderBy('m.date', 'DESC')
      .addOrderBy('m.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, total] = await qb.getManyAndCount();
    return { items, total, page, limit, pages: Math.ceil(total / limit) };
  }

  async summary(userId: string) {
    const [supplies, products] = await Promise.all([
      this.supplies.find({ where: { userId, isActive: true } }),
      this.products.find({ where: { userId, isActive: true } }),
    ]);

    const supplyLines = supplies.map((s) => ({
      itemType: InventoryItemType.SUPPLY,
      id: s.id,
      name: s.name,
      unit: s.unit,
      stock: Number(s.stock),
      minStock: Number(s.minStock),
      value: round2(Number(s.stock) * Number(s.averageCost)),
    }));
    const productLines = products.map((p) => ({
      itemType: InventoryItemType.PRODUCT,
      id: p.id,
      name: p.name,
      unit: p.unit,
      stock: Number(p.stock),
      minStock: Number(p.minStock),
      value: round2(Number(p.stock) * Number(p.cost)),
    }));

    const lowStock: LowStockItemDto[] = [...supplyLines, ...productLines]
      .filter((i) => Number(i.stock) <= Number(i.minStock))
      .map((i) => ({
        itemType: i.itemType,
        id: i.id,
        name: i.name,
        unit: i.unit,
        stock: round3(i.stock),
        minStock: round3(i.minStock),
        deficit: round3(Math.max(Number(i.minStock) - Number(i.stock), 0)),
      }))
      .sort((a, b) => b.deficit - a.deficit);

    const suppliesValue = round2(supplyLines.reduce((sum, i) => sum + i.value, 0));
    const productsValue = round2(productLines.reduce((sum, i) => sum + i.value, 0));

    return {
      suppliesValue,
      productsValue,
      totalValue: round2(suppliesValue + productsValue),
      suppliesCount: supplies.length,
      productsCount: products.length,
      lowStockCount: lowStock.length,
      outOfStockCount: lowStock.filter((i) => i.stock <= 0).length,
      lowStock,
    };
  }

  async lowStock(userId: string): Promise<LowStockItemDto[]> {
    return (await this.summary(userId)).lowStock;
  }

  // ---------------------------------------------------------- movimientos internos
  async increaseSupply(
    manager: EntityManager,
    userId: string,
    supplyId: string,
    input: StockMoveInput,
  ) {
    return this.moveSupply(manager, userId, supplyId, input.quantity, 1, input);
  }

  async decreaseSupply(
    manager: EntityManager,
    userId: string,
    supplyId: string,
    input: StockMoveInput,
  ) {
    return this.moveSupply(manager, userId, supplyId, input.quantity, -1, input);
  }

  async increaseProduct(
    manager: EntityManager,
    userId: string,
    productId: string,
    input: StockMoveInput,
  ) {
    return this.moveProduct(manager, userId, productId, input.quantity, 1, input);
  }

  async decreaseProduct(
    manager: EntityManager,
    userId: string,
    productId: string,
    input: StockMoveInput,
  ) {
    return this.moveProduct(manager, userId, productId, input.quantity, -1, input);
  }

  private async moveSupply(
    manager: EntityManager,
    userId: string,
    supplyId: string,
    quantity: number,
    direction: Direction,
    input: StockMoveInput,
  ) {
    if (!(quantity > 0)) throw new BadRequestException('La cantidad debe ser mayor a cero');
    const repo = manager.getRepository(Supply);
    const supply = await repo.findOne({
      where: { id: supplyId, userId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!supply) throw new NotFoundException('Insumo no encontrado');
    if (!supply.isActive && direction < 0) {
      throw new BadRequestException('El insumo está inactivo');
    }

    const before = Number(supply.stock);
    const after = round3(before + direction * quantity);
    if (after < 0) {
      throw new BadRequestException(
        `Stock insuficiente de "${supply.name}": disponible ${before}, requerido ${quantity}`,
      );
    }

    const unitCost = input.unitCost ?? null;
    supply.stock = after;
    if (direction > 0 && input.updateAverageCost && unitCost !== null) {
      const newStock = before + quantity;
      const previousValue = before * Number(supply.averageCost);
      supply.averageCost = round4(
        newStock > 0 ? (previousValue + quantity * unitCost) / newStock : unitCost,
      );
      supply.lastCost = round4(unitCost);
    }
    await repo.save(supply);

    return this.saveMovement(manager, {
      userId,
      itemType: InventoryItemType.SUPPLY,
      supplyId,
      productId: null,
      quantity,
      unitCost,
      totalCost: unitCost === null ? null : round2(quantity * unitCost),
      stockBefore: before,
      stockAfter: after,
      type: input.type,
      referenceType: input.referenceType ?? null,
      referenceId: input.referenceId ?? null,
      date: input.date,
      notes: input.notes ?? null,
    });
  }

  private async moveProduct(
    manager: EntityManager,
    userId: string,
    productId: string,
    quantity: number,
    direction: Direction,
    input: StockMoveInput,
  ) {
    if (!(quantity > 0)) throw new BadRequestException('La cantidad debe ser mayor a cero');
    const repo = manager.getRepository(Product);
    const product = await repo.findOne({
      where: { id: productId, userId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!product) throw new NotFoundException('Producto no encontrado');
    if (!product.isActive && direction < 0) {
      throw new BadRequestException('El producto está inactivo');
    }

    const before = Number(product.stock);
    const after = round3(before + direction * quantity);
    if (after < 0) {
      throw new BadRequestException(
        `Stock insuficiente de "${product.name}": disponible ${before}, requerido ${quantity}`,
      );
    }

    const unitCost = input.unitCost ?? Number(product.cost);
    product.stock = after;
    if (direction > 0 && input.updateProductCost && input.unitCost !== undefined && input.unitCost !== null) {
      product.cost = round4(input.unitCost);
    }
    await repo.save(product);

    return this.saveMovement(manager, {
      userId,
      itemType: InventoryItemType.PRODUCT,
      supplyId: null,
      productId,
      quantity,
      unitCost: unitCost === null ? null : unitCost,
      totalCost: unitCost === null ? null : round2(quantity * unitCost),
      stockBefore: before,
      stockAfter: after,
      type: input.type,
      referenceType: input.referenceType ?? null,
      referenceId: input.referenceId ?? null,
      date: input.date,
      notes: input.notes ?? null,
    });
  }

  private saveMovement(
    manager: EntityManager,
    data: Partial<InventoryMovement>,
  ): Promise<InventoryMovement> {
    return manager.getRepository(InventoryMovement).save(
      manager.getRepository(InventoryMovement).create(data),
    );
  }
}
