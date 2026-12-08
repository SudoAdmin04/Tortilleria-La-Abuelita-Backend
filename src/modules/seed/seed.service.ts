import { Injectable } from '@nestjs/common';
import { DataSource, IsNull } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { CategoryKind, DebtStatus, TransactionStatus, TransactionType } from '../../common/enums';
import { Account } from '../accounts/account.entity';
import { Budget } from '../budgets/budget.entity';
import { BudgetAdjustment } from '../budgets/budget-adjustment.entity';
import { BudgetCalendarEvent } from '../budgets/calendar/budget-calendar-event.entity';
import { Category } from '../categories/category.entity';
import { Debt } from '../debts/debt.entity';
import { Notification } from '../notifications/notification.entity';
import { Production } from '../production/production.entity';
import { ProductionService } from '../production/production.service';
import { Product } from '../products/product.entity';
import { ProductsService } from '../products/products.service';
import { Purchase } from '../purchases/purchase.entity';
import { PurchasesService } from '../purchases/purchases.service';
import { Role } from '../roles/role.entity';
import { RoleScreen } from '../role-screens/role-screen.entity';
import { Sale } from '../sales/sale.entity';
import { SalesService } from '../sales/sales.service';
import { SavingsGoal } from '../savings-goals/savings-goal.entity';
import { Screen } from '../screens/screen.entity';
import { Supplier } from '../suppliers/supplier.entity';
import { SuppliersService } from '../suppliers/suppliers.service';
import { Supply } from '../supplies/supply.entity';
import { SuppliesService } from '../supplies/supplies.service';
import { Transaction } from '../transactions/transaction.entity';
import { User } from '../users/user.entity';
import {
  ajustesPresupuesto,
  categorias,
  compras,
  cuentas,
  DEMO_USER_REF,
  deudas,
  eventosCalendario,
  insumos,
  metasAhorro,
  notificaciones,
  permisos,
  presupuestos,
  producciones,
  productos,
  proveedores,
  roles,
  screens,
  transacciones,
  usuarios,
  ventas,
  type SeedProduction,
  type SeedPurchase,
  type SeedSale,
} from './data/inicio';

type SeedOperation =
  | { kind: 'purchase'; date: string; data: SeedPurchase }
  | { kind: 'production'; date: string; data: SeedProduction }
  | { kind: 'sale'; date: string; data: SeedSale };

const OPERATION_ORDER: Record<SeedOperation['kind'], number> = {
  // En una misma fecha: primero surtimos insumos, luego producimos y al final vendemos.
  purchase: 0,
  production: 1,
  sale: 2,
};

/**
 * Seed idempotente del ambiente de prueba de la tortillería.
 *
 * Orden (respeta FKs y reglas de negocio):
 * 1. roles -> 2. screens -> 3. users -> 4. role_screens
 * 5. accounts -> 6. categories -> 7. debts -> 8. transactions
 * 9. budgets -> 10. budget_adjustments -> 11. budget_calendar_events
 * 12. savings_goals -> 13. notifications
 * 14. suppliers -> 15. supplies -> 16. products (+ recetas)
 * 17. compras / producción / ventas de noviembre y diciembre de 2026, intercaladas por fecha
 *     para que el kardex y los saldos de inventario sean coherentes.
 *
 * No hace TRUNCATE: es re-ejecutable y no borra datos. Los catálogos y la
 * operación de ejemplo pertenecen al usuario demo (`DEMO_USER_REF`).
 */
