import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { rethrowUnique } from '../../common/db-errors';
import { Purchase } from '../purchases/purchase.entity';
import { CreateSupplierDto, QuerySuppliersDto, UpdateSupplierDto } from './dto/supplier.dto';
import { Supplier } from './supplier.entity';

@Injectable()
export class SuppliersService {
  constructor(
    @InjectRepository(Supplier) private readonly repo: Repository<Supplier>,
    @InjectRepository(Purchase) private readonly purchases: Repository<Purchase>,
  ) {}

  findAll(userId: string) {
    return this.repo.find({ where: { userId }, order: { name: 'ASC' } });
  }

  async findAllPaginated(userId: string, query: QuerySuppliersDto) {
    const pagina = Math.max(1, Number(query.pagina) || 1);
    const registros = Math.min(100, Math.max(1, Number(query.registros) || 10));
    const buscar = query.buscar?.trim();
    const where: any = { userId };
    if (buscar) where.name = ILike(`%${buscar}%`);
    if (query.isActive !== undefined) where.isActive = query.isActive;

    const [data, total] = await this.repo.findAndCount({
      where,
      order: { name: 'ASC' },
      skip: (pagina - 1) * registros,
      take: registros,
    });
    return { data, total };
  }

  async findOne(userId: string, id: string) {
    const supplier = await this.repo.findOne({ where: { id, userId } });
    if (!supplier) throw new NotFoundException('Proveedor no encontrado');
    return supplier;
  }

  async create(userId: string, dto: CreateSupplierDto) {
    try {
      return await this.repo.save(this.repo.create({ ...dto, userId }));
    } catch (e) {
      rethrowUnique(e, 'Ya existe un proveedor con ese nombre');
    }
  }

  async update(userId: string, id: string, dto: UpdateSupplierDto) {
    const supplier = await this.findOne(userId, id);
    Object.assign(supplier, dto);
    try {
      return await this.repo.save(supplier);
    } catch (e) {
      rethrowUnique(e, 'Ya existe un proveedor con ese nombre');
    }
  }

  async toggleActive(userId: string, id: string) {
    const supplier = await this.findOne(userId, id);
    supplier.isActive = !supplier.isActive;
    return this.repo.save(supplier);
  }

  async remove(userId: string, id: string) {
    const supplier = await this.findOne(userId, id);
    const used = await this.purchases.count({ where: { userId, supplierId: id } });
    if (used) {
      throw new ConflictException(
        'El proveedor tiene compras registradas; desactívalo en lugar de eliminarlo',
      );
    }
    await this.repo.remove(supplier);
  }
}
