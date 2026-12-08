import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { AppModule } from '../../app.module';
import { AccountType } from '../../common/enums';
import { Account } from '../../modules/accounts/account.entity';
import { AccountsService } from '../../modules/accounts/accounts.service';
import { AuthService } from '../../modules/auth/auth.service';
import { Role } from '../../modules/roles/role.entity';
import { DEMO_USER_EMAIL, DEMO_USER_PASSWORD, usuarios } from '../../modules/seed/data/inicio';
import { SeedService } from '../../modules/seed/seed.service';
import { UsersService } from '../../modules/users/users.service';

/**
 * Seed local (`pnpm run seed`).
 *
 * Ejecuta el mismo seed idempotente que `GET /api/seed`:
 * - roles, pantallas, usuarios de configuración y permisos RBAC,
 * - catálogo financiero + operación completa de la tortillería de noviembre y
 *   diciembre de 2026 para el usuario demo (`claudiaHueda@tortilleria.com`).
 *
 * Si además se define `SEED_USER_EMAIL`, crea (o reutiliza) ese usuario como
 * Administrador General con cuentas base. Sirve para conservar un acceso propio
 * sin depender de la cuenta demo.
 */
async function main() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });

  try {
    const seed = app.get(SeedService);
    const includeDemoData = process.env.SEED_DEMO_DATA !== 'false';
    const summary = await seed.executeSeed(includeDemoData);

    // Usuario administrador adicional (compatibilidad con SEED_USER_*).
    const extraEmail = process.env.SEED_USER_EMAIL?.trim().toLowerCase();
    if (extraEmail && extraEmail !== DEMO_USER_EMAIL) {
      const users = app.get(UsersService);
      const auth = app.get(AuthService);
      const accountsService = app.get(AccountsService);
      const ds = app.get(DataSource);
      const roleRepo = ds.getRepository(Role);
      const accountRepo = ds.getRepository(Account);

      let user = await users.findByEmail(extraEmail);
      if (!user) {
        await auth.register({
          name: process.env.SEED_USER_NAME ?? 'Administrador',
          email: extraEmail,
          password: process.env.SEED_USER_PASSWORD ?? 'CambiaEstaClave123!',
          currency: 'MXN',
          timezone: 'America/Monterrey',
        });
        user = (await users.findByEmail(extraEmail))!;
        console.log(`Usuario adicional creado: ${extraEmail}`);
      } else {
        console.log(`Usuario adicional existente: ${extraEmail}`);
      }

      const adminRole = await roleRepo.findOne({ where: { name: 'Administrador General' } });
      if (adminRole && user.roleId !== adminRole.id) {
        await users.setRole(user.id, adminRole.id);
        console.log(`Rol Administrador General asignado a: ${extraEmail}`);
      }

      if (!(await accountRepo.count({ where: { userId: user.id } }))) {
        await accountsService.create(user.id, {
          name: 'Cuenta principal',
          type: AccountType.CHECKING,
          institution: 'Banco principal',
          isPrimary: true,
          initialBalance: 0,
        });
        await accountsService.create(user.id, {
          name: 'Caja chica',
          type: AccountType.CASH,
          initialBalance: 0,
        });
        await accountsService.create(user.id, {
          name: 'Ahorro',
          type: AccountType.SAVINGS,
          initialBalance: 0,
        });
        console.log(`Cuentas base creadas para: ${extraEmail}`);
      }
    }

    console.log('Resumen del seed:', summary);
    console.log('\nUsuarios de configuración:');
    for (const u of usuarios) {
      console.log(`- ${u.email} / ${u.password} (${u.name})`);
    }
    console.log(`\nUsuario demo: ${DEMO_USER_EMAIL} / ${DEMO_USER_PASSWORD}`);
    console.log('Datos demo: noviembre y diciembre 2026 (finanzas, ventas, compras, producción e inventario).');
  } finally {
    await app.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
