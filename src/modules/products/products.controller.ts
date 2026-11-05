import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { ApiGlobalResponse } from '../../common/decorators/api-response.decorator';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { AuthUser, UsuarioActual } from '../../common/decorators/usuario-actual.decorator';
import {
  CreateProductDto,
  ProductResponseDto,
  QueryProductsDto,
  RecipeResponseDto,
  SetRecipeDto,
  UpdateProductDto,
} from './dto/product.dto';
import { ProductsService } from './products.service';

@ApiTags('products')
@ApiBearerAuth()
@Controller('products')
export class ProductsController {
  constructor(private readonly service: ProductsService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar productos',
    description: 'Catálogo de productos con receta, costo, precio, margen y stock actual.',
  })
  @ResponseMessage('Productos obtenidos exitosamente')
  @ApiGlobalResponse({
    description: 'Lista de productos.',
    type: ProductResponseDto,
    isArray: true,
    message: 'Productos obtenidos exitosamente',
  })
  findAll(@UsuarioActual() user: AuthUser) {
    return this.service.findAll(user.userId);
  }

  @Get('paginado')
  @ApiOperation({
    summary: 'Listar productos paginados',
    description: 'Búsqueda por nombre, filtro por estado y filtro de stock bajo.',
  })
  @ResponseMessage('Productos obtenidos exitosamente')
  @ApiGlobalResponse({
    description: 'Página de productos.',
    type: ProductResponseDto,
    isArray: true,
    message: 'Productos obtenidos exitosamente',
    paginated: true,
  })
  findAllPaginated(@UsuarioActual() user: AuthUser, @Query() query: QueryProductsDto) {
    return this.service.findAllPaginated(user.userId, query);
  }

  @Get(':id/recipe')
  @ApiOperation({
    summary: 'Obtener la receta de un producto',
    description: 'Insumos consumidos por unidad, costo unitario y costo total de la receta.',
  })
  @ApiParam({ name: 'id', description: 'UUID del producto.', format: 'uuid' })
  @ResponseMessage('Receta obtenida exitosamente')
  @ApiGlobalResponse({
    description: 'Receta del producto.',
    type: RecipeResponseDto,
    isArray: true,
    message: 'Receta obtenida exitosamente',
  })
  getRecipe(@UsuarioActual() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.getRecipe(user.userId, id);
  }

  @Put(':id/recipe')
  @ApiOperation({
    summary: 'Reemplazar la receta de un producto',
    description:
      'Reemplaza todos los insumos de la receta y recalcula el costo de producción con los costos promedio actuales.',
  })
  @ApiParam({ name: 'id', description: 'UUID del producto.', format: 'uuid' })
  @ResponseMessage('Receta actualizada exitosamente')
  @ApiGlobalResponse({
    description: 'Producto con la nueva receta.',
    type: ProductResponseDto,
    message: 'Receta actualizada exitosamente',
  })
  setRecipe(
    @UsuarioActual() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetRecipeDto,
  ) {
    return this.service.setRecipe(user.userId, id, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un producto' })
  @ApiParam({ name: 'id', description: 'UUID del producto.', format: 'uuid' })
  @ResponseMessage('Producto obtenido exitosamente')
  @ApiGlobalResponse({
    description: 'Producto encontrado.',
    type: ProductResponseDto,
    message: 'Producto obtenido exitosamente',
  })
  findOne(@UsuarioActual() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(user.userId, id);
  }

  @Post()
  @ApiOperation({
    summary: 'Crear un producto',
    description:
      'Crea el producto con su receta opcional y, si envías `initialStock`, registra la entrada inicial en el kardex.',
  })
  @ResponseMessage('Producto creado exitosamente')
  @ApiGlobalResponse({
    status: 201,
    description: 'Producto creado.',
    type: ProductResponseDto,
    message: 'Producto creado exitosamente',
  })
  create(@UsuarioActual() user: AuthUser, @Body() dto: CreateProductDto) {
    return this.service.create(user.userId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un producto' })
  @ApiParam({ name: 'id', description: 'UUID del producto.', format: 'uuid' })
  @ResponseMessage('Producto actualizado exitosamente')
  @ApiGlobalResponse({
    description: 'Producto actualizado.',
    type: ProductResponseDto,
    message: 'Producto actualizado exitosamente',
  })
  update(
    @UsuarioActual() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.service.update(user.userId, id, dto);
  }

  @Patch(':id/toggle-active')
  @ApiOperation({ summary: 'Activar o desactivar un producto' })
  @ApiParam({ name: 'id', description: 'UUID del producto.', format: 'uuid' })
  @ResponseMessage('Estado del producto actualizado exitosamente')
  @ApiGlobalResponse({
    description: 'Producto con estado actualizado.',
    type: ProductResponseDto,
    message: 'Estado del producto actualizado exitosamente',
  })
  toggleActive(@UsuarioActual() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.toggleActive(user.userId, id);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Eliminar un producto',
    description: 'Solo si no tiene movimientos ni ventas registradas; si tiene, desactívalo.',
  })
  @ApiParam({ name: 'id', description: 'UUID del producto.', format: 'uuid' })
  @ResponseMessage('Producto eliminado exitosamente')
  @ApiGlobalResponse({
    description: 'Producto eliminado.',
    message: 'Producto eliminado exitosamente',
  })
  remove(@UsuarioActual() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(user.userId, id);
  }
}
