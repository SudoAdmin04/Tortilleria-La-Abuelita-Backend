import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BusinessModule } from '../business/business.module';
import { InventoryModule } from '../inventory/inventory.module';
import { Supplier } from '../suppliers/supplier.entity';
import { Supply } from '../supplies/supply.entity';
import { Transaction } from '../transactions/transaction.entity';
import { PurchaseItem } from './purchase-item.entity';
import { Purchase } from './purchase.entity';
import { PurchasesController } from './purchases.controller';
import { PurchasesService } from './purchases.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Purchase, PurchaseItem, Supplier, Supply, Transaction]),
    InventoryModule,
    BusinessModule,
  ],
  controllers: [PurchasesController],
  providers: [PurchasesService],
  exports: [PurchasesService],
})
export class PurchasesModule {}
