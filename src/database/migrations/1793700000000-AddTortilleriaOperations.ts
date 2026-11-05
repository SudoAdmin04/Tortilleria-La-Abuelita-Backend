import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Operación de tortillería: proveedores, insumos, productos/recetas,
 * kardex de inventario, compras, ventas y producción.
 *
 * Idempotente (IF NOT EXISTS) para poder aplicarse sobre bases creadas con
 * DB_SYNCHRONIZE=true sin duplicar tablas, índices ni restricciones.
 */
export class AddTortilleriaOperations1793700000000 implements MigrationInterface {
  name = 'AddTortilleriaOperations1793700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    // ------------------------------------------------------------------ enums
    const enumTypes: Array<{ name: string; values: string[] }> = [
      { name: 'supply_unit', values: ['kg', 'g', 'l', 'ml', 'piece', 'pack', 'box'] },
      { name: 'product_unit', values: ['kg', 'piece', 'dozen', 'pack', 'box'] },
      { name: 'inventory_item_type', values: ['supply', 'product'] },
      {
        name: 'inventory_movement_type',
        values: [
          'initial',
          'purchase',
          'sale',
          'production_input',
          'production_output',
          'adjustment_in',
          'adjustment_out',
          'waste',
          'return_in',
          'return_out',
        ],
      },
      { name: 'purchase_status', values: ['received', 'cancelled'] },
      { name: 'sale_status', values: ['completed', 'cancelled'] },
      { name: 'production_status', values: ['completed', 'cancelled'] },
    ];

