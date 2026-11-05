import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiGlobalResponse } from '../../common/decorators/api-response.decorator';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { AuthUser, UsuarioActual } from '../../common/decorators/usuario-actual.decorator';
import { BusinessReportsService } from './business-reports.service';
import {
  BusinessDashboardResponseDto,
  BusinessReportQueryDto,
  ProfitLossReportResponseDto,
  PurchasesReportResponseDto,
  SalesReportResponseDto,
} from './dto/business-report.dto';

@ApiTags('business-reports')
@ApiBearerAuth()
@Controller('business/reports')
export class BusinessReportsController {
  constructor(private readonly service: BusinessReportsService) {}

  @Get('dashboard')
  @ApiOperation({
    summary: 'Dashboard operativo del negocio',
    description:
      'KPIs del periodo: ventas (ingreso, ticket promedio, costo de lo vendido, utilidad bruta), compras, producción, valuación actual del inventario, productos más vendidos y ventas por día. Sin fechas usa el mes actual.',
  })
  @ResponseMessage('Dashboard del negocio obtenido exitosamente')
  @ApiGlobalResponse({
    description: 'Resumen operativo con ventas, compras, producción e inventario.',
    type: BusinessDashboardResponseDto,
    message: 'Dashboard del negocio obtenido exitosamente',
  })
  dashboard(@UsuarioActual() user: AuthUser, @Query() query: BusinessReportQueryDto) {
    return this.service.dashboard(user.userId, query);
  }

  @Get('sales')
  @ApiOperation({
    summary: 'Reporte de ventas',
    description:
      'Totales del periodo con desglose diario, por producto (ingreso, costo y utilidad) y por forma de pago.',
  })
  @ResponseMessage('Reporte de ventas obtenido exitosamente')
  @ApiGlobalResponse({
    description: 'Ventas del periodo con desgloses.',
    type: SalesReportResponseDto,
    message: 'Reporte de ventas obtenido exitosamente',
  })
  sales(@UsuarioActual() user: AuthUser, @Query() query: BusinessReportQueryDto) {
    return this.service.salesReport(user.userId, query);
  }

  @Get('purchases')
  @ApiOperation({
    summary: 'Reporte de compras',
    description: 'Compras del periodo con desglose diario, por proveedor y por insumo.',
  })
  @ResponseMessage('Reporte de compras obtenido exitosamente')
  @ApiGlobalResponse({
    description: 'Compras del periodo con desgloses.',
    type: PurchasesReportResponseDto,
    message: 'Reporte de compras obtenido exitosamente',
  })
  purchases(@UsuarioActual() user: AuthUser, @Query() query: BusinessReportQueryDto) {
    return this.service.purchasesReport(user.userId, query);
  }

  @Get('profit-loss')
  @ApiOperation({
    summary: 'Estado de resultados (ingresos y egresos)',
    description:
      'Contrasta ventas, costo de lo vendido y utilidad bruta contra los ingresos y egresos reales del libro de transacciones del periodo.',
  })
  @ResponseMessage('Estado de resultados obtenido exitosamente')
  @ApiGlobalResponse({
    description: 'Ingresos, egresos y utilidad del periodo.',
    type: ProfitLossReportResponseDto,
    message: 'Estado de resultados obtenido exitosamente',
  })
  profitLoss(@UsuarioActual() user: AuthUser, @Query() query: BusinessReportQueryDto) {
    return this.service.profitLoss(user.userId, query);
  }
}
