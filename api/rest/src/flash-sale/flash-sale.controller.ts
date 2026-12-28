import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { FlashSaleService } from './flash-sale.service';
import { GetFlashSaleDto } from './dto/get-flash-sales.dto';
import { CreateFlashSaleDto } from './dto/create-flash-sale.dto';
import { UpdateFlashSaleDto } from './dto/update-flash-sale.dto';

@Controller('flash-sale')
export class FlashSaleController {
  constructor(private flashSaleService: FlashSaleService) {}

  @Post()
  createFlashSale(@Body() createFlashSaleDto: CreateFlashSaleDto) {
    return this.flashSaleService.create(createFlashSaleDto);
  }

  @Get()
  findAll(@Query() query: GetFlashSaleDto) {
    return this.flashSaleService.findAllFlashSale(query);
  }

  @Get(':param')
  getFlashSale(
    @Param('param') param: string,
    @Query('language') language: string,
  ) {
    return this.flashSaleService.getFlashSale(param, language);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Param('language') language: string,
    @Body() updateFlashSaleDto: UpdateFlashSaleDto,
  ) {
    return this.flashSaleService.update(+id, updateFlashSaleDto);
  }

  @Delete(':id')
  deleteFlashSale(@Param('id') id: string) {
    return this.flashSaleService.remove(+id);
  }
}

@Controller('products-by-flash-sale')
export class ProductsByFlashSaleController {
  constructor(private flashSaleService: FlashSaleService) {}

  @Get()
  findAll(@Query() query: GetFlashSaleDto) {
    return this.flashSaleService.findAllProductsByFlashSale(query);
  }
}

@Controller('vendor-requests-for-flash-sale')
export class VendorRequestsForFlashSaleController {
  constructor(private flashSaleService: FlashSaleService) {}

  @Post()
  create(@Body() body: any) {
    return this.flashSaleService.createFlashSaleRequest(body);
  }

  @Get()
  findAll(@Query() query: GetFlashSaleDto) {
    return this.flashSaleService.findAllFlashSaleRequests(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.flashSaleService.getFlashSaleRequest(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.flashSaleService.updateFlashSaleRequest(+id, body);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.flashSaleService.removeFlashSaleRequest(+id);
  }
}

@Controller('requested-products-for-flash-sale')
export class RequestedProductsForFlashSaleController {
  constructor(private flashSaleService: FlashSaleService) {}

  @Get()
  findAll(@Query() query: any) {
    return this.flashSaleService.findAllRequestedProductsForFlashSale(query);
  }
}

@Controller('approve-flash-sale-requested-products')
export class ApproveFlashSaleRequestedProductsController {
  constructor(private flashSaleService: FlashSaleService) {}

  @Post()
  approve(@Body() body: { id: number | string }) {
    return this.flashSaleService.approveFlashSaleRequestedProducts(body);
  }
}

@Controller('disapprove-flash-sale-requested-products')
export class DisapproveFlashSaleRequestedProductsController {
  constructor(private flashSaleService: FlashSaleService) {}

  @Post()
  disapprove(@Body() body: { id: number | string }) {
    return this.flashSaleService.disapproveFlashSaleRequestedProducts(body);
  }
}
