import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiGlobalResponse } from '../../common/decorators/api-response.decorator';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { AuthUser, UsuarioActual } from '../../common/decorators/usuario-actual.decorator';
import {
  AdjustInventoryDto,
  InventoryMovementResponseDto,
  InventorySummaryDto,
  LowStockItemDto,
  QueryInventoryMovementsDto,
} from './dto/inventory.dto';
import { InventoryService } from './inventory.service';

@ApiTags('inventory')
@ApiBearerAuth()
@Controller('inventory')
export class InventoryController {
  constructor(private readonly service: InventoryService) {}

  @Get('summary')
  @ApiOperation({
    summary: 'Resumen y valuación del inventario',
    description:
      'Valúa insumos al costo promedio y productos al costo de producción. Incluye conteos y artículos bajo mínimo.',
  })
  @ResponseMessage('Resumen de inventario obtenido exitosamente')
  @ApiGlobalResponse({
    description: 'Valuación, conteos y alertas de stock.',
    type: InventorySummaryDto,
    message: 'Resumen de inventario obtenido exitosamente',
  })
  summary(@UsuarioActual() user: AuthUser) {
    return this.service.summary(user.userId);
  }

  @Get('low-stock')
  @ApiOperation({
    summary: 'Artículos bajo stock mínimo',
    description: 'Insumos y productos cuyo stock actual es menor o igual al mínimo configurado.',
  })
  @ResponseMessage('Alertas de stock obtenidas exitosamente')
  @ApiGlobalResponse({
    description: 'Lista de artículos bajo mínimo.',
    type: LowStockItemDto,
    isArray: true,
    message: 'Alertas de stock obtenidas exitosamente',
  })
  lowStock(@UsuarioActual() user: AuthUser) {
    return this.service.lowStock(user.userId);
  }

  @Get('movements')
  @ApiOperation({
    summary: 'Kardex de inventario',
    description:
      'Movimientos de insumos y productos con stock antes/después, filtros por artículo, tipo, origen y fechas.',
  })
  @ResponseMessage('Movimientos de inventario obtenidos exitosamente')
  @ApiGlobalResponse({
    description: 'Página del kardex.',
    type: InventoryMovementResponseDto,
    message: 'Movimientos de inventario obtenidos exitosamente',
    pagePaginated: true,
  })
  movements(@UsuarioActual() user: AuthUser, @Query() query: QueryInventoryMovementsDto) {
    return this.service.findMovements(user.userId, query);
  }

  @Post('adjustments')
  @ApiOperation({
    summary: 'Registrar un ajuste de inventario',
    description:
      'Ajusta entradas/salidas manuales, mermas o devoluciones. Queda registrado en el kardex y actualiza el stock.',
  })
  @ResponseMessage('Ajuste de inventario registrado exitosamente')
  @ApiGlobalResponse({
    status: 201,
    description: 'Movimiento de ajuste creado.',
    type: InventoryMovementResponseDto,
    message: 'Ajuste de inventario registrado exitosamente',
  })
  adjust(@UsuarioActual() user: AuthUser, @Body() dto: AdjustInventoryDto) {
    return this.service.adjust(user.userId, dto);
  }
}
