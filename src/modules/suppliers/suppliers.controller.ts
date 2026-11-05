import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { ApiGlobalResponse } from '../../common/decorators/api-response.decorator';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { AuthUser, UsuarioActual } from '../../common/decorators/usuario-actual.decorator';
import {
  CreateSupplierDto,
  QuerySuppliersDto,
  SupplierResponseDto,
  UpdateSupplierDto,
} from './dto/supplier.dto';
import { SuppliersService } from './suppliers.service';

@ApiTags('suppliers')
@ApiBearerAuth()
@Controller('suppliers')
export class SuppliersController {
  constructor(private readonly service: SuppliersService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar proveedores',
    description: 'Devuelve todos los proveedores del negocio ordenados por nombre.',
  })
  @ResponseMessage('Proveedores obtenidos exitosamente')
  @ApiGlobalResponse({
    description: 'Lista de proveedores.',
    type: SupplierResponseDto,
    isArray: true,
    message: 'Proveedores obtenidos exitosamente',
  })
  findAll(@UsuarioActual() user: AuthUser) {
    return this.service.findAll(user.userId);
  }

  @Get('paginado')
  @ApiOperation({
    summary: 'Listar proveedores paginados',
    description: 'Página de proveedores con búsqueda por nombre y filtro por estado.',
  })
  @ResponseMessage('Proveedores obtenidos exitosamente')
  @ApiGlobalResponse({
    description: 'Página de proveedores.',
    type: SupplierResponseDto,
    isArray: true,
    message: 'Proveedores obtenidos exitosamente',
    paginated: true,
  })
  findAllPaginated(@UsuarioActual() user: AuthUser, @Query() query: QuerySuppliersDto) {
    return this.service.findAllPaginated(user.userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un proveedor' })
  @ApiParam({ name: 'id', description: 'UUID del proveedor.', format: 'uuid' })
  @ResponseMessage('Proveedor obtenido exitosamente')
  @ApiGlobalResponse({
    description: 'Proveedor encontrado.',
    type: SupplierResponseDto,
    message: 'Proveedor obtenido exitosamente',
  })
  findOne(@UsuarioActual() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(user.userId, id);
  }

  @Post()
  @ApiOperation({ summary: 'Crear un proveedor' })
  @ResponseMessage('Proveedor creado exitosamente')
  @ApiGlobalResponse({
    status: 201,
    description: 'Proveedor creado.',
    type: SupplierResponseDto,
    message: 'Proveedor creado exitosamente',
  })
  create(@UsuarioActual() user: AuthUser, @Body() dto: CreateSupplierDto) {
    return this.service.create(user.userId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un proveedor' })
  @ApiParam({ name: 'id', description: 'UUID del proveedor.', format: 'uuid' })
  @ResponseMessage('Proveedor actualizado exitosamente')
  @ApiGlobalResponse({
    description: 'Proveedor actualizado.',
    type: SupplierResponseDto,
    message: 'Proveedor actualizado exitosamente',
  })
  update(
    @UsuarioActual() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSupplierDto,
  ) {
    return this.service.update(user.userId, id, dto);
  }

  @Patch(':id/toggle-active')
  @ApiOperation({ summary: 'Activar o desactivar un proveedor' })
  @ApiParam({ name: 'id', description: 'UUID del proveedor.', format: 'uuid' })
  @ResponseMessage('Estado del proveedor actualizado exitosamente')
  @ApiGlobalResponse({
    description: 'Proveedor con estado actualizado.',
    type: SupplierResponseDto,
    message: 'Estado del proveedor actualizado exitosamente',
  })
  toggleActive(@UsuarioActual() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.toggleActive(user.userId, id);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Eliminar un proveedor',
    description: 'Solo se elimina si no tiene compras registradas; si tiene, desactívalo.',
  })
  @ApiParam({ name: 'id', description: 'UUID del proveedor.', format: 'uuid' })
  @ResponseMessage('Proveedor eliminado exitosamente')
  @ApiGlobalResponse({
    description: 'Proveedor eliminado.',
    message: 'Proveedor eliminado exitosamente',
  })
  remove(@UsuarioActual() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(user.userId, id);
  }
}
