import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { SupplyUnit } from '../../../common/enums';

export class CreateSupplyDto {
  @ApiProperty({ description: 'Nombre del insumo.', example: 'Harina de maíz nixtamalizado' })
  @IsString()
  @MaxLength(160)
  name: string;

  @ApiPropertyOptional({ description: 'Código interno o SKU.', example: 'HAR-MAIZ' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  sku?: string;

  @ApiProperty({ description: 'Unidad de compra/almacenamiento.', enum: SupplyUnit, example: SupplyUnit.KG })
  @IsEnum(SupplyUnit)
  unit: SupplyUnit;

  @ApiPropertyOptional({ description: 'Stock mínimo para alertas.', example: 10, default: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  minStock?: number;

  @ApiPropertyOptional({ description: 'Stock inicial (crea un movimiento de inventario).', example: 25 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  initialStock?: number;

  @ApiPropertyOptional({ description: 'Costo unitario inicial.', example: 18.5 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  initialCost?: number;

  @ApiPropertyOptional({ description: 'Notas internas.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class UpdateSupplyDto extends PartialType(CreateSupplyDto) {
  @ApiPropertyOptional({ description: 'Activar o desactivar el insumo.', example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class QuerySuppliesDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filtrar por estado.', example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Solo insumos en o bajo el mínimo.', example: true })
  @IsOptional()
  @IsBoolean()
  lowStock?: boolean;
}

export class SupplyResponseDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'Harina de maíz nixtamalizado' })
  name: string;

  @ApiProperty({ example: 'HAR-MAIZ', nullable: true })
  sku: string | null;

  @ApiProperty({ enum: SupplyUnit, example: SupplyUnit.KG })
  unit: SupplyUnit;

  @ApiProperty({ example: 25 })
  stock: number;

  @ApiProperty({ example: 10 })
  minStock: number;

  @ApiProperty({ example: 18.5 })
  averageCost: number;

  @ApiProperty({ example: 18.5 })
  lastCost: number;

  @ApiProperty({ example: '2026-01-15T12:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-15T12:00:00.000Z' })
  updatedAt: Date;

  @ApiProperty({ example: true })
  isActive: boolean;
}

export class SupplyOptionDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'Harina de maíz nixtamalizado' })
  name: string;

  @ApiProperty({ enum: SupplyUnit })
  unit: SupplyUnit;

  @ApiProperty({ example: 18.5 })
  averageCost: number;
}
