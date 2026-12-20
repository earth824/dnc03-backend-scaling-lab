import { Body, Controller, Get, Param, ParseIntPipe, Patch } from '@nestjs/common';
import z from 'zod';
import { ProductsService } from './products.service.js';

const updatePriceSchema = z.object({
  price: z.number().int().positive(),
});
type UpdatePriceDto = z.infer<typeof updatePriceSchema>;

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get('top10')
  top10() {
    return this.products.getTop10();
  }

  @Patch(':id')
  updatePrice(
    @Param('id', ParseIntPipe) id: number,
    @Body({ schema: updatePriceSchema }) dto: UpdatePriceDto,
  ) {
    return this.products.updatePrice(id, dto.price);
  }
}
