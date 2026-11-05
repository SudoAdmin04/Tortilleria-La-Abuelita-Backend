import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryMovement } from '../inventory/inventory-movement.entity';
import { InventoryModule } from '../inventory/inventory.module';
import { ProductSupply } from '../products/product-supply.entity';
import { SuppliesController } from './supplies.controller';
import { SuppliesService } from './supplies.service';
import { Supply } from './supply.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Supply, InventoryMovement, ProductSupply]),
    InventoryModule,
  ],
  controllers: [SuppliesController],
  providers: [SuppliesService],
  exports: [SuppliesService],
})
export class SuppliesModule {}
