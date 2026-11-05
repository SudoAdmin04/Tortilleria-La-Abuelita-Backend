import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager, IsNull } from 'typeorm';
import { CategoryKind, PaymentMethod, TransactionStatus, TransactionType } from '../../common/enums';
import { Account } from '../accounts/account.entity';
import { Category } from '../categories/category.entity';
import { Transaction } from '../transactions/transaction.entity';
import { BUSINESS_CATEGORIES } from './business.constants';

export interface AutoTransactionInput {
  type: TransactionType.INCOME | TransactionType.EXPENSE;
  accountId: string;
  amount: number;
  date: string;
  concept: string;
  categoryId?: string | null;
  /** Nombre de la categoría raíz que se crea/usa si no se envía `categoryId`. */
  categoryName?: string;
  description?: string | null;
  paymentMethod?: PaymentMethod | null;
  reference?: string | null;
}

/**
 * Puente entre las operaciones del negocio (ventas/compras) y la contabilidad.
 *
 * Toda venta genera un ingreso y toda compra genera un egreso. La transacción
 * se crea dentro de la misma transacción de base de datos que mueve inventario,
 * para que nunca queden movimientos de dinero sin stock (o viceversa).
 */
@Injectable()
export class BusinessFinanceService {
  async createAutoTransaction(
    manager: EntityManager,
    userId: string,
    input: AutoTransactionInput,
  ): Promise<Transaction> {
    const account = await manager.getRepository(Account).findOne({
      where: { id: input.accountId, userId },
    });
    if (!account) throw new NotFoundException('Cuenta no encontrada');

    const expectedKind =
      input.type === TransactionType.INCOME ? CategoryKind.INCOME : CategoryKind.EXPENSE;
    const categoryId = await this.resolveCategoryId(manager, userId, expectedKind, input);

    const status = TransactionStatus.RECONCILED;
    const transaction = manager.getRepository(Transaction).create({
      userId,
      accountId: input.accountId,
      categoryId,
      type: input.type,
      amount: input.amount,
      date: input.date,
      concept: input.concept,
      description: input.description ?? null,
      paymentMethod: input.paymentMethod ?? null,
      status,
      reconciledAt: new Date(),
      reference: input.reference ?? null,
    });

    return manager.getRepository(Transaction).save(transaction);
  }

  private async resolveCategoryId(
    manager: EntityManager,
    userId: string,
    expectedKind: CategoryKind,
    input: AutoTransactionInput,
  ): Promise<string> {
    const repo = manager.getRepository(Category);

    if (input.categoryId) {
      const category = await repo.findOne({ where: { id: input.categoryId, userId } });
      if (!category) throw new NotFoundException('Categoría no encontrada');
      if (category.kind !== expectedKind) {
        throw new BadRequestException('La categoría no corresponde al tipo de movimiento');
      }
      return category.id;
    }

    const name =
      input.categoryName ??
      (expectedKind === CategoryKind.INCOME
        ? BUSINESS_CATEGORIES.SALES
        : BUSINESS_CATEGORIES.INVENTORY_PURCHASES);

    const existing = await repo.findOne({
      where: { userId, name, kind: expectedKind, parentId: IsNull() },
    });
    if (existing) return existing.id;

    const created = await repo.save(
      repo.create({
        userId,
        name,
        kind: expectedKind,
        parentId: null,
        icon: expectedKind === CategoryKind.INCOME ? 'point_of_sale' : 'shopping_cart',
        color: expectedKind === CategoryKind.INCOME ? '#10b981' : '#f97316',
        sortOrder: 0,
        isActive: true,
      }),
    );
    return created.id;
  }
}
