import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Not, Repository } from 'typeorm';
import { round2, round3, round4 } from '../../common/decimal.transformer';
import {
  ProductionStatus,
  PurchaseStatus,
  SaleStatus,
  TransactionType,
} from '../../common/enums';
import { InventoryService } from '../inventory/inventory.service';
import { Production } from '../production/production.entity';
import { Purchase } from '../purchases/purchase.entity';
import { Sale } from '../sales/sale.entity';
import { Transaction } from '../transactions/transaction.entity';
import {
  BusinessDashboardResponseDto,
  BusinessReportQueryDto,
  DailyPurchasesDto,
  DailySalesDto,
  PaymentBreakdownDto,
  ProfitLossReportResponseDto,
  PurchasesKpiDto,
  PurchasesReportResponseDto,
  ReportPeriodDto,
  SalesKpiDto,
  SalesReportResponseDto,
  SupplierPurchasesDto,
  SupplyPurchasesDto,
  TopProductDto,
} from './dto/business-report.dto';

@Injectable()
export class BusinessReportsService {
  constructor(
    @InjectRepository(Sale) private readonly sales: Repository<Sale>,
    @InjectRepository(Purchase) private readonly purchases: Repository<Purchase>,
    @InjectRepository(Production) private readonly productions: Repository<Production>,
    @InjectRepository(Transaction) private readonly transactions: Repository<Transaction>,
    private readonly inventory: InventoryService,
  ) {}

  async dashboard(userId: string, query: BusinessReportQueryDto): Promise<BusinessDashboardResponseDto> {
    const period = this.resolvePeriod(query);
    const [sales, purchases, production, inventory] = await Promise.all([
      this.salesData(userId, period),
      this.purchasesData(userId, period),
      this.productionData(userId, period),
      this.inventory.summary(userId),
    ]);

    return {
      period,
      sales: sales.totals,
      purchases: purchases.totals,
      production,
      inventory: {
        suppliesValue: inventory.suppliesValue,
        productsValue: inventory.productsValue,
        totalValue: inventory.totalValue,
        suppliesCount: inventory.suppliesCount,
        productsCount: inventory.productsCount,
        lowStockCount: inventory.lowStockCount,
        outOfStockCount: inventory.outOfStockCount,
      },
      topProducts: sales.byProduct.slice(0, 10),
      dailySales: sales.byDay,
    };
  }

  async salesReport(userId: string, query: BusinessReportQueryDto): Promise<SalesReportResponseDto> {
    const period = this.resolvePeriod(query);
    const sales = await this.salesData(userId, period);
    return {
      period,
      totals: sales.totals,
      byDay: sales.byDay,
      byProduct: sales.byProduct,
      byPaymentMethod: sales.byPaymentMethod,
    };
  }

  async purchasesReport(
    userId: string,
    query: BusinessReportQueryDto,
  ): Promise<PurchasesReportResponseDto> {
    const period = this.resolvePeriod(query);
    const purchases = await this.purchasesData(userId, period);
    return {
      period,
      totals: purchases.totals,
      byDay: purchases.byDay,
      bySupplier: purchases.bySupplier,
      bySupply: purchases.bySupply,
    };
  }

  async profitLoss(
    userId: string,
    query: BusinessReportQueryDto,
  ): Promise<ProfitLossReportResponseDto> {
    const period = this.resolvePeriod(query);
    const [sales, finance] = await Promise.all([
      this.salesData(userId, period),
      this.financeTotals(userId, period),
    ]);

    const totalIncome = round2(finance.income);
    const totalExpenses = round2(finance.expense);
    const netProfit = round2(totalIncome - totalExpenses);

    return {
      period,
      revenue: {
        sales: sales.totals.total,
        totalIncome,
        totalExpenses,
      },
      result: {
        cogs: sales.totals.cogs,
        grossProfit: sales.totals.grossProfit,
        netProfit,
        grossMarginPercent: sales.totals.grossMarginPercent,
        netMarginPercent: totalIncome > 0 ? round2((netProfit / totalIncome) * 100) : 0,
      },
    };
  }

