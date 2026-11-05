import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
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
import { PaginationDto } from '../../../common/pagination.dto';
import { PaymentMethod, SaleStatus } from '../../../common/enums';

export class CreateSaleItemDto {
  @ApiProperty({ description: 'UUID del producto vendido.', format: 'uuid' })
  @IsUUID()
  productId: string;

  @ApiProperty({ description: 'Cantidad vendida (en la unidad del producto).', example: 2, minimum: 0.001 })
  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  quantity: number;

  @ApiPropertyOptional({
    description: 'Precio unitario. Si se omite se usa el precio actual del producto.',
    example: 24,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  unitPrice?: number;
}

export class CreateSaleDto {
  @ApiProperty({ description: 'Cuenta donde se recibe el dinero.', format: 'uuid' })
  @IsUUID()
  accountId: string;

  @ApiProperty({ description: 'Fecha de la venta (YYYY-MM-DD).', example: '2026-01-15', format: 'date' })
  @IsDateString()
  date: string;

  @ApiPropertyOptional({ description: 'Nombre del cliente (opcional).', example: 'Mostrador' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  customerName?: string;

  @ApiPropertyOptional({ description: 'Forma de pago.', enum: PaymentMethod, example: PaymentMethod.CASH })
  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @ApiPropertyOptional({
    description: 'Descuento total aplicado a la venta (monto).',
    example: 10,
    default: 0,
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  discount?: number;

  @ApiPropertyOptional({ description: 'Notas de la venta.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @ApiProperty({
    description: 'Productos vendidos. Cada renglón descuenta stock y guarda el costo de producción.',
    type: [CreateSaleItemDto],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateSaleItemDto)
  items: CreateSaleItemDto[];
}

export class QuerySalesDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Filtrar por estado.', enum: SaleStatus })
  @IsOptional()
  @IsEnum(SaleStatus)
  status?: SaleStatus;

  @ApiPropertyOptional({ description: 'Fecha inicial inclusive (YYYY-MM-DD).', format: 'date' })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ description: 'Fecha final inclusive (YYYY-MM-DD).', format: 'date' })
  @IsOptional()
  @IsDateString()
  to?: string;
}

export class SaleItemResponseDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'b1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  productId: string;

  @ApiProperty({ example: 'Tortilla de maíz por kilo' })
  productName: string;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiProperty({ example: 24 })
  unitPrice: number;

  @ApiProperty({ example: 14.5 })
  unitCost: number;

  @ApiProperty({ example: 48 })
  lineTotal: number;

  @ApiProperty({ example: 19 })
  lineProfit: number;
}

export class SaleResponseDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'c1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  accountId: string;

  @ApiProperty({ example: 'Caja chica' })
  accountName: string;

  @ApiProperty({ example: '2026-01-15' })
  date: string;

  @ApiProperty({ example: 'Mostrador', nullable: true })
  customerName: string | null;

  @ApiProperty({ example: 48 })
  subtotal: number;

  @ApiProperty({ example: 0 })
  discount: number;

  @ApiProperty({ example: 48 })
  total: number;

  @ApiProperty({ enum: SaleStatus, example: SaleStatus.COMPLETED })
  status: SaleStatus;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.CASH, nullable: true })
  paymentMethod: PaymentMethod | null;

  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', nullable: true })
  transactionId: string | null;

  @ApiProperty({ example: 'Venta del día', nullable: true })
  notes: string | null;

  @ApiProperty({ example: 29 })
  totalCost: number;

  @ApiProperty({ example: 19 })
  grossProfit: number;

  @ApiProperty({ type: [SaleItemResponseDto] })
  items: SaleItemResponseDto[];

  @ApiProperty({ example: '2026-01-15T12:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-15T12:00:00.000Z' })
  updatedAt: Date;
}
