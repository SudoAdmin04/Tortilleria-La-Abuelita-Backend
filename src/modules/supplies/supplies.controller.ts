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
  CreateSupplyDto,
  QuerySuppliesDto,
  SupplyResponseDto,
  UpdateSupplyDto,
} from './dto/supply.dto';
import { SuppliesService } from './supplies.service';

@ApiTags('supplies')
@ApiBearerAuth()
@Controller('supplies')
export class SuppliesController {
  constructor(private readonly service: SuppliesService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar insumos',
    description: 'Catálogo de insumos con stock actual y costo promedio.',
  })
  @ResponseMessage('Insumos obtenidos exitosamente')
  @ApiGlobalResponse({
    description: 'Lista de insumos.',
    type: SupplyResponseDto,
    isArray: true,
    message: 'Insumos obtenidos exitosamente',
  })
  findAll(@UsuarioActual() user: AuthUser) {
    return this.service.findAll(user.userId);
  }

  @Get('paginado')
  @ApiOperation({
    summary: 'Listar insumos paginados',
    description: 'Búsqueda por nombre, filtro por estado y filtro de stock bajo.',
  })
  @ResponseMessage('Insumos obtenidos exitosamente')
  @ApiGlobalResponse({
    description: 'Página de insumos.',
    type: SupplyResponseDto,
    isArray: true,
    message: 'Insumos obtenidos exitosamente',
    paginated: true,
  })
  findAllPaginated(@UsuarioActual() user: AuthUser, @Query() query: QuerySuppliesDto) {
    return this.service.findAllPaginated(user.userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un insumo' })
  @ApiParam({ name: 'id', description: 'UUID del insumo.', format: 'uuid' })
  @ResponseMessage('Insumo obtenido exitosamente')
  @ApiGlobalResponse({
    description: 'Insumo encontrado.',
    type: SupplyResponseDto,
    message: 'Insumo obtenido exitosamente',
  })
  findOne(@UsuarioActual() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(user.userId, id);
  }

  @Post()
  @ApiOperation({
    summary: 'Crear un insumo',
    description:
      'Crea el insumo y, si envías `initialStock`, registra la entrada inicial en el kardex.',
  })
  @ResponseMessage('Insumo creado exitosamente')
  @ApiGlobalResponse({
    status: 201,
    description: 'Insumo creado.',
    type: SupplyResponseDto,
    message: 'Insumo creado exitosamente',
  })
  create(@UsuarioActual() user: AuthUser, @Body() dto: CreateSupplyDto) {
    return this.service.create(user.userId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un insumo' })
  @ApiParam({ name: 'id', description: 'UUID del insumo.', format: 'uuid' })
  @ResponseMessage('Insumo actualizado exitosamente')
  @ApiGlobalResponse({
    description: 'Insumo actualizado.',
    type: SupplyResponseDto,
    message: 'Insumo actualizado exitosamente',
  })
  update(
    @UsuarioActual() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSupplyDto,
  ) {
    return this.service.update(user.userId, id, dto);
  }

  @Patch(':id/toggle-active')
  @ApiOperation({ summary: 'Activar o desactivar un insumo' })
  @ApiParam({ name: 'id', description: 'UUID del insumo.', format: 'uuid' })
  @ResponseMessage('Estado del insumo actualizado exitosamente')
  @ApiGlobalResponse({
    description: 'Insumo con estado actualizado.',
    type: SupplyResponseDto,
    message: 'Estado del insumo actualizado exitosamente',
  })
  toggleActive(@UsuarioActual() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.toggleActive(user.userId, id);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Eliminar un insumo',
    description: 'Solo si no tiene movimientos ni recetas asociadas; si tiene, desactívalo.',
  })
  @ApiParam({ name: 'id', description: 'UUID del insumo.', format: 'uuid' })
  @ResponseMessage('Insumo eliminado exitosamente')
  @ApiGlobalResponse({
    description: 'Insumo eliminado.',
    message: 'Insumo eliminado exitosamente',
  })
  remove(@UsuarioActual() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(user.userId, id);
  }
}
