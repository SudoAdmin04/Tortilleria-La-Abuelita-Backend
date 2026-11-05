import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class CreateSupplierDto {
  @ApiProperty({ description: 'Nombre o razón social del proveedor.', example: 'Harinas del Norte' })
  @IsString()
  @MaxLength(120)
  name: string;

  @ApiPropertyOptional({ description: 'Persona de contacto.', example: 'Laura Méndez' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  contactName?: string;

  @ApiPropertyOptional({ description: 'Teléfono de contacto.', example: '8181234567' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @ApiPropertyOptional({ description: 'Correo de contacto.', example: 'ventas@harinasdelnorte.mx' })
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @ApiPropertyOptional({ description: 'Dirección.', example: 'Av. Central 123, Monterrey' })
  @IsOptional()
  @IsString()
  @MaxLength(250)
  address?: string;

  @ApiPropertyOptional({ description: 'Notas internas.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class UpdateSupplierDto extends PartialType(CreateSupplierDto) {
  @ApiPropertyOptional({ description: 'Activar o desactivar el proveedor.', example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class QuerySuppliersDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filtrar por estado.', example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class SupplierResponseDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'Harinas del Norte' })
  name: string;

  @ApiProperty({ example: 'Laura Méndez', nullable: true })
  contactName: string | null;

  @ApiProperty({ example: '8181234567', nullable: true })
  phone: string | null;

  @ApiProperty({ example: 'ventas@harinasdelnorte.mx', nullable: true })
  email: string | null;

  @ApiProperty({ example: 'Av. Central 123, Monterrey', nullable: true })
  address: string | null;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ example: '2026-01-15T12:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-15T12:00:00.000Z' })
  updatedAt: Date;
}