  // ------------------------------------------------------------------ agregados
  private async salesData(userId: string, period: ReportPeriodDto) {
    const sales = await this.sales.find({
      where: {
        userId,
        status: SaleStatus.COMPLETED,
        date: Between(period.from, period.to),
      },
      relations: ['items'],
      order: { date: 'ASC', createdAt: 'ASC' },
    });

    let total = 0;
    let cogs = 0;
    const byDay = new Map<string, { total: number; count: number }>();
    const byProduct = new Map<string, TopProductDto>();
    const byPayment = new Map<string, { total: number; count: number }>();

    for (const sale of sales) {
      const saleTotal = Number(sale.total);
      total += saleTotal;

      const day = byDay.get(sale.date) ?? { total: 0, count: 0 };
      day.total += saleTotal;
      day.count += 1;
      byDay.set(sale.date, day);

      const method = sale.paymentMethod ?? 'unspecified';
      const payment = byPayment.get(method) ?? { total: 0, count: 0 };
      payment.total += saleTotal;
      payment.count += 1;
      byPayment.set(method, payment);

      for (const item of sale.items ?? []) {
        const quantity = Number(item.quantity);
        const revenue = round2(quantity * Number(item.unitPrice));
        const cost = round4(quantity * Number(item.unitCost));
        cogs += cost;

        const key = item.productId;
        const product =
          byProduct.get(key) ??
          ({
            productId: item.productId,
            productName: item.productName,
            quantity: 0,
            revenue: 0,
            cost: 0,
            profit: 0,
          } as TopProductDto);
        product.quantity = round3(product.quantity + quantity);
        product.revenue = round2(product.revenue + revenue);
        product.cost = round2(product.cost + cost);
        product.profit = round2(product.revenue - product.cost);
        byProduct.set(key, product);
      }
    }

    const roundedTotal = round2(total);
    const roundedCogs = round2(cogs);
    const grossProfit = round2(roundedTotal - roundedCogs);
    const count = sales.length;

    const totals: SalesKpiDto = {
      total: roundedTotal,
      count,
      averageTicket: count > 0 ? round2(roundedTotal / count) : 0,
      cogs: roundedCogs,
      grossProfit,
      grossMarginPercent: roundedTotal > 0 ? round2((grossProfit / roundedTotal) * 100) : 0,
    };

    const byDayList: DailySalesDto[] = [...byDay.entries()]
      .map(([date, value]) => ({ date, total: round2(value.total), count: value.count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const byPaymentList: PaymentBreakdownDto[] = [...byPayment.entries()]
      .map(([paymentMethod, value]) => ({
        paymentMethod,
        total: round2(value.total),
        count: value.count,
      }))
      .sort((a, b) => b.total - a.total);

    return {
      totals,
      byDay: byDayList,
      byProduct: [...byProduct.values()].sort((a, b) => b.revenue - a.revenue),
      byPaymentMethod: byPaymentList,
    };
  }

  private async purchasesData(userId: string, period: ReportPeriodDto) {
    const purchases = await this.purchases.find({
      where: {
        userId,
        status: Not(PurchaseStatus.CANCELLED),
        date: Between(period.from, period.to),
      },
      relations: ['supplier', 'items', 'items.supply'],
      order: { date: 'ASC', createdAt: 'ASC' },
    });

    let total = 0;
    const byDay = new Map<string, { total: number; count: number }>();
    const bySupplier = new Map<string, SupplierPurchasesDto>();
    const bySupply = new Map<string, SupplyPurchasesDto>();

    for (const purchase of purchases) {
      const purchaseTotal = Number(purchase.total);
      total += purchaseTotal;

      const day = byDay.get(purchase.date) ?? { total: 0, count: 0 };
      day.total += purchaseTotal;
      day.count += 1;
      byDay.set(purchase.date, day);

      const supplier =
        bySupplier.get(purchase.supplierId) ??
        ({
          supplierId: purchase.supplierId,
          supplierName: purchase.supplier?.name ?? '',
          total: 0,
          count: 0,
        } as SupplierPurchasesDto);
      supplier.total = round2(supplier.total + purchaseTotal);
      supplier.count += 1;
      bySupplier.set(purchase.supplierId, supplier);

      for (const item of purchase.items ?? []) {
        const key = item.supplyId;
        const supply =
          bySupply.get(key) ??
          ({
            supplyId: item.supplyId,
            supplyName: item.supply?.name ?? '',
            unit: item.supply?.unit ?? '',
            quantity: 0,
            total: 0,
          } as SupplyPurchasesDto);
        supply.quantity = round3(supply.quantity + Number(item.quantity));
        supply.total = round2(supply.total + Number(item.lineTotal));
        bySupply.set(key, supply);
      }
    }

    const roundedTotal = round2(total);
    const count = purchases.length;
    const totals: PurchasesKpiDto = {
      total: roundedTotal,
      count,
      average: count > 0 ? round2(roundedTotal / count) : 0,
    };

    const byDayList: DailyPurchasesDto[] = [...byDay.entries()]
      .map(([date, value]) => ({ date, total: round2(value.total), count: value.count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return {
      totals,
      byDay: byDayList,
      bySupplier: [...bySupplier.values()].sort((a, b) => b.total - a.total),
      bySupply: [...bySupply.values()].sort((a, b) => b.total - a.total),
    };
  }

  private async productionData(userId: string, period: ReportPeriodDto) {
    const productions = await this.productions.find({
      where: {
        userId,
        status: ProductionStatus.COMPLETED,
        date: Between(period.from, period.to),
      },
    });

    return {
      count: productions.length,
      quantity: round3(productions.reduce((sum, p) => sum + Number(p.quantity), 0)),
      totalCost: round2(productions.reduce((sum, p) => sum + Number(p.totalCost), 0)),
    };
  }

  private async financeTotals(userId: string, period: ReportPeriodDto) {
    const rows = await this.transactions
      .createQueryBuilder('t')
      .select('t.type', 'type')
      .addSelect('SUM(t.amount)', 'total')
      .where('t.userId = :userId', { userId })
      .andWhere('t.date BETWEEN :from AND :to', { from: period.from, to: period.to })
      .groupBy('t.type')
      .getRawMany<{ type: TransactionType; total: string }>();

    const income = rows.find((r) => r.type === TransactionType.INCOME);
    const expense = rows.find((r) => r.type === TransactionType.EXPENSE);
    return {
      income: Number(income?.total ?? 0),
      expense: Number(expense?.total ?? 0),
    };
  }

  private resolvePeriod(query: BusinessReportQueryDto): ReportPeriodDto {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth() + 1;
    const mm = String(month).padStart(2, '0');
    const lastDay = String(new Date(Date.UTC(year, month, 0)).getUTCDate()).padStart(2, '0');

    const from = query.from ?? `${year}-${mm}-01`;
    const to = query.to ?? `${year}-${mm}-${lastDay}`;

    if (from > to) {
      throw new BadRequestException('El rango de fechas es inválido: `from` no puede ser mayor que `to`');
    }
    return { from, to };
  }
}
