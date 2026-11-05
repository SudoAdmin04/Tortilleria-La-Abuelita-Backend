import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryMovement } from '../inventory/inventory-movement.entity';
import { InventoryModule } from '../inventory/inventory.module';
import { SaleItem } from '../sales/sale-item.entity';
import { Supply } from '../supplies/supply.entity';
import { ProductSupply } from './product-supply.entity';
import { Product } from './product.entity';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product, ProductSupply, Supply, InventoryMovement, SaleItem]),
    InventoryModule,
  ],
  controllers: [ProductsController],
  providers: [ProductsService],
  exports: [ProductsService],
})
export class ProductsModule {}
