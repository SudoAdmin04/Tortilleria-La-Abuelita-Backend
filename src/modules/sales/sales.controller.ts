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
import { CreateSaleDto, QuerySalesDto, SaleResponseDto } from './dto/sale.dto';
import { SalesService } from './sales.service';

@ApiTags('sales')
@ApiBearerAuth()
@Controller('sales')
export class SalesController {
  constructor(private readonly service: SalesService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar ventas',
    description: 'Ventas con renglones, costo de lo vendido y margen bruto. Filtra por estado y fechas.',
  })
  @ResponseMessage('Ventas obtenidas exitosamente')
  @ApiGlobalResponse({
    description: 'Página de ventas.',
    type: SaleResponseDto,
    isArray: true,
    message: 'Ventas obtenidas exitosamente',
    pagePaginated: true,
  })
  findAll(@UsuarioActual() user: AuthUser, @Query() query: QuerySalesDto) {
    return this.service.findAllPaginated(user.userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener una venta con sus renglones' })
  @ApiParam({ name: 'id', description: 'UUID de la venta.', format: 'uuid' })
  @ResponseMessage('Venta obtenida exitosamente')
  @ApiGlobalResponse({
    description: 'Venta encontrada.',
    type: SaleResponseDto,
    message: 'Venta obtenida exitosamente',
  })
  findOne(@UsuarioActual() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(user.userId, id);
  }

  @Post()
  @ApiOperation({
    summary: 'Registrar una venta',
    description:
      'En una sola transacción: valida y descuenta stock de cada producto, guarda el costo de producción como snapshot y registra el ingreso en la cuenta indicada.',
  })
  @ResponseMessage('Venta registrada exitosamente')
  @ApiGlobalResponse({
    status: 201,
    description: 'Venta registrada con inventario e ingreso.',
    type: SaleResponseDto,
    message: 'Venta registrada exitosamente',
  })
  create(@UsuarioActual() user: AuthUser, @Body() dto: CreateSaleDto) {
    return this.service.create(user.userId, dto);
  }

  @Patch(':id/cancel')
  @ApiOperation({
    summary: 'Cancelar una venta',
    description: 'Devuelve el stock de los productos y elimina el ingreso generado.',
  })
  @ApiParam({ name: 'id', description: 'UUID de la venta.', format: 'uuid' })
  @ResponseMessage('Venta cancelada exitosamente')
  @ApiGlobalResponse({
    description: 'Venta cancelada con inventario e ingreso revertidos.',
    type: SaleResponseDto,
    message: 'Venta cancelada exitosamente',
  })
  cancel(@UsuarioActual() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.cancel(user.userId, id);
  }
}
