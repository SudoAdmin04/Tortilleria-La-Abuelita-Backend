import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account } from '../accounts/account.entity';
import { Category } from '../categories/category.entity';
import { Transaction } from '../transactions/transaction.entity';
import { BusinessFinanceService } from './business-finance.service';

@Module({
  imports: [TypeOrmModule.forFeature([Account, Category, Transaction])],
  providers: [BusinessFinanceService],
  exports: [BusinessFinanceService],
})
export class BusinessModule {}
