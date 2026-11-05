import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { ProductUnit } from '../../../common/enums';

export class RecipeItemDto {
  @ApiProperty({ description: 'UUID del insumo.', format: 'uuid' })
  @IsUUID()
  supplyId: string;

  @ApiProperty({
    description: 'Cantidad de insumo por una unidad de producto (en la unidad del insumo).',
    example: 0.95,
    minimum: 0.001,
  })
  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  quantity: number;
}

export class CreateProductDto {
  @ApiProperty({ description: 'Nombre del producto.', example: 'Tortilla de maíz por kilo' })
  @IsString()
  @MaxLength(160)
  name: string;

  @ApiPropertyOptional({ description: 'Código interno o SKU.', example: 'TOR-KG' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  sku?: string;

  @ApiProperty({ description: 'Unidad de venta.', enum: ProductUnit, example: ProductUnit.KG })
  @IsEnum(ProductUnit)
  unit: ProductUnit;

  @ApiProperty({ description: 'Precio de venta por unidad.', example: 24 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price: number;

  @ApiPropertyOptional({ description: 'Stock mínimo para alertas.', example: 5, default: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  minStock?: number;

  @ApiPropertyOptional({ description: 'Stock inicial (crea movimiento de inventario).', example: 10 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  initialStock?: number;

  @ApiPropertyOptional({ description: 'Costo unitario inicial (si no usas receta).', example: 14.5 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  cost?: number;

  @ApiPropertyOptional({ description: 'Descripción del producto.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({
    description: 'Receta inicial: insumos consumidos por unidad producida.',
    type: [RecipeItemDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RecipeItemDto)
  recipe?: RecipeItemDto[];
}

export class UpdateProductDto extends PartialType(CreateProductDto) {
  @ApiPropertyOptional({ description: 'Activar o desactivar el producto.', example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class SetRecipeDto {
  @ApiProperty({
    description: 'Receta completa. Reemplaza la anterior. Puede ir vacía para quitarla.',
    type: [RecipeItemDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RecipeItemDto)
  items: RecipeItemDto[];
}

export class QueryProductsDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filtrar por estado.', example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Solo productos en o bajo el mínimo.', example: true })
  @IsOptional()
  @IsBoolean()
  lowStock?: boolean;
}

export class RecipeResponseDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'b1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  supplyId: string;

  @ApiProperty({ example: 'Harina de maíz' })
  supplyName: string;

  @ApiProperty({ example: 'kg' })
  supplyUnit: string;

  @ApiProperty({ example: 0.95 })
  quantity: number;

  @ApiProperty({ example: 18.5 })
  unitCost: number;

  @ApiProperty({ example: 17.575 })
  lineCost: number;
}

export class ProductResponseDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'Tortilla de maíz por kilo' })
  name: string;

  @ApiProperty({ example: 'TOR-KG', nullable: true })
  sku: string | null;

  @ApiProperty({ enum: ProductUnit, example: ProductUnit.KG })
  unit: ProductUnit;

  @ApiProperty({ example: 24 })
  price: number;

  @ApiProperty({ example: 14.5 })
  cost: number;

  @ApiProperty({ example: 10 })
  stock: number;

  @ApiProperty({ example: 5 })
  minStock: number;

  @ApiProperty({ example: 48 })
  margin: number;

  @ApiProperty({ example: 66.67 })
  marginPercent: number;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ type: [RecipeResponseDto] })
  recipe: RecipeResponseDto[];

  @ApiProperty({ example: '2026-01-15T12:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-15T12:00:00.000Z' })
  updatedAt: Date;
}
