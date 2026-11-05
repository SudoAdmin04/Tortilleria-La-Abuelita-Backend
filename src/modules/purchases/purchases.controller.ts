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
import { CreatePurchaseDto, PurchaseResponseDto, QueryPurchasesDto } from './dto/purchase.dto';
import { PurchasesService } from './purchases.service';

@ApiTags('purchases')
@ApiBearerAuth()
@Controller('purchases')
export class PurchasesController {
  constructor(private readonly service: PurchasesService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar compras',
    description:
      'Compras registradas con proveedor, renglones y totales. Filtra por proveedor, estado y rango de fechas.',
  })
  @ResponseMessage('Compras obtenidas exitosamente')
  @ApiGlobalResponse({
    description: 'Página de compras.',
    type: PurchaseResponseDto,
    isArray: true,
    message: 'Compras obtenidas exitosamente',
    pagePaginated: true,
  })
  findAll(@UsuarioActual() user: AuthUser, @Query() query: QueryPurchasesDto) {
    return this.service.findAllPaginated(user.userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener una compra con sus renglones' })
  @ApiParam({ name: 'id', description: 'UUID de la compra.', format: 'uuid' })
  @ResponseMessage('Compra obtenida exitosamente')
  @ApiGlobalResponse({
    description: 'Compra encontrada.',
    type: PurchaseResponseDto,
    message: 'Compra obtenida exitosamente',
  })
  findOne(@UsuarioActual() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(user.userId, id);
  }

  @Post()
  @ApiOperation({
    summary: 'Registrar una compra de insumos',
    description:
      'En una sola transacción: aumenta el stock de cada insumo, recalcula su costo promedio, registra el egreso en la cuenta indicada y guarda el vínculo con la transacción.',
  })
  @ResponseMessage('Compra registrada exitosamente')
  @ApiGlobalResponse({
    status: 201,
    description: 'Compra registrada con inventario y egreso.',
    type: PurchaseResponseDto,
    message: 'Compra registrada exitosamente',
  })
  create(@UsuarioActual() user: AuthUser, @Body() dto: CreatePurchaseDto) {
    return this.service.create(user.userId, dto);
  }

  @Patch(':id/cancel')
  @ApiOperation({
    summary: 'Cancelar una compra',
    description:
      'Revierte el stock de los insumos y elimina el egreso generado. Falla si el stock ya no alcanza para revertir.',
  })
  @ApiParam({ name: 'id', description: 'UUID de la compra.', format: 'uuid' })
  @ResponseMessage('Compra cancelada exitosamente')
  @ApiGlobalResponse({
    description: 'Compra cancelada con inventario y egreso revertidos.',
    type: PurchaseResponseDto,
    message: 'Compra cancelada exitosamente',
  })
  cancel(@UsuarioActual() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.cancel(user.userId, id);
  }
}