@Injectable()
export class SeedService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly suppliersService: SuppliersService,
    private readonly suppliesService: SuppliesService,
    private readonly productsService: ProductsService,
    private readonly purchasesService: PurchasesService,
    private readonly productionService: ProductionService,
    private readonly salesService: SalesService,
  ) {}

  async executeSeed(includeDemoData = true) {
    const summary = await this.insertSeed(includeDemoData);
    return { message: 'Semilla creada', ...summary };
  }

  private async insertSeed(includeDemoData: boolean) {
    const roleRepo = this.dataSource.getRepository(Role);
    const screenRepo = this.dataSource.getRepository(Screen);
    const roleScreenRepo = this.dataSource.getRepository(RoleScreen);
    const userRepo = this.dataSource.getRepository(User);
    const accountRepo = this.dataSource.getRepository(Account);
    const categoryRepo = this.dataSource.getRepository(Category);
    const debtRepo = this.dataSource.getRepository(Debt);
    const txRepo = this.dataSource.getRepository(Transaction);
    const budgetRepo = this.dataSource.getRepository(Budget);
    const adjustmentRepo = this.dataSource.getRepository(BudgetAdjustment);
    const calendarRepo = this.dataSource.getRepository(BudgetCalendarEvent);
    const goalRepo = this.dataSource.getRepository(SavingsGoal);
    const notifRepo = this.dataSource.getRepository(Notification);

    const created = {
      roles: 0,
      screens: 0,
      users: 0,
      permissions: 0,
      accounts: 0,
      categories: 0,
      debts: 0,
      transactions: 0,
      budgets: 0,
      adjustments: 0,
      calendarEvents: 0,
      goals: 0,
      notifications: 0,
      suppliers: 0,
      supplies: 0,
      products: 0,
      purchases: 0,
      productions: 0,
      sales: 0,
    };

    // ---- 1. Roles (por name) ----
    const roleIdByRef: Record<number, number> = {};
    for (let i = 0; i < roles.length; i++) {
      const r = roles[i];
      let role = await roleRepo.findOne({ where: { name: r.name } });
      if (!role) {
        role = await roleRepo.save(
          roleRepo.create({
            name: r.name,
            description: r.description ?? null,
            isAdmin: r.isAdmin ?? false,
            isActive: r.isActive ?? true,
          }),
        );
        created.roles++;
      }
      roleIdByRef[i + 1] = role.id;
    }

    // ---- 2. Screens (por name; padres antes que hijas) ----
    const screenIdByRef: Record<number, number> = {};
    for (let i = 0; i < screens.length; i++) {
      const s = screens[i];
      if (s.parentRef && !screenIdByRef[s.parentRef]) {
        throw new Error(`parentRef inválido ${s.parentRef} para pantalla '${s.name}': el padre debe ir antes en el arreglo`);
      }
      let screen = await screenRepo.findOne({ where: { name: s.name } });
      if (!screen && s.name === 'Reportes') {
        // Renombra la pantalla legacy '/analiticas' en sitio: conserva id y permisos existentes.
        const legacy = await screenRepo.findOne({ where: { path: '/analiticas' } });
        if (legacy) {
          legacy.name = s.name;
          screen = legacy;
        }
      }
      if (!screen) {
        // `parentId` es un @RelationId (solo lectura): para persistir el FK hay
        // que asignar la relación `parent`, no el id directamente.
        const parent = s.parentRef
          ? ({ id: screenIdByRef[s.parentRef] } as Screen)
          : null;
        screen = await screenRepo.save(
          screenRepo.create({
            name: s.name,
            path: s.path ?? null,
            icon: s.icon ?? null,
            order: s.order ?? 0,
            module: s.module ?? null,
            parent,
            isActive: s.isActive ?? true,
          }),
        );
        created.screens++;
      } else {
        // Mantiene path/icon/order/module/parent alineados si la plantilla cambia.
        const parentId = s.parentRef ? screenIdByRef[s.parentRef] : null;
        const patch = {
          path: s.path ?? null,
          icon: s.icon ?? null,
          order: s.order ?? 0,
          module: s.module ?? null,
        };
        const parentChanged = screen.parentId !== parentId;
        if (
          parentChanged ||
          screen.path !== patch.path ||
          screen.icon !== patch.icon ||
          screen.order !== patch.order ||
          screen.module !== patch.module
        ) {
          Object.assign(screen, patch);
          if (parentChanged) {
            screen.parent = parentId ? ({ id: parentId } as Screen) : null;
          }
          await screenRepo.save(screen);
        }
      }
      screenIdByRef[i + 1] = screen.id;
    }

    // ---- 3. Usuarios (por email) ----
    const userIdByRef: Record<number, string> = {};
    for (let i = 0; i < usuarios.length; i++) {
      const u = usuarios[i];
      // Sin data demo no hace falta crear la cuenta de pruebas.
      if (i + 1 === DEMO_USER_REF && !includeDemoData) continue;

      const roleId = roleIdByRef[u.rolRef];
      if (!roleId) throw new Error(`rolRef inválido ${u.rolRef} para '${u.email}'`);
      const email = u.email.toLowerCase();
      let user = await userRepo.findOne({ where: { email } });
      if (!user) {
        user = await userRepo.save(
          userRepo.create({
            email,
            passwordHash: await bcrypt.hash(u.password, 12),
            name: u.name,
            currency: u.currency ?? 'MXN',
            timezone: u.timezone ?? 'America/Monterrey',
            isActive: true,
            roleId,
          }),
        );
        created.users++;
      } else if (user.roleId !== roleId) {
        user.roleId = roleId;
        await userRepo.save(user);
      }
      userIdByRef[i + 1] = user.id;
    }

    // ---- 4. Permisos rol-pantalla ----
    for (const entry of permisos) {
      const roleId = roleIdByRef[entry.rolRef];
      if (!roleId) throw new Error(`rolRef inválido ${entry.rolRef} en permisos`);
      for (const p of entry.pantallas) {
        const screenId = screenIdByRef[p.pantallaRef];
        if (!screenId) throw new Error(`pantallaRef inválida ${p.pantallaRef}`);
        const existing = await roleScreenRepo.findOne({ where: { roleId, screenId } });
        const flags = {
          canRead: p.canRead,
          canCreate: p.canCreate,
          canUpdate: p.canUpdate,
          canDelete: p.canDelete,
        };
        if (!existing) {
          await roleScreenRepo.save(roleScreenRepo.create({ roleId, screenId, ...flags }));
          created.permissions++;
        } else if (
          existing.canRead !== flags.canRead ||
          existing.canCreate !== flags.canCreate ||
          existing.canUpdate !== flags.canUpdate ||
          existing.canDelete !== flags.canDelete
        ) {
          // Mantiene los permisos alineados si la plantilla cambia.
          Object.assign(existing, flags);
          await roleScreenRepo.save(existing);
        }
      }

      // La plantilla del seed es la fuente de verdad para los roles que
      // administra: elimina asignaciones viejas que ya no pertenecen al rol
      // (por ejemplo, pantallas que cambiaron de sección).
      const allowedScreenIds = entry.pantallas.map((p) => screenIdByRef[p.pantallaRef]);
      if (allowedScreenIds.length) {
        await roleScreenRepo
          .createQueryBuilder()
          .delete()
          .where('"roleId" = :roleId', { roleId })
          .andWhere('"screenId" NOT IN (:...screenIds)', { screenIds: allowedScreenIds })
          .execute();
      }
    }

    if (!includeDemoData) {
      console.log('Seed de configuración completado:', created);
      return created;
    }

    // ---- 5. Cuentas (por usuario + nombre) ----
    const accountIdByRef: Record<number, string> = {};
    for (let i = 0; i < cuentas.length; i++) {
      const c = cuentas[i];
      const userId = userIdByRef[c.usuarioRef];
      if (!userId) throw new Error(`usuarioRef inválido ${c.usuarioRef} en cuenta '${c.name}'`);
      let account = await accountRepo.findOne({ where: { userId, name: c.name } });
      if (!account) {
        if (c.isPrimary) await accountRepo.update({ userId }, { isPrimary: false });
        account = await accountRepo.save(
          accountRepo.create({
            userId,
            name: c.name,
            type: c.type,
            institution: c.institution ?? null,
            last4: c.last4 ?? null,
            currency: c.currency ?? 'MXN',
            initialBalance: c.initialBalance ?? 0,
            creditLimit: c.creditLimit ?? null,
            isPrimary: c.isPrimary ?? false,
            isActive: true,
          }),
        );
        created.accounts++;
      }
      accountIdByRef[i + 1] = account.id;
    }

    // ---- 6. Categorías (rubros primero; partidas con parentRef) ----
    const categoryIdByRef: Record<number, string> = {};
    for (let i = 0; i < categorias.length; i++) {
      const c = categorias[i];
      const userId = userIdByRef[c.usuarioRef];
      if (!userId) throw new Error(`usuarioRef inválido ${c.usuarioRef} en categoría '${c.name}'`);
      if (c.parentRef && !categoryIdByRef[c.parentRef]) {
        throw new Error(`parentRef inválido ${c.parentRef} para categoría '${c.name}'`);
      }
      const parentId = c.parentRef ? categoryIdByRef[c.parentRef] : null;
      let category: Category | null;
      if (parentId) {
        category = await categoryRepo.findOne({ where: { userId, parentId, name: c.name } });
      } else {
        category = await categoryRepo.findOne({ where: { userId, parentId: IsNull(), name: c.name } });
      }
      if (!category) {
        category = await categoryRepo.save(
          categoryRepo.create({
            userId,
            name: c.name,
            kind: c.kind,
            parentId,
            icon: c.icon ?? null,
            color: c.color ?? null,
            sortOrder: c.sortOrder ?? i,
            isActive: true,
          }),
        );
        created.categories++;
      }
      categoryIdByRef[i + 1] = category.id;
    }

    // ---- 7. Deudas ----
    const debtIdByRef: Record<number, string> = {};
    for (let i = 0; i < deudas.length; i++) {
      const d = deudas[i];
      const userId = userIdByRef[d.usuarioRef];
      if (!userId) throw new Error(`usuarioRef inválido ${d.usuarioRef} en deuda '${d.name}'`);
      let debt = await debtRepo.findOne({ where: { userId, name: d.name } });
      if (!debt) {
        debt = await debtRepo.save(
          debtRepo.create({
            userId,
            name: d.name,
            counterparty: d.counterparty ?? null,
            reference: d.reference ?? null,
            direction: d.direction,
            principalAmount: d.principalAmount,
            status: d.status ?? DebtStatus.OPEN,
            dueDate: d.dueDate ?? null,
            notes: d.notes ?? null,
          }),
        );
        created.debts++;
      }
      debtIdByRef[i + 1] = debt.id;
    }

    // ---- 8. Transacciones manuales (existentes por usuario+cuenta+fecha+concepto+monto) ----
    const catKindById = new Map<string, CategoryKind>();
    for (const id of Object.values(categoryIdByRef)) {
      const cat = await categoryRepo.findOne({ where: { id } });
      if (cat) catKindById.set(id, cat.kind);
    }
    for (const t of transacciones) {
      const userId = userIdByRef[t.usuarioRef];
      const accountId = accountIdByRef[t.cuentaRef];
      if (!userId || !accountId) {
        throw new Error(`Referencia inválida en transacción '${t.concept}'`);
      }
      const categoryId = t.categoriaRef ? categoryIdByRef[t.categoriaRef] : null;
      const destinationAccountId = t.destinoRef ? accountIdByRef[t.destinoRef] : null;
      const debtId = t.deudaRef ? debtIdByRef[t.deudaRef] : null;
      // Reglas: transfer sin categoría y con destino distinto; income↔kind income; expense↔kind no-income.
      if (t.type === TransactionType.TRANSFER) {
        if (!destinationAccountId) throw new Error(`Transferencia '${t.concept}' requiere destinoRef`);
        if (destinationAccountId === accountId) throw new Error(`Transferencia '${t.concept}' origen = destino`);
        if (categoryId) throw new Error(`Transferencia '${t.concept}' no lleva categoría`);
      } else {
        if (destinationAccountId) throw new Error(`'${t.concept}' solo transfer lleva destino`);
        if (!categoryId) throw new Error(`'${t.concept}' requiere categoriaRef`);
        const kind = catKindById.get(categoryId);
        const isIncome = kind === CategoryKind.INCOME;
        if (t.type === TransactionType.INCOME ? !isIncome : isIncome) {
          throw new Error(`Categoría no corresponde al tipo en '${t.concept}'`);
        }
      }
      // Valida que la deuda pertenezca al mismo usuario (detalle de deudas por usuario).
      if (debtId) {
        const debt = await debtRepo.findOne({ where: { id: debtId } });
        if (!debt || debt.userId !== userId) {
          throw new Error(`deudaRef inválida en '${t.concept}': la deuda no es del mismo usuario`);
        }
      }
      // Evita duplicados sin bloquear el resto de movimientos si el seed se cortó a medias.
      const existing = await txRepo.findOne({
        where: {
          userId,
          accountId,
          date: t.date,
          concept: t.concept,
          amount: t.amount,
          type: t.type,
        },
      });
      if (existing) continue;

      const status = t.status ?? TransactionStatus.PENDING;
      await txRepo.save(
        txRepo.create({
          userId,
          accountId,
          destinationAccountId,
          categoryId,
          debtId,
          type: t.type,
          amount: t.amount,
          date: t.date,
          concept: t.concept,
          description: t.description ?? null,
          paymentMethod: t.paymentMethod ?? null,
          status,
          reconciledAt: status === TransactionStatus.RECONCILED ? new Date() : null,
          reference: t.reference ?? null,
        }),
      );
      created.transactions++;
    }

    // ---- 9. Presupuestos (por usuario+categoría+año+mes) ----
    const budgetIdByRef: Record<number, string> = {};
    for (let i = 0; i < presupuestos.length; i++) {
      const b = presupuestos[i];
      const userId = userIdByRef[b.usuarioRef];
      const categoryId = categoryIdByRef[b.categoriaRef];
      if (!userId || !categoryId) throw new Error('Referencia inválida en presupuestos');
      let budget = await budgetRepo.findOne({ where: { userId, categoryId, year: b.year, month: b.month } });
      if (!budget) {
        budget = await budgetRepo.save(
          budgetRepo.create({ userId, categoryId, year: b.year, month: b.month, amount: b.amount }),
        );
        created.budgets++;
      }
      budgetIdByRef[i + 1] = budget.id;
    }

    // ---- 10. Historial de ajustes (budget_adjustments; detalle para presupuestos) ----
    for (const a of ajustesPresupuesto) {
      const userId = userIdByRef[a.usuarioRef];
      const budgetId = budgetIdByRef[a.presupuestoRef];
      if (!userId || !budgetId) throw new Error('Referencia inválida en ajustesPresupuesto');
      const budget = await budgetRepo.findOne({ where: { id: budgetId } });
      if (!budget || budget.userId !== userId) {
        throw new Error('ajustePresupuesto no corresponde al mismo usuario del presupuesto');
      }
      const existing = await adjustmentRepo.findOne({
        where: { budgetId, previousAmount: a.previousAmount as never, newAmount: a.newAmount as never },
      });
      if (!existing) {
        await adjustmentRepo.save(
          adjustmentRepo.create({
            budgetId,
            previousAmount: a.previousAmount,
            newAmount: a.newAmount,
            reason: a.reason ?? null,
            source: a.source ?? ('manual' as never),
          }),
        );
        created.adjustments++;
      }
    }

    // ---- 11. Calendario de presupuestos (budget_calendar_events) ----
    for (const e of eventosCalendario) {
      const userId = userIdByRef[e.usuarioRef];
      const categoryId = categoryIdByRef[e.categoriaRef];
      if (!userId || !categoryId) throw new Error('Referencia inválida en eventosCalendario');
      if (e.startDate > e.endDate) throw new Error(`Evento '${e.title ?? categoryId}' con endDate < startDate`);
      const budgetId = e.presupuestoRef ? budgetIdByRef[e.presupuestoRef] : null;
      if (e.presupuestoRef && !budgetId) throw new Error('presupuestoRef inválido en eventosCalendario');
      if (budgetId) {
        const budget = await budgetRepo.findOne({ where: { id: budgetId } });
        if (!budget || budget.userId !== userId) {
          throw new Error('eventoCalendario: el presupuesto vinculado no es del mismo usuario');
        }
      }
      const title = e.title?.trim() || (await categoryRepo.findOne({ where: { id: categoryId } }))?.name || 'Evento';
      const existing = await calendarRepo.findOne({
        where: { userId, categoryId, title, startDate: e.startDate, endDate: e.endDate },
      });
      if (!existing) {
        await calendarRepo.save(
          calendarRepo.create({
            userId,
            categoryId,
            budgetId,
            title,
            amount: e.amount,
            startDate: e.startDate,
            endDate: e.endDate,
            notes: e.notes ?? null,
            color: e.color ?? null,
            isAllDay: e.isAllDay ?? true,
          }),
        );
        created.calendarEvents++;
      }
    }

    // ---- 12. Metas de ahorro (por usuario+nombre) ----
    for (const g of metasAhorro) {
      const userId = userIdByRef[g.usuarioRef];
      if (!userId) throw new Error(`usuarioRef inválido en meta '${g.name}'`);
      const existing = await goalRepo.findOne({ where: { userId, name: g.name } });
      if (!existing) {
        await goalRepo.save(
          goalRepo.create({
            userId,
            name: g.name,
            monthlyContribution: g.monthlyContribution,
            targetAmount: g.targetAmount ?? null,
            accountId: g.cuentaRef ? accountIdByRef[g.cuentaRef] : null,
            categoryId: g.categoriaRef ? categoryIdByRef[g.categoriaRef] : null,
            isActive: true,
          }),
        );
        created.goals++;
      }
    }

    // ---- 13. Notificaciones (por usuario+título) ----
    for (const n of notificaciones) {
      const userId = userIdByRef[n.usuarioRef];
      if (!userId) throw new Error(`usuarioRef inválido en notificación '${n.title}'`);
      const existing = await notifRepo.findOne({ where: { userId, title: n.title } });
      if (!existing) {
        await notifRepo.save(
          notifRepo.create({ userId, title: n.title, body: n.body, type: n.type ?? ('info' as never), isRead: false }),
        );
        created.notifications++;
      }
    }

    const demoUserId = userIdByRef[DEMO_USER_REF];
    if (!demoUserId) throw new Error('No se pudo resolver el usuario demo de la tortillería');

    // ---- 14. Proveedores (por usuario + nombre) ----
    const supplierRepo = this.dataSource.getRepository(Supplier);
    const supplyRepo = this.dataSource.getRepository(Supply);
    const productRepo = this.dataSource.getRepository(Product);
    const purchaseRepo = this.dataSource.getRepository(Purchase);
    const productionRepo = this.dataSource.getRepository(Production);
    const saleRepo = this.dataSource.getRepository(Sale);

    const supplierIdByName = new Map<string, string>();
    for (const s of proveedores) {
      let supplier = await supplierRepo.findOne({ where: { userId: demoUserId, name: s.name } });
      if (!supplier) {
        supplier = await this.suppliersService.create(demoUserId, s);
        created.suppliers++;
      }
      supplierIdByName.set(s.name, supplier.id);
    }

    // ---- 15. Insumos (por usuario + nombre; costo inicial sin stock) ----
    const supplyIdByName = new Map<string, string>();
    for (const s of insumos) {
      let supply = await supplyRepo.findOne({ where: { userId: demoUserId, name: s.name } });
      if (!supply) {
        supply = await this.suppliesService.create(demoUserId, s);
        created.supplies++;
      }
      supplyIdByName.set(s.name, supply.id);
    }

    // ---- 16. Productos + recetas (por usuario + nombre) ----
    const productIdByName = new Map<string, string>();
    for (const p of productos) {
      const existing = await productRepo.findOne({ where: { userId: demoUserId, name: p.name } });
      if (existing) {
        productIdByName.set(p.name, existing.id);
        continue;
      }

      const recipe = p.recipe.map((line) => {
        const supplyId = supplyIdByName.get(line.supply);
        if (!supplyId) throw new Error(`Insumo '${line.supply}' no encontrado para el producto '${p.name}'`);
        return { supplyId, quantity: line.quantity };
      });

      const product = await this.productsService.create(demoUserId, {
        name: p.name,
        sku: p.sku,
        unit: p.unit,
        price: p.price,
        minStock: p.minStock,
        cost: p.cost,
        description: p.description,
        recipe,
      });
      productIdByName.set(p.name, product.id);
      created.products++;
    }

    // ---- 17. Operación: compras, producción y ventas intercaladas por fecha ----
    const operations: SeedOperation[] = [
      ...compras.map((data) => ({ kind: 'purchase' as const, date: data.date, data })),
      ...producciones.map((data) => ({ kind: 'production' as const, date: data.date, data })),
      ...ventas.map((data) => ({ kind: 'sale' as const, date: data.date, data })),
    ].sort((a, b) => a.date.localeCompare(b.date) || OPERATION_ORDER[a.kind] - OPERATION_ORDER[b.kind]);

    for (const op of operations) {
      if (op.kind === 'purchase') {
        const data = op.data;
        const exists = await purchaseRepo.findOne({
          where: { userId: demoUserId, invoiceNumber: data.invoiceNumber },
        });
        if (exists) continue;

        const supplierId = supplierIdByName.get(data.supplier);
        if (!supplierId) throw new Error(`Proveedor '${data.supplier}' no encontrado en la compra ${data.invoiceNumber}`);
        const accountId = accountIdByRef[data.cuentaRef];
        if (!accountId) throw new Error(`Cuenta ${data.cuentaRef} inválida en la compra ${data.invoiceNumber}`);

        await this.purchasesService.create(demoUserId, {
          supplierId,
          accountId,
          date: data.date,
          invoiceNumber: data.invoiceNumber,
          paymentMethod: data.paymentMethod,
          tax: data.tax,
          notes: data.notes,
          items: data.items.map((item) => {
            const supplyId = supplyIdByName.get(item.supply);
            if (!supplyId) throw new Error(`Insumo '${item.supply}' no encontrado en la compra ${data.invoiceNumber}`);
            return { supplyId, quantity: item.quantity, unitCost: item.unitCost };
          }),
        });
        created.purchases++;
      } else if (op.kind === 'production') {
        const data = op.data;
        const productId = productIdByName.get(data.product);
        if (!productId) throw new Error(`Producto '${data.product}' no encontrado en la producción del ${data.date}`);

        const exists = await productionRepo.findOne({
          where: { userId: demoUserId, productId, date: data.date, notes: data.notes },
        });
        if (exists) continue;

        await this.productionService.create(demoUserId, {
          productId,
          date: data.date,
          quantity: data.quantity,
          notes: data.notes,
        });
        created.productions++;
      } else {
        const data = op.data;
        const exists = await saleRepo.findOne({
          where: {
            userId: demoUserId,
            date: data.date,
            customerName: data.customerName ?? IsNull(),
            notes: data.notes,
          },
        });
        if (exists) continue;

        const accountId = accountIdByRef[data.cuentaRef];
        if (!accountId) throw new Error(`Cuenta ${data.cuentaRef} inválida en la venta del ${data.date}`);

        await this.salesService.create(demoUserId, {
          accountId,
          date: data.date,
          customerName: data.customerName,
          paymentMethod: data.paymentMethod,
          discount: data.discount,
          notes: data.notes,
          items: data.items.map((item) => {
            const productId = productIdByName.get(item.product);
            if (!productId) throw new Error(`Producto '${item.product}' no encontrado en la venta del ${data.date}`);
            return { productId, quantity: item.quantity };
          }),
        });
        created.sales++;
      }
    }

    console.log('Seed completado:', created);
    return created;
  }
}
