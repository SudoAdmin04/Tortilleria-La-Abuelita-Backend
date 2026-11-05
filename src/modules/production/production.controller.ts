import {
  Body,
  Controller,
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
  CreateProductionDto,
  ProductionResponseDto,
  QueryProductionsDto,
} from './dto/production.dto';
import { ProductionService } from './production.service';

@ApiTags('production')
@ApiBearerAuth()
@Controller('production')
export class ProductionController {
  constructor(private readonly service: ProductionService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar lotes de producción',
    description: 'Lotes con producto, cantidad, costo total y costo unitario resultante.',
  })
  @ResponseMessage('Producciones obtenidas exitosamente')
  @ApiGlobalResponse({
    description: 'Página de producciones.',
    type: ProductionResponseDto,
    isArray: true,
    message: 'Producciones obtenidas exitosamente',
    pagePaginated: true,
  })
  findAll(@UsuarioActual() user: AuthUser, @Query() query: QueryProductionsDto) {
    return this.service.findAllPaginated(user.userId, query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Obtener un lote de producción',
    description: 'Incluye los insumos consumidos con su costo unitario y total.',
  })
  @ApiParam({ name: 'id', description: 'UUID de la producción.', format: 'uuid' })
  @ResponseMessage('Producción obtenida exitosamente')
  @ApiGlobalResponse({
    description: 'Producción con sus insumos.',
    type: ProductionResponseDto,
    message: 'Producción obtenida exitosamente',
  })
  findOne(@UsuarioActual() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(user.userId, id);
  }

  @Post()
  @ApiOperation({
    summary: 'Registrar producción',
    description:
      'Consume los insumos según la receta, calcula el costo del lote y da entrada al producto terminado actualizando su costo unitario.',
  })
  @ResponseMessage('Producción registrada exitosamente')
  @ApiGlobalResponse({
    status: 201,
    description: 'Producción registrada con movimientos de inventario.',
    type: ProductionResponseDto,
    message: 'Producción registrada exitosamente',
  })
  create(@UsuarioActual() user: AuthUser, @Body() dto: CreateProductionDto) {
    return this.service.create(user.userId, dto);
  }

  @Patch(':id/cancel')
  @ApiOperation({
    summary: 'Cancelar producción',
    description:
      'Devuelve los insumos consumidos y retira el producto terminado. Falla si ya no hay stock suficiente del producto.',
  })
  @ApiParam({ name: 'id', description: 'UUID de la producción.', format: 'uuid' })
  @ResponseMessage('Producción cancelada exitosamente')
  @ApiGlobalResponse({
    description: 'Producción cancelada con movimientos revertidos.',
    type: ProductionResponseDto,
    message: 'Producción cancelada exitosamente',
  })
  cancel(@UsuarioActual() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.cancel(user.userId, id);
  }
}
