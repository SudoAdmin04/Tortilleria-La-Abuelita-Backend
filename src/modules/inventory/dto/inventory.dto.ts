import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsIn, IsNumber, IsOptional, IsPositive, IsString, IsUUID, MaxLength } from 'class-validator';
import { PaginationDto } from '../../../common/pagination.dto';
import {
  InventoryItemType,
  InventoryMovementType,
  ProductUnit,
  SupplyUnit,
} from '../../../common/enums';

export const ADJUSTMENT_TYPES = [
  InventoryMovementType.ADJUSTMENT_IN,
  InventoryMovementType.ADJUSTMENT_OUT,
  InventoryMovementType.WASTE,
  InventoryMovementType.RETURN_IN,
  InventoryMovementType.RETURN_OUT,
] as const;

export class AdjustInventoryDto {
  @ApiProperty({ description: 'Tipo de artículo a ajustar.', enum: InventoryItemType })
  @IsEnum(InventoryItemType)
  itemType: InventoryItemType;

  @ApiProperty({ description: 'UUID del insumo o producto.', format: 'uuid' })
  @IsUUID()
  itemId: string;

  @ApiProperty({
    description: 'Tipo de ajuste. `adjustment_in`/`return_in` suman; `adjustment_out`/`waste`/`return_out` restan.',
    enum: ADJUSTMENT_TYPES,
  })
  @IsIn(ADJUSTMENT_TYPES)
  type: (typeof ADJUSTMENT_TYPES)[number];

  @ApiProperty({ description: 'Cantidad positiva a mover.', example: 2.5, minimum: 0.001 })
  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  quantity: number;

  @ApiPropertyOptional({ description: 'Costo unitario para valuar una entrada.', example: 18.5 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 4 })
  unitCost?: number;

  @ApiProperty({ description: 'Fecha del ajuste (YYYY-MM-DD).', example: '2026-01-15', format: 'date' })
  @IsDateString()
  date: string;

  @ApiPropertyOptional({ description: 'Motivo del ajuste.', example: 'Merma por humedad' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class QueryInventoryMovementsDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Filtra por tipo de artículo.', enum: InventoryItemType })
  @IsOptional()
  @IsEnum(InventoryItemType)
  itemType?: InventoryItemType;

  @ApiPropertyOptional({ description: 'Filtra por tipo de movimiento.', enum: InventoryMovementType })
  @IsOptional()
  @IsEnum(InventoryMovementType)
  type?: InventoryMovementType;

  @ApiPropertyOptional({ description: 'UUID del insumo.', format: 'uuid' })
  @IsOptional()
  @IsUUID()
  supplyId?: string;

  @ApiPropertyOptional({ description: 'UUID del producto.', format: 'uuid' })
  @IsOptional()
  @IsUUID()
  productId?: string;

  @ApiPropertyOptional({ description: 'Origen del movimiento.', example: 'sale' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  referenceType?: string;

  @ApiPropertyOptional({ description: 'Fecha inicial inclusive (YYYY-MM-DD).', format: 'date' })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ description: 'Fecha final inclusive (YYYY-MM-DD).', format: 'date' })
  @IsOptional()
  @IsDateString()
  to?: string;
}

export class InventoryMovementResponseDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ enum: InventoryItemType, example: InventoryItemType.SUPPLY })
  itemType: InventoryItemType;

  @ApiProperty({ enum: InventoryMovementType, example: InventoryMovementType.PURCHASE })
  type: InventoryMovementType;

  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', nullable: true })
  supplyId: string | null;

  @ApiProperty({ example: null, nullable: true })
  productId: string | null;

  @ApiProperty({ example: 25.5 })
  quantity: number;

  @ApiProperty({ example: 18.5, nullable: true })
  unitCost: number | null;

  @ApiProperty({ example: 471.75, nullable: true })
  totalCost: number | null;

  @ApiProperty({ example: 10 })
  stockBefore: number;

  @ApiProperty({ example: 35.5 })
  stockAfter: number;

  @ApiProperty({ example: 'purchase', nullable: true })
  referenceType: string | null;

  @ApiProperty({ example: 'b1b2c3d4-e5f6-7890-abcd-ef1234567890', nullable: true })
  referenceId: string | null;

  @ApiProperty({ example: '2026-01-15' })
  date: string;

  @ApiProperty({ example: 'Compra de harina', nullable: true })
  notes: string | null;
}

export class LowStockItemDto {
  @ApiProperty({ enum: InventoryItemType })
  itemType: InventoryItemType;

  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'Harina de maíz' })
  name: string;

  @ApiProperty({ enum: [...Object.values(SupplyUnit), ...Object.values(ProductUnit)] })
  unit: SupplyUnit | ProductUnit;

  @ApiProperty({ example: 5.5 })
  stock: number;

  @ApiProperty({ example: 10 })
  minStock: number;

  @ApiProperty({ example: 4.5 })
  deficit: number;
}

export class InventorySummaryDto {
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

  @ApiProperty({ type: [LowStockItemDto] })
  lowStock: LowStockItemDto[];
}
