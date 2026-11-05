import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SeedController } from './seed.controller';
import { SeedService } from './seed.service';
import { Account } from '../accounts/account.entity';
import { Budget } from '../budgets/budget.entity';
import { Category } from '../categories/category.entity';
import { Debt } from '../debts/debt.entity';
import { Notification } from '../notifications/notification.entity';
import { ProductionModule } from '../production/production.module';
import { ProductsModule } from '../products/products.module';
import { PurchasesModule } from '../purchases/purchases.module';
import { Role } from '../roles/role.entity';
import { RoleScreen } from '../role-screens/role-screen.entity';
import { SalesModule } from '../sales/sales.module';
import { SavingsGoal } from '../savings-goals/savings-goal.entity';
import { Screen } from '../screens/screen.entity';
import { SuppliersModule } from '../suppliers/suppliers.module';
import { SuppliesModule } from '../supplies/supplies.module';
import { Transaction } from '../transactions/transaction.entity';
import { User } from '../users/user.entity';

@Module({
  controllers: [SeedController],
  providers: [SeedService],
  imports: [
    TypeOrmModule.forFeature([
      Role,
      Screen,
      RoleScreen,
      User,
      Account,
      Category,
      Debt,
      Transaction,
      Budget,
      SavingsGoal,
      Notification,
    ]),
    // Servicios de negocio reutilizados para sembrar operación real
    // (movimientos de inventario y transacciones automáticas coherentes).
    SuppliersModule,
    SuppliesModule,
    ProductsModule,
    PurchasesModule,
    ProductionModule,
    SalesModule,
  ],
})
export class SeedModule {}
