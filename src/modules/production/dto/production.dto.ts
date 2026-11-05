import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { PaginationDto } from '../../../common/pagination.dto';
import { ProductionStatus } from '../../../common/enums';

export class CreateProductionDto {
  @ApiProperty({ description: 'UUID del producto a producir.', format: 'uuid' })
  @IsUUID()
  productId: string;

  @ApiProperty({ description: 'Fecha de producción (YYYY-MM-DD).', example: '2026-01-15', format: 'date' })
  @IsDateString()
  date: string;

  @ApiProperty({
    description: 'Cantidad de producto a producir (en la unidad del producto).',
    example: 10,
    minimum: 0.001,
  })
  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  quantity: number;

  @ApiPropertyOptional({ description: 'Notas del lote.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class QueryProductionsDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Filtrar por producto.', format: 'uuid' })
  @IsOptional()
  @IsUUID()
  productId?: string;

  @ApiPropertyOptional({ description: 'Filtrar por estado.', enum: ProductionStatus })
  @IsOptional()
  @IsEnum(ProductionStatus)
  status?: ProductionStatus;

  @ApiPropertyOptional({ description: 'Fecha inicial inclusive (YYYY-MM-DD).', format: 'date' })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ description: 'Fecha final inclusive (YYYY-MM-DD).', format: 'date' })
  @IsOptional()
  @IsDateString()
  to?: string;
}

export class ProductionInputDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  supplyId: string;

  @ApiProperty({ example: 'Harina de maíz' })
  supplyName: string;

  @ApiProperty({ example: 'kg' })
  supplyUnit: string;

  @ApiProperty({ example: 9.5 })
  quantity: number;

  @ApiProperty({ example: 18.5 })
  unitCost: number;

  @ApiProperty({ example: 175.75 })
  totalCost: number;
}

export class ProductionResponseDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'b1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  productId: string;

  @ApiProperty({ example: 'Tortilla de maíz por kilo' })
  productName: string;

  @ApiProperty({ example: '2026-01-15' })
  date: string;

  @ApiProperty({ example: 10 })
  quantity: number;

  @ApiProperty({ example: 175.75 })
  totalCost: number;

  @ApiProperty({ example: 17.575 })
  unitCost: number;

  @ApiProperty({ enum: ProductionStatus, example: ProductionStatus.COMPLETED })
  status: ProductionStatus;

  @ApiProperty({ example: 'Lote matutino', nullable: true })
  notes: string | null;

  @ApiPropertyOptional({ type: [ProductionInputDto], description: 'Solo en el detalle.' })
  inputs?: ProductionInputDto[];

  @ApiProperty({ example: '2026-01-15T12:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-15T12:00:00.000Z' })
  updatedAt: Date;
}
