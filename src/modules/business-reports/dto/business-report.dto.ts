import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional } from 'class-validator';

export class BusinessReportQueryDto {
  @ApiPropertyOptional({
    description: 'Fecha inicial inclusive (YYYY-MM-DD). Por defecto, el primer día del mes actual.',
    example: '2026-01-01',
    format: 'date',
  })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({
    description: 'Fecha final inclusive (YYYY-MM-DD). Por defecto, el último día del mes actual.',
    example: '2026-01-31',
    format: 'date',
  })
  @IsOptional()
  @IsDateString()
  to?: string;
}

export class ReportPeriodDto {
  @ApiProperty({ example: '2026-01-01' })
  from: string;

  @ApiProperty({ example: '2026-01-31' })
  to: string;
}

export class SalesKpiDto {
  @ApiProperty({ example: 12500.5, description: 'Ingreso total por ventas.' })
  total: number;

  @ApiProperty({ example: 48 })
  count: number;

  @ApiProperty({ example: 260.43 })
  averageTicket: number;

  @ApiProperty({ example: 7300.25, description: 'Costo de los productos vendidos (snapshot).' })
  cogs: number;

  @ApiProperty({ example: 5200.25 })
  grossProfit: number;

  @ApiProperty({ example: 41.6 })
  grossMarginPercent: number;
}

export class PurchasesKpiDto {
  @ApiProperty({ example: 4200.75 })
  total: number;

  @ApiProperty({ example: 12 })
  count: number;

  @ApiProperty({ example: 350.06 })
  average: number;
}

export class ProductionKpiDto {
  @ApiProperty({ example: 18 })
  count: number;

  @ApiProperty({ example: 180.5, description: 'Unidades producidas.' })
  quantity: number;

  @ApiProperty({ example: 3100.4 })
  totalCost: number;
}

export class DailySalesDto {
  @ApiProperty({ example: '2026-01-15' })
  date: string;

  @ApiProperty({ example: 640.5 })
  total: number;

  @ApiProperty({ example: 3 })
  count: number;
}

export class TopProductDto {
  @ApiProperty({ example: 'b1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  productId: string;

  @ApiProperty({ example: 'Tortilla de maíz por kilo' })
  productName: string;

  @ApiProperty({ example: 25.5 })
  quantity: number;

  @ApiProperty({ example: 612 })
  revenue: number;

  @ApiProperty({ example: 369.75 })
  cost: number;

  @ApiProperty({ example: 242.25 })
  profit: number;
}

export class PaymentBreakdownDto {
  @ApiProperty({ example: 'cash' })
  paymentMethod: string;

  @ApiProperty({ example: 8000 })
  total: number;

  @ApiProperty({ example: 30 })
  count: number;
}

export class InventorySnapshotDto {
  @ApiProperty({ example: 15000.5 })
  suppliesValue: number;

  @ApiProperty({ example: 8200.75 })
  productsValue: number;

  @ApiProperty({ example: 23201.25 })
  totalValue: number;

  @ApiProperty({ example: 8 })
  suppliesCount: number;

  @ApiProperty({ example: 5 })
  productsCount: number;

  @ApiProperty({ example: 2 })
  lowStockCount: number;

  @ApiProperty({ example: 1 })
  outOfStockCount: number;
}

export class BusinessDashboardResponseDto {
  @ApiProperty({ type: ReportPeriodDto })
  period: ReportPeriodDto;

  @ApiProperty({ type: SalesKpiDto })
  sales: SalesKpiDto;

  @ApiProperty({ type: PurchasesKpiDto })
  purchases: PurchasesKpiDto;

  @ApiProperty({ type: ProductionKpiDto })
  production: ProductionKpiDto;

  @ApiProperty({ type: InventorySnapshotDto })
  inventory: InventorySnapshotDto;

  @ApiProperty({ type: [TopProductDto] })
  topProducts: TopProductDto[];

  @ApiProperty({ type: [DailySalesDto] })
  dailySales: DailySalesDto[];
}

export class SalesReportResponseDto {
  @ApiProperty({ type: ReportPeriodDto })
  period: ReportPeriodDto;

  @ApiProperty({ type: SalesKpiDto })
  totals: SalesKpiDto;

  @ApiProperty({ type: [DailySalesDto] })
  byDay: DailySalesDto[];

  @ApiProperty({ type: [TopProductDto] })
  byProduct: TopProductDto[];

  @ApiProperty({ type: [PaymentBreakdownDto] })
  byPaymentMethod: PaymentBreakdownDto[];
}

export class DailyPurchasesDto {
  @ApiProperty({ example: '2026-01-15' })
  date: string;

  @ApiProperty({ example: 536.5 })
  total: number;

  @ApiProperty({ example: 2 })
  count: number;
}

export class SupplierPurchasesDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  supplierId: string;

  @ApiProperty({ example: 'Harinas del Norte' })
  supplierName: string;

  @ApiProperty({ example: 2500 })
  total: number;

  @ApiProperty({ example: 4 })
  count: number;
}

export class SupplyPurchasesDto {
  @ApiProperty({ example: 'b1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  supplyId: string;

  @ApiProperty({ example: 'Harina de maíz nixtamalizado' })
  supplyName: string;

  @ApiProperty({ example: 'kg' })
  unit: string;

  @ApiProperty({ example: 120.5 })
  quantity: number;

  @ApiProperty({ example: 2229.25 })
  total: number;
}

export class PurchasesReportResponseDto {
  @ApiProperty({ type: ReportPeriodDto })
  period: ReportPeriodDto;

  @ApiProperty({ type: PurchasesKpiDto })
  totals: PurchasesKpiDto;

  @ApiProperty({ type: [DailyPurchasesDto] })
  byDay: DailyPurchasesDto[];

  @ApiProperty({ type: [SupplierPurchasesDto] })
  bySupplier: SupplierPurchasesDto[];

  @ApiProperty({ type: [SupplyPurchasesDto] })
  bySupply: SupplyPurchasesDto[];
}

export class ProfitLossRevenueDto {
  @ApiProperty({ example: 12500.5 })
  sales: number;

  @ApiProperty({ example: 12500.5 })
  totalIncome: number;

  @ApiProperty({ example: 4200.75 })
  totalExpenses: number;
}

export class ProfitLossResultDto {
  @ApiProperty({ example: 7300.25 })
  cogs: number;

  @ApiProperty({ example: 5200.25 })
  grossProfit: number;

  @ApiProperty({ example: 5200.25 })
  netProfit: number;

  @ApiProperty({ example: 41.6 })
  grossMarginPercent: number;

  @ApiProperty({ example: 41.6 })
  netMarginPercent: number;
}

export class ProfitLossReportResponseDto {
  @ApiProperty({ type: ReportPeriodDto })
  period: ReportPeriodDto;

  @ApiProperty({ type: ProfitLossRevenueDto })
  revenue: ProfitLossRevenueDto;

  @ApiProperty({ type: ProfitLossResultDto })
  result: ProfitLossResultDto;
}
