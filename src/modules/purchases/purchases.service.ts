import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { round2 } from '../../common/decimal.transformer';
import {
  InventoryMovementType,
  PurchaseStatus,
  TransactionType,
} from '../../common/enums';
import { BusinessFinanceService } from '../business/business-finance.service';
import { BUSINESS_CATEGORIES } from '../business/business.constants';
import { InventoryService } from '../inventory/inventory.service';
import { Supplier } from '../suppliers/supplier.entity';
import { Supply } from '../supplies/supply.entity';
import { Transaction } from '../transactions/transaction.entity';
import { CreatePurchaseDto, PurchaseResponseDto, QueryPurchasesDto } from './dto/purchase.dto';
import { PurchaseItem } from './purchase-item.entity';
import { Purchase } from './purchase.entity';

@Injectable()
export class PurchasesService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Purchase) private readonly repo: Repository<Purchase>,
    @InjectRepository(PurchaseItem) private readonly itemRepo: Repository<PurchaseItem>,
    private readonly inventory: InventoryService,
    private readonly finance: BusinessFinanceService,
  ) {}

  async findAllPaginated(userId: string, query: QueryPurchasesDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;

    const qb = this.repo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.supplier', 'supplier')
      .leftJoinAndSelect('p.account', 'account')
      .leftJoinAndSelect('p.items', 'items')
      .leftJoinAndSelect('items.supply', 'supply')
      .where('p.userId = :userId', { userId });

    if (query.supplierId) qb.andWhere('p.supplierId = :supplierId', { supplierId: query.supplierId });
    if (query.status) qb.andWhere('p.status = :status', { status: query.status });
    if (query.from) qb.andWhere('p.date >= :from', { from: query.from });
    if (query.to) qb.andWhere('p.date <= :to', { to: query.to });

    qb.orderBy('p.date', 'DESC')
      .addOrderBy('p.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [purchases, total] = await qb.getManyAndCount();
    return {
      items: purchases.map((p) => this.toResponse(p)),
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  }

  async findOne(userId: string, id: string) {
    const purchase = await this.repo.findOne({
      where: { id, userId },
      relations: ['supplier', 'account', 'items', 'items.supply'],
    });
    if (!purchase) throw new NotFoundException('Compra no encontrada');
    return this.toResponse(purchase);
  }

  async create(userId: string, dto: CreatePurchaseDto) {
    return this.dataSource.transaction(async (manager) => {
      const supplier = await manager.getRepository(Supplier).findOne({
        where: { id: dto.supplierId, userId },
      });
      if (!supplier) throw new NotFoundException('Proveedor no encontrado');

      await this.validateItems(manager, userId, dto);

      const tax = round2(dto.tax ?? 0);
      const lines = dto.items.map((item) => ({
        supplyId: item.supplyId,
        quantity: item.quantity,
        unitCost: item.unitCost,
        lineTotal: round2(item.quantity * item.unitCost),
      }));
      const subtotal = round2(lines.reduce((sum, line) => sum + line.lineTotal, 0));
      const total = round2(subtotal + tax);

      const purchase = await manager.getRepository(Purchase).save(
        manager.getRepository(Purchase).create({
          userId,
          supplierId: dto.supplierId,
          accountId: dto.accountId,
          invoiceNumber: dto.invoiceNumber ?? null,
          date: dto.date,
          subtotal,
          tax,
          total,
          status: PurchaseStatus.RECEIVED,
          paymentMethod: dto.paymentMethod ?? null,
          transactionId: null,
          notes: dto.notes ?? null,
        }),
      );

      const itemRepo = manager.getRepository(PurchaseItem);
      await itemRepo.save(
        lines.map((line) =>
          itemRepo.create({
            userId,
            purchaseId: purchase.id,
            supplyId: line.supplyId,
            quantity: line.quantity,
            unitCost: line.unitCost,
            lineTotal: line.lineTotal,
          }),
        ),
      );

      for (const line of lines) {
        await this.inventory.increaseSupply(manager, userId, line.supplyId, {
          userId,
          quantity: line.quantity,
          type: InventoryMovementType.PURCHASE,
          unitCost: line.unitCost,
          referenceType: 'purchase',
          referenceId: purchase.id,
          date: dto.date,
          notes: dto.invoiceNumber ? `Compra ${dto.invoiceNumber}` : 'Compra de insumos',
          updateAverageCost: true,
        });
      }

      const transaction = await this.finance.createAutoTransaction(manager, userId, {
        type: TransactionType.EXPENSE,
        accountId: dto.accountId,
        amount: total,
        date: dto.date,
        concept: `Compra de insumos - ${supplier.name}`,
        categoryName: BUSINESS_CATEGORIES.INVENTORY_PURCHASES,
        description: dto.invoiceNumber ? `Factura ${dto.invoiceNumber}` : null,
        paymentMethod: dto.paymentMethod ?? null,
        reference: dto.invoiceNumber ?? null,
      });

      purchase.transactionId = transaction.id;
      await manager.getRepository(Purchase).save(purchase);

      return this.findOneInManager(manager, userId, purchase.id);
    });
  }

  async cancel(userId: string, id: string) {
    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(Purchase);
      const purchase = await repo.findOne({
        where: { id, userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!purchase) throw new NotFoundException('Compra no encontrada');
      if (purchase.status === PurchaseStatus.CANCELLED) {
        throw new BadRequestException('La compra ya está cancelada');
      }

      const items = await manager.getRepository(PurchaseItem).find({
        where: { purchaseId: purchase.id, userId },
      });

      for (const item of items) {
        await this.inventory.decreaseSupply(manager, userId, item.supplyId, {
          userId,
          quantity: Number(item.quantity),
          type: InventoryMovementType.RETURN_OUT,
          unitCost: Number(item.unitCost),
          referenceType: 'purchase_cancel',
          referenceId: purchase.id,
          date: new Date().toISOString().slice(0, 10),
          notes: 'Cancelación de compra',
        });
      }

      if (purchase.transactionId) {
        await manager.delete(Transaction, { id: purchase.transactionId, userId });
        purchase.transactionId = null;
      }

      purchase.status = PurchaseStatus.CANCELLED;
      await repo.save(purchase);

      return this.findOneInManager(manager, userId, purchase.id);
    });
  }

  // ------------------------------------------------------------------ internos
  private async validateItems(
    manager: EntityManager,
    userId: string,
    dto: CreatePurchaseDto,
  ) {
    const ids = dto.items.map((item) => item.supplyId);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('La compra no puede repetir el mismo insumo');
    }
    const supplies = await manager.getRepository(Supply).find({
      where: { id: In(ids), userId },
    });
    if (supplies.length !== ids.length) {
      throw new NotFoundException('Uno o más insumos de la compra no existen o no son tuyos');
    }
  }

  private async findOneInManager(manager: EntityManager, userId: string, id: string) {
    const purchase = await manager.getRepository(Purchase).findOneOrFail({
      where: { id, userId },
      relations: ['supplier', 'account', 'items', 'items.supply'],
    });
    return this.toResponse(purchase);
  }

  private toResponse(purchase: Purchase): PurchaseResponseDto {
    return {
      id: purchase.id,
      supplierId: purchase.supplierId,
      supplierName: purchase.supplier?.name ?? '',
      accountId: purchase.accountId,
      accountName: purchase.account?.name ?? '',
      invoiceNumber: purchase.invoiceNumber,
      date: purchase.date,
      subtotal: round2(Number(purchase.subtotal)),
      tax: round2(Number(purchase.tax)),
      total: round2(Number(purchase.total)),
      status: purchase.status,
      paymentMethod: purchase.paymentMethod,
      transactionId: purchase.transactionId,
      notes: purchase.notes,
      items: (purchase.items ?? []).map((item) => ({
        id: item.id,
        supplyId: item.supplyId,
        supplyName: item.supply?.name ?? '',
        supplyUnit: item.supply?.unit ?? '',
        quantity: Number(item.quantity),
        unitCost: Number(item.unitCost),
        lineTotal: round2(Number(item.lineTotal)),
      })),
      createdAt: purchase.createdAt,
      updatedAt: purchase.updatedAt,
    };
  }
}
