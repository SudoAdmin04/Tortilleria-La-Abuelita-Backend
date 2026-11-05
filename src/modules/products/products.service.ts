import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { rethrowUnique } from '../../common/db-errors';
import { round2, round3, round4 } from '../../common/decimal.transformer';
import { InventoryMovementType } from '../../common/enums';
import { InventoryMovement } from '../inventory/inventory-movement.entity';
import { InventoryService } from '../inventory/inventory.service';
import { SaleItem } from '../sales/sale-item.entity';
import { Supply } from '../supplies/supply.entity';
import {
  CreateProductDto,
  QueryProductsDto,
  RecipeItemDto,
  RecipeResponseDto,
  SetRecipeDto,
  UpdateProductDto,
} from './dto/product.dto';
import { ProductSupply } from './product-supply.entity';
import { Product } from './product.entity';

@Injectable()
export class ProductsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Product) private readonly repo: Repository<Product>,
    @InjectRepository(ProductSupply) private readonly recipes: Repository<ProductSupply>,
    @InjectRepository(InventoryMovement) private readonly movements: Repository<InventoryMovement>,
    @InjectRepository(SaleItem) private readonly saleItems: Repository<SaleItem>,
    private readonly inventory: InventoryService,
  ) {}

  async findAll(userId: string) {
    const products = await this.repo.find({
      where: { userId },
      relations: ['recipe', 'recipe.supply'],
      order: { name: 'ASC' },
    });
    return products.map((p) => this.toResponse(p));
  }

  async findAllPaginated(userId: string, query: QueryProductsDto) {
    const pagina = Math.max(1, Number(query.pagina) || 1);
    const registros = Math.min(100, Math.max(1, Number(query.registros) || 10));
    const buscar = query.buscar?.trim();

    const qb = this.repo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.recipe', 'recipe')
      .leftJoinAndSelect('recipe.supply', 'supply')
      .where('p.userId = :userId', { userId });
    if (buscar) qb.andWhere('p.name ILIKE :buscar', { buscar: `%${buscar}%` });
    if (query.isActive !== undefined) qb.andWhere('p.isActive = :isActive', { isActive: query.isActive });
    if (query.lowStock) qb.andWhere('p.stock <= p.minStock');

    qb.orderBy('p.name', 'ASC')
      .skip((pagina - 1) * registros)
      .take(registros);

    const [products, total] = await qb.getManyAndCount();
    return { data: products.map((p) => this.toResponse(p)), total };
  }

  async findOne(userId: string, id: string) {
    const product = await this.repo.findOne({
      where: { id, userId },
      relations: ['recipe', 'recipe.supply'],
    });
    if (!product) throw new NotFoundException('Producto no encontrado');
    return this.toResponse(product);
  }

  async create(userId: string, dto: CreateProductDto) {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const recipeCost = dto.recipe?.length
          ? await this.computeRecipeCost(manager, userId, dto.recipe)
          : 0;
        const cost = dto.cost ?? recipeCost;

        const product = await manager.getRepository(Product).save(
          manager.getRepository(Product).create({
            userId,
            name: dto.name,
            sku: dto.sku ?? null,
            unit: dto.unit,
            price: dto.price,
            cost,
            stock: 0,
            minStock: dto.minStock ?? 0,
            description: dto.description ?? null,
            isActive: true,
          }),
        );

        if (dto.recipe?.length) {
          await this.replaceRecipe(manager, userId, product.id, dto.recipe);
        }

        if (dto.initialStock && dto.initialStock > 0) {
          await this.inventory.increaseProduct(manager, userId, product.id, {
            userId,
            quantity: dto.initialStock,
            type: InventoryMovementType.INITIAL,
            unitCost: cost,
            referenceType: 'initial',
            referenceId: product.id,
            date: new Date().toISOString().slice(0, 10),
            notes: 'Stock inicial',
          });
        }

        const saved = await manager.getRepository(Product).findOneOrFail({
          where: { id: product.id, userId },
          relations: ['recipe', 'recipe.supply'],
        });
        return this.toResponse(saved);
      });
    } catch (e) {
      rethrowUnique(e, 'Ya existe un producto con ese nombre');
    }
  }

  async update(userId: string, id: string, dto: UpdateProductDto) {
    const product = await this.repo.findOne({
      where: { id, userId },
      relations: ['recipe', 'recipe.supply'],
    });
    if (!product) throw new NotFoundException('Producto no encontrado');

    const { recipe, initialStock, ...rest } = dto;
    Object.assign(product, rest);

    try {
      return await this.dataSource.transaction(async (manager) => {
        if (recipe !== undefined) {
          await this.replaceRecipe(manager, userId, product.id, recipe);
          product.cost = await this.computeRecipeCost(manager, userId, recipe);
          // Evita que el cascade reescriba la receta que ya se reemplazó en la BD.
          product.recipe = [];
        }
        await manager.getRepository(Product).save(product);

        if (initialStock && initialStock > 0) {
          await this.inventory.increaseProduct(manager, userId, product.id, {
            userId,
            quantity: initialStock,
            type: InventoryMovementType.INITIAL,
            unitCost: Number(product.cost),
            referenceType: 'initial',
            referenceId: product.id,
            date: new Date().toISOString().slice(0, 10),
            notes: 'Stock inicial',
          });
        }

        const saved = await manager.getRepository(Product).findOneOrFail({
          where: { id: product.id, userId },
          relations: ['recipe', 'recipe.supply'],
        });
        return this.toResponse(saved);
      });
    } catch (e) {
      rethrowUnique(e, 'Ya existe un producto con ese nombre');
    }
  }

  async toggleActive(userId: string, id: string) {
    const product = await this.repo.findOne({ where: { id, userId } });
    if (!product) throw new NotFoundException('Producto no encontrado');
    product.isActive = !product.isActive;
    await this.repo.save(product);
    return this.findOne(userId, id);
  }

  async remove(userId: string, id: string) {
    const product = await this.repo.findOne({ where: { id, userId } });
    if (!product) throw new NotFoundException('Producto no encontrado');

    const [movements, sold] = await Promise.all([
      this.movements.count({ where: { userId, productId: id } }),
      this.saleItems.count({ where: { productId: id } }),
    ]);
    if (movements || sold) {
      throw new ConflictException(
        'El producto tiene movimientos o ventas registradas; desactívalo en lugar de eliminarlo',
      );
    }
    await this.repo.remove(product);
  }

  async getRecipe(userId: string, id: string): Promise<RecipeResponseDto[]> {
    const product = await this.repo.findOne({
      where: { id, userId },
      relations: ['recipe', 'recipe.supply'],
    });
    if (!product) throw new NotFoundException('Producto no encontrado');
    return this.toResponse(product).recipe;
  }

  async setRecipe(userId: string, id: string, dto: SetRecipeDto) {
    const product = await this.repo.findOne({ where: { id, userId } });
    if (!product) throw new NotFoundException('Producto no encontrado');

    return this.dataSource.transaction(async (manager) => {
      await this.replaceRecipe(manager, userId, product.id, dto.items);
      product.cost = dto.items.length
        ? await this.computeRecipeCost(manager, userId, dto.items)
        : Number(product.cost);
      await manager.getRepository(Product).save(product);

      const saved = await manager.getRepository(Product).findOneOrFail({
        where: { id: product.id, userId },
        relations: ['recipe', 'recipe.supply'],
      });
      return this.toResponse(saved);
    });
  }

  // ------------------------------------------------------------------ internos
  private async replaceRecipe(
    manager: EntityManager,
    userId: string,
    productId: string,
    items: RecipeItemDto[],
  ) {
    await this.computeRecipeCost(manager, userId, items); // valida insumos y duplicados
    await manager.delete(ProductSupply, { productId, userId });

    if (!items.length) return;
    const repo = manager.getRepository(ProductSupply);
    await repo.save(
      items.map((item) =>
        repo.create({
          userId,
          productId,
          supplyId: item.supplyId,
          quantity: item.quantity,
        }),
      ),
    );
  }

  /** Valida la receta y devuelve el costo de una unidad con los costos promedio actuales. */
  private async computeRecipeCost(
    manager: EntityManager,
    userId: string,
    items: RecipeItemDto[],
  ): Promise<number> {
    if (!items.length) return 0;

    const ids = items.map((i) => i.supplyId);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('La receta no puede repetir el mismo insumo');
    }

    const supplies = await manager.getRepository(Supply).find({
      where: { id: In(ids), userId },
    });
    if (supplies.length !== ids.length) {
      throw new NotFoundException('Uno o más insumos de la receta no existen o no son tuyos');
    }

    const byId = new Map(supplies.map((s) => [s.id, s]));
    return round4(
      items.reduce(
        (sum, item) => sum + Number(item.quantity) * Number(byId.get(item.supplyId)?.averageCost ?? 0),
        0,
      ),
    );
  }

  private toResponse(product: Product) {
    const recipe: RecipeResponseDto[] = (product.recipe ?? []).map((r) => {
      const unitCost = Number(r.supply?.averageCost ?? 0);
      return {
        id: r.id,
        supplyId: r.supplyId,
        supplyName: r.supply?.name ?? '',
        supplyUnit: r.supply?.unit ?? '',
        quantity: Number(r.quantity),
        unitCost: round4(unitCost),
        lineCost: round4(Number(r.quantity) * unitCost),
      };
    });

    const recipeCost = round4(recipe.reduce((sum, line) => sum + line.lineCost, 0));
    const price = Number(product.price);
    const cost = round4(Number(product.cost) || recipeCost);
    const margin = round2(price - cost);
    const marginPercent = price > 0 ? round2((margin / price) * 100) : 0;

    return {
      ...product,
      price: round2(price),
      cost,
      stock: round3(Number(product.stock)),
      minStock: round3(Number(product.minStock)),
      margin,
      marginPercent,
      recipe,
    };
  }
}