    for (const type of enumTypes) {
      const values = type.values.map((v) => `'${v}'`).join(', ');
      await queryRunner.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = '${type.name}') THEN
            CREATE TYPE "${type.name}" AS ENUM (${values});
          END IF;
        END
        $$;
      `);
    }

    // -------------------------------------------------------------- proveedores
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "suppliers" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "userId" uuid NOT NULL,
        "name" character varying(120) NOT NULL,
        "contactName" character varying(120),
        "phone" character varying(30),
        "email" character varying(254),
        "address" character varying(250),
        "notes" text,
        "isActive" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_suppliers" PRIMARY KEY ("id"),
        CONSTRAINT "FK_suppliers_user" FOREIGN KEY ("userId")
          REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_suppliers_user_name" ON "suppliers" ("userId", "name")`,
    );

    // ----------------------------------------------------------------- insumos
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "supplies" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "userId" uuid NOT NULL,
        "name" character varying(160) NOT NULL,
        "sku" character varying(60),
        "unit" "supply_unit" NOT NULL,
        "stock" numeric(14,3) NOT NULL DEFAULT 0,
        "minStock" numeric(14,3) NOT NULL DEFAULT 0,
        "averageCost" numeric(14,4) NOT NULL DEFAULT 0,
        "lastCost" numeric(14,4) NOT NULL DEFAULT 0,
        "notes" text,
        "isActive" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_supplies" PRIMARY KEY ("id"),
        CONSTRAINT "FK_supplies_user" FOREIGN KEY ("userId")
          REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_supplies_user_name" ON "supplies" ("userId", "name")`,
    );

    // ---------------------------------------------------------------- productos
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "products" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "userId" uuid NOT NULL,
        "name" character varying(160) NOT NULL,
        "sku" character varying(60),
        "unit" "product_unit" NOT NULL,
        "price" numeric(14,2) NOT NULL,
        "cost" numeric(14,4) NOT NULL DEFAULT 0,
        "stock" numeric(14,3) NOT NULL DEFAULT 0,
        "minStock" numeric(14,3) NOT NULL DEFAULT 0,
        "description" text,
        "isActive" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_products" PRIMARY KEY ("id"),
        CONSTRAINT "FK_products_user" FOREIGN KEY ("userId")
          REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_products_user_name" ON "products" ("userId", "name")`,
    );

    // ----------------------------------------------------------------- recetas
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "product_supplies" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "userId" uuid NOT NULL,
        "productId" uuid NOT NULL,
        "supplyId" uuid NOT NULL,
        "quantity" numeric(14,3) NOT NULL,
        CONSTRAINT "PK_product_supplies" PRIMARY KEY ("id"),
        CONSTRAINT "FK_product_supplies_user" FOREIGN KEY ("userId")
          REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_product_supplies_product" FOREIGN KEY ("productId")
          REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_product_supplies_supply" FOREIGN KEY ("supplyId")
          REFERENCES "supplies"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_product_supplies_product_supply" ON "product_supplies" ("productId", "supplyId")`,
    );

    // ----------------------------------------------------------------- compras
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "purchases" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "userId" uuid NOT NULL,
        "supplierId" uuid NOT NULL,
        "invoiceNumber" character varying(60),
        "date" date NOT NULL,
        "subtotal" numeric(14,2) NOT NULL DEFAULT 0,
        "tax" numeric(14,2) NOT NULL DEFAULT 0,
        "total" numeric(14,2) NOT NULL DEFAULT 0,
        "status" "purchase_status" NOT NULL DEFAULT 'received',
        "paymentMethod" "payment_method",
        "accountId" uuid NOT NULL,
        "transactionId" uuid,
        "notes" text,
        CONSTRAINT "PK_purchases" PRIMARY KEY ("id"),
        CONSTRAINT "FK_purchases_user" FOREIGN KEY ("userId")
          REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_purchases_supplier" FOREIGN KEY ("supplierId")
          REFERENCES "suppliers"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        CONSTRAINT "FK_purchases_account" FOREIGN KEY ("accountId")
          REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_purchases_user_date" ON "purchases" ("userId", "date")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_purchases_user_supplier" ON "purchases" ("userId", "supplierId")`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "purchase_items" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "userId" uuid NOT NULL,
        "purchaseId" uuid NOT NULL,
        "supplyId" uuid NOT NULL,
        "quantity" numeric(14,3) NOT NULL,
        "unitCost" numeric(14,4) NOT NULL,
        "lineTotal" numeric(14,2) NOT NULL,
        CONSTRAINT "PK_purchase_items" PRIMARY KEY ("id"),
        CONSTRAINT "FK_purchase_items_user" FOREIGN KEY ("userId")
          REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_purchase_items_purchase" FOREIGN KEY ("purchaseId")
          REFERENCES "purchases"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_purchase_items_supply" FOREIGN KEY ("supplyId")
          REFERENCES "supplies"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_purchase_items_purchase" ON "purchase_items" ("purchaseId")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_purchase_items_supply" ON "purchase_items" ("supplyId")`,
    );

    // ------------------------------------------------------------------ ventas
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "sales" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "userId" uuid NOT NULL,
        "date" date NOT NULL,
        "customerName" character varying(120),
        "subtotal" numeric(14,2) NOT NULL DEFAULT 0,
        "discount" numeric(14,2) NOT NULL DEFAULT 0,
        "total" numeric(14,2) NOT NULL DEFAULT 0,
        "status" "sale_status" NOT NULL DEFAULT 'completed',
        "paymentMethod" "payment_method",
        "accountId" uuid NOT NULL,
        "transactionId" uuid,
        "notes" text,
        CONSTRAINT "PK_sales" PRIMARY KEY ("id"),
        CONSTRAINT "FK_sales_user" FOREIGN KEY ("userId")
          REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_sales_account" FOREIGN KEY ("accountId")
          REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_sales_user_date" ON "sales" ("userId", "date")`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "sale_items" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "userId" uuid NOT NULL,
        "saleId" uuid NOT NULL,
        "productId" uuid NOT NULL,
        "productName" character varying(160) NOT NULL,
        "quantity" numeric(14,3) NOT NULL,
        "unitPrice" numeric(14,2) NOT NULL,
        "unitCost" numeric(14,4) NOT NULL,
        "lineTotal" numeric(14,2) NOT NULL,
        CONSTRAINT "PK_sale_items" PRIMARY KEY ("id"),
        CONSTRAINT "FK_sale_items_user" FOREIGN KEY ("userId")
          REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_sale_items_sale" FOREIGN KEY ("saleId")
          REFERENCES "sales"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_sale_items_product" FOREIGN KEY ("productId")
          REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_sale_items_sale" ON "sale_items" ("saleId")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_sale_items_product" ON "sale_items" ("productId")`,
    );

    // -------------------------------------------------------------- producción
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "productions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "userId" uuid NOT NULL,
        "productId" uuid NOT NULL,
        "date" date NOT NULL,
        "quantity" numeric(14,3) NOT NULL,
        "totalCost" numeric(14,2) NOT NULL DEFAULT 0,
        "unitCost" numeric(14,4) NOT NULL DEFAULT 0,
        "status" "production_status" NOT NULL DEFAULT 'completed',
        "notes" text,
        CONSTRAINT "PK_productions" PRIMARY KEY ("id"),
        CONSTRAINT "FK_productions_user" FOREIGN KEY ("userId")
          REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_productions_product" FOREIGN KEY ("productId")
          REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_productions_user_date" ON "productions" ("userId", "date")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_productions_user_product" ON "productions" ("userId", "productId")`,
    );

    // ----------------------------------------------------------------- kardex
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "inventory_movements" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "userId" uuid NOT NULL,
        "itemType" "inventory_item_type" NOT NULL,
        "supplyId" uuid,
        "productId" uuid,
        "type" "inventory_movement_type" NOT NULL,
        "quantity" numeric(14,3) NOT NULL,
        "unitCost" numeric(14,4),
        "totalCost" numeric(14,2),
        "stockBefore" numeric(14,3) NOT NULL,
        "stockAfter" numeric(14,3) NOT NULL,
        "referenceType" character varying(30),
        "referenceId" uuid,
        "date" date NOT NULL,
        "notes" text,
        CONSTRAINT "PK_inventory_movements" PRIMARY KEY ("id"),
        CONSTRAINT "FK_inventory_movements_user" FOREIGN KEY ("userId")
          REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_inventory_movements_supply" FOREIGN KEY ("supplyId")
          REFERENCES "supplies"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        CONSTRAINT "FK_inventory_movements_product" FOREIGN KEY ("productId")
          REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_inventory_movements_user_date" ON "inventory_movements" ("userId", "date")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_inventory_movements_user_item_type" ON "inventory_movements" ("userId", "itemType", "type")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_inventory_movements_supply" ON "inventory_movements" ("supplyId")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_inventory_movements_product" ON "inventory_movements" ("productId")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_inventory_movements_reference" ON "inventory_movements" ("referenceType", "referenceId")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory_movements"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "productions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "sale_items"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "sales"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "purchase_items"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "purchases"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "product_supplies"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "products"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "supplies"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "suppliers"`);

    for (const type of [
      'production_status',
      'sale_status',
      'purchase_status',
      'inventory_movement_type',
      'inventory_item_type',
      'product_unit',
      'supply_unit',
    ]) {
      await queryRunner.query(`DROP TYPE IF EXISTS "${type}"`);
    }
  }
}
