import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { round2, round4 } from '../../common/decimal.transformer';
import { InventoryMovementType, SaleStatus, TransactionType } from '../../common/enums';
import { BUSINESS_CATEGORIES } from '../business/business.constants';
import { BusinessFinanceService } from '../business/business-finance.service';
import { InventoryService } from '../inventory/inventory.service';
import { Product } from '../products/product.entity';
import { Transaction } from '../transactions/transaction.entity';
import { CreateSaleDto, QuerySalesDto, SaleResponseDto } from './dto/sale.dto';
import { SaleItem } from './sale-item.entity';
import { Sale } from './sale.entity';

@Injectable()
export class SalesService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Sale) private readonly repo: Repository<Sale>,
    @InjectRepository(SaleItem) private readonly itemRepo: Repository<SaleItem>,
    private readonly inventory: InventoryService,
    private readonly finance: BusinessFinanceService,
  ) {}

  async findAllPaginated(userId: string, query: QuerySalesDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;

    const qb = this.repo
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.account', 'account')
      .leftJoinAndSelect('s.items', 'items')
      .where('s.userId = :userId', { userId });

    if (query.status) qb.andWhere('s.status = :status', { status: query.status });
    if (query.from) qb.andWhere('s.date >= :from', { from: query.from });
    if (query.to) qb.andWhere('s.date <= :to', { to: query.to });

    qb.orderBy('s.date', 'DESC')
      .addOrderBy('s.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [sales, total] = await qb.getManyAndCount();
    return {
      items: sales.map((s) => this.toResponse(s)),
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  }

  async findOne(userId: string, id: string) {
    const sale = await this.repo.findOne({
      where: { id, userId },
      relations: ['account', 'items'],
    });
    if (!sale) throw new NotFoundException('Venta no encontrada');
    return this.toResponse(sale);
  }

  async create(userId: string, dto: CreateSaleDto) {
    return this.dataSource.transaction(async (manager) => {
      const products = await this.validateItems(manager, userId, dto);

      const lines = dto.items.map((item) => {
        const product = products.get(item.productId)!;
        const unitPrice = item.unitPrice ?? Number(product.price);
        return {
          productId: product.id,
          productName: product.name,
          quantity: item.quantity,
          unitPrice,
          unitCost: Number(product.cost),
          lineTotal: round2(item.quantity * unitPrice),
        };
      });

      const subtotal = round2(lines.reduce((sum, line) => sum + line.lineTotal, 0));
      const discount = round2(dto.discount ?? 0);
      const total = round2(subtotal - discount);
      if (total <= 0) {
        throw new BadRequestException('El total de la venta debe ser mayor a cero');
      }

      const sale = await manager.getRepository(Sale).save(
        manager.getRepository(Sale).create({
          userId,
          accountId: dto.accountId,
          date: dto.date,
          customerName: dto.customerName ?? null,
          subtotal,
          discount,
          total,
          status: SaleStatus.COMPLETED,
          paymentMethod: dto.paymentMethod ?? null,
          transactionId: null,
          notes: dto.notes ?? null,
        }),
      );

      const itemRepo = manager.getRepository(SaleItem);
      await itemRepo.save(
        lines.map((line) =>
          itemRepo.create({
            userId,
            saleId: sale.id,
            productId: line.productId,
            productName: line.productName,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            unitCost: round4(line.unitCost),
            lineTotal: line.lineTotal,
          }),
        ),
      );

      for (const line of lines) {
        await this.inventory.decreaseProduct(manager, userId, line.productId, {
          userId,
          quantity: line.quantity,
          type: InventoryMovementType.SALE,
          unitCost: line.unitCost,
          referenceType: 'sale',
          referenceId: sale.id,
          date: dto.date,
          notes: dto.customerName ? `Venta a ${dto.customerName}` : 'Venta de productos',
        });
      }

      const transaction = await this.finance.createAutoTransaction(manager, userId, {
        type: TransactionType.INCOME,
        accountId: dto.accountId,
        amount: total,
        date: dto.date,
        concept: dto.customerName ? `Venta - ${dto.customerName}` : 'Venta de productos',
        categoryName: BUSINESS_CATEGORIES.SALES,
        description: dto.notes ?? null,
        paymentMethod: dto.paymentMethod ?? null,
        reference: null,
      });

      sale.transactionId = transaction.id;
      await manager.getRepository(Sale).save(sale);

      return this.findOneInManager(manager, userId, sale.id);
    });
  }

  async cancel(userId: string, id: string) {
    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(Sale);
      const sale = await repo.findOne({
        where: { id, userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!sale) throw new NotFoundException('Venta no encontrada');
      if (sale.status === SaleStatus.CANCELLED) {
        throw new BadRequestException('La venta ya está cancelada');
      }

      const items = await manager.getRepository(SaleItem).find({
        where: { saleId: sale.id, userId },
      });

      for (const item of items) {
        await this.inventory.increaseProduct(manager, userId, item.productId, {
          userId,
          quantity: Number(item.quantity),
          type: InventoryMovementType.RETURN_IN,
          unitCost: Number(item.unitCost),
          referenceType: 'sale_cancel',
          referenceId: sale.id,
          date: new Date().toISOString().slice(0, 10),
          notes: 'Cancelación de venta',
        });
      }

      if (sale.transactionId) {
        await manager.delete(Transaction, { id: sale.transactionId, userId });
        sale.transactionId = null;
      }

      sale.status = SaleStatus.CANCELLED;
      await repo.save(sale);

      return this.findOneInManager(manager, userId, sale.id);
    });
  }

  // ------------------------------------------------------------------ internos
  private async validateItems(
    manager: EntityManager,
    userId: string,
    dto: CreateSaleDto,
  ): Promise<Map<string, Product>> {
    const ids = dto.items.map((item) => item.productId);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('La venta no puede repetir el mismo producto');
    }

    const products = await manager.getRepository(Product).find({
      where: { id: In(ids), userId },
    });
    if (products.length !== ids.length) {
      throw new NotFoundException('Uno o más productos de la venta no existen o no son tuyos');
    }
    return new Map(products.map((p) => [p.id, p]));
  }

  private async findOneInManager(manager: EntityManager, userId: string, id: string) {
    const sale = await manager.getRepository(Sale).findOneOrFail({
      where: { id, userId },
      relations: ['account', 'items'],
    });
    return this.toResponse(sale);
  }

  private toResponse(sale: Sale): SaleResponseDto {
    const items = (sale.items ?? []).map((item) => {
      const lineTotal = round2(Number(item.quantity) * Number(item.unitPrice));
      const lineCost = round4(Number(item.quantity) * Number(item.unitCost));
      return {
        id: item.id,
        productId: item.productId,
        productName: item.productName,
        quantity: Number(item.quantity),
        unitPrice: round2(Number(item.unitPrice)),
        unitCost: round4(Number(item.unitCost)),
        lineTotal,
        lineProfit: round2(lineTotal - lineCost),
      };
    });

    const totalCost = round2(items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unitCost), 0));
    const total = round2(Number(sale.total));

    return {
      id: sale.id,
      accountId: sale.accountId,
      accountName: sale.account?.name ?? '',
      date: sale.date,
      customerName: sale.customerName,
      subtotal: round2(Number(sale.subtotal)),
      discount: round2(Number(sale.discount)),
      total,
      status: sale.status,
      paymentMethod: sale.paymentMethod,
      transactionId: sale.transactionId,
      notes: sale.notes,
      totalCost,
      grossProfit: round2(total - totalCost),
      items,
      createdAt: sale.createdAt,
      updatedAt: sale.updatedAt,
    };
  }
}
