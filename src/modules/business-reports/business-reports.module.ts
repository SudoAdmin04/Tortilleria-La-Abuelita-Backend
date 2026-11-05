import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryModule } from '../inventory/inventory.module';
import { Production } from '../production/production.entity';
import { Purchase } from '../purchases/purchase.entity';
import { Sale } from '../sales/sale.entity';
import { Transaction } from '../transactions/transaction.entity';
import { BusinessReportsController } from './business-reports.controller';
import { BusinessReportsService } from './business-reports.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Sale, Purchase, Production, Transaction]),
    InventoryModule,
  ],
  controllers: [BusinessReportsController],
  providers: [BusinessReportsService],
  exports: [BusinessReportsService],
})
export class BusinessReportsModule {}
