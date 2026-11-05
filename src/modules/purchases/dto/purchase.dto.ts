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
import { PaymentMethod, PurchaseStatus } from '../../../common/enums';

export class CreatePurchaseItemDto {
  @ApiProperty({ description: 'UUID del insumo comprado.', format: 'uuid' })
  @IsUUID()
  supplyId: string;

  @ApiProperty({ description: 'Cantidad comprada (en la unidad del insumo).', example: 25, minimum: 0.001 })
  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  quantity: number;

  @ApiProperty({ description: 'Costo unitario de compra.', example: 18.5, minimum: 0 })
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  unitCost: number;
}

export class CreatePurchaseDto {
  @ApiProperty({ description: 'UUID del proveedor.', format: 'uuid' })
  @IsUUID()
  supplierId: string;

  @ApiProperty({ description: 'Cuenta desde la que se paga la compra.', format: 'uuid' })
  @IsUUID()
  accountId: string;

  @ApiProperty({ description: 'Fecha de la compra (YYYY-MM-DD).', example: '2026-01-15', format: 'date' })
  @IsDateString()
  date: string;

  @ApiPropertyOptional({ description: 'Número de factura o remisión.', example: 'FAC-00231' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  invoiceNumber?: string;

  @ApiPropertyOptional({ description: 'Forma de pago.', enum: PaymentMethod, example: PaymentMethod.CASH })
  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @ApiPropertyOptional({ description: 'Impuestos de la compra (monto).', example: 120, default: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  tax?: number;

  @ApiPropertyOptional({ description: 'Notas de la compra.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @ApiProperty({
    description: 'Renglones de la compra. Cada uno aumenta el stock y recalcula el costo promedio.',
    type: [CreatePurchaseItemDto],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreatePurchaseItemDto)
  items: CreatePurchaseItemDto[];
}

export class QueryPurchasesDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Filtrar por proveedor.', format: 'uuid' })
  @IsOptional()
  @IsUUID()
  supplierId?: string;

  @ApiPropertyOptional({ description: 'Filtrar por estado.', enum: PurchaseStatus })
  @IsOptional()
  @IsEnum(PurchaseStatus)
  status?: PurchaseStatus;

  @ApiPropertyOptional({ description: 'Fecha inicial inclusive (YYYY-MM-DD).', format: 'date' })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ description: 'Fecha final inclusive (YYYY-MM-DD).', format: 'date' })
  @IsOptional()
  @IsDateString()
  to?: string;
}

export class PurchaseItemResponseDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'b1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  supplyId: string;

  @ApiProperty({ example: 'Harina de maíz nixtamalizado' })
  supplyName: string;

  @ApiProperty({ example: 'kg' })
  supplyUnit: string;

  @ApiProperty({ example: 25 })
  quantity: number;

  @ApiProperty({ example: 18.5 })
  unitCost: number;

  @ApiProperty({ example: 462.5 })
  lineTotal: number;
}

export class PurchaseResponseDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'b1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  supplierId: string;

  @ApiProperty({ example: 'Harinas del Norte' })
  supplierName: string;

  @ApiProperty({ example: 'c1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  accountId: string;

  @ApiProperty({ example: 'Caja chica' })
  accountName: string;

  @ApiProperty({ example: 'FAC-00231', nullable: true })
  invoiceNumber: string | null;

  @ApiProperty({ example: '2026-01-15' })
  date: string;

  @ApiProperty({ example: 462.5 })
  subtotal: number;

  @ApiProperty({ example: 74 })
  tax: number;

  @ApiProperty({ example: 536.5 })
  total: number;

  @ApiProperty({ enum: PurchaseStatus, example: PurchaseStatus.RECEIVED })
  status: PurchaseStatus;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.CASH, nullable: true })
  paymentMethod: PaymentMethod | null;

  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', nullable: true })
  transactionId: string | null;

  @ApiProperty({ example: 'Compra semanal', nullable: true })
  notes: string | null;

  @ApiProperty({ type: [PurchaseItemResponseDto] })
  items: PurchaseItemResponseDto[];

  @ApiProperty({ example: '2026-01-15T12:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-15T12:00:00.000Z' })
  updatedAt: Date;
}
